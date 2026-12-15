import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { isInvoiceStatementPath, INVOICE_STATEMENT_CSP } from './src/lib/invoice-statement.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST?.trim() || '0.0.0.0';
const IS_PROD = process.env.NODE_ENV === 'production';

// Canonical public routes for sitemap.xml and HTTP status verification (clean URLs only)
const PUBLIC_INDEXABLE_ROUTES = [
  '/',
  '/platform',
  '/products',
  '/products/pos',
  '/products/connect',
  '/products/pay',
  '/products/kitchen',
  '/products/insights',
  '/how-it-works',
  '/modules',
  '/pricing',
  '/integrations',
  '/hardware',
  '/enterprise',
  '/solutions',
  '/solutions/restaurants',
  '/solutions/cafes',
  '/solutions/quick-service',
  '/solutions/fine-dining',
  '/solutions/cloud-kitchens',
  '/solutions/bakeries',
  '/solutions/food-courts',
  '/solutions/chains',
  '/solutions/catering',
  '/resources',
  '/product-tours',
  '/live-sandbox',
  '/help',
  '/whats-new',
  '/about',
  '/book-demo',
  '/contact',
  '/partners',
  '/support',
];

const AUTH_PAGE_ROUTES = ['/login', '/get-started', '/forgot-password', '/reset-password', '/verify-email'];
const PUBLIC_NOINDEX_ROUTES = ['/privacy', '/terms', ...AUTH_PAGE_ROUTES];
const MARKETING_KNOWN_ROUTES = new Set([...PUBLIC_INDEXABLE_ROUTES, ...PUBLIC_NOINDEX_ROUTES]);

const APP_HOST_ROUTES = new Set([
  '/',
  '/dashboard',
  '/onboarding',
  '/admin',
  '/admin/tenants',
  '/admin/invoices',
  '/admin/demo-requests',
  '/admin/plans',
]);

const TENANT_HOST_ROUTES = new Set(['/', '/pos', '/kitchen', '/waiter', '/pay', '/owner']);

// Bounded in-memory IP rate limiter for /api/inquiries (10 requests / 15 min per IP)
const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX_REQUESTS = 10;
const rateStore = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  if (rateStore.size > 2000) {
    for (const [key, entry] of rateStore.entries()) {
      if (entry.resetAt <= now) rateStore.delete(key);
    }
  }
  const existing = rateStore.get(ip);
  if (!existing || existing.resetAt <= now) {
    rateStore.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (existing.count >= RATE_MAX_REQUESTS) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

// Strict SSRF guard for server-configured external HTTPS webhook URLs
function parseSafeHttpsWebhookUrl(rawUrl: string | undefined): URL | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

// Engine upstream origin configured exclusively via server-side ENGINE_URL env (default: https://api.zillbill.com)
function getConfiguredEngineOrigin(): string {
  const raw = process.env.ENGINE_URL?.trim();
  if (!raw) return 'https://api.zillbill.com';
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.origin;
    }
  } catch {
    // Fallback to production engine origin
  }
  return 'https://api.zillbill.com';
}

function classifyRequestHost(req: Request): 'marketing' | 'app' | 'tenant' {
  const rawHost = (req.get('host') || '').split(',')[0].trim().toLowerCase();
  const hostname = rawHost.split(':')[0];
  if (hostname === 'app.zillbill.com') return 'app';
  if (hostname.endsWith('.zillbill.com') && hostname !== 'www.zillbill.com' && hostname !== 'api.zillbill.com') {
    return 'tenant';
  }
  return 'marketing';
}

function isKnownRouteForHost(hostKind: 'marketing' | 'app' | 'tenant', cleanPath: string): boolean {
  if (hostKind === 'app') return APP_HOST_ROUTES.has(cleanPath);
  if (hostKind === 'tenant') return TENANT_HOST_ROUTES.has(cleanPath);
  return MARKETING_KNOWN_ROUTES.has(cleanPath);
}

const VALID_INQUIRY_TYPES = new Set(['demo', 'pricing', 'enterprise', 'contact', 'partner', 'support']);
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

function sanitizeStringArray(value: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // Security headers (preserve iframe embedding compatibility for preview)
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  // Clean URLs only: 301-redirect any legacy *.html request to its clean same-origin path
  app.use((req: Request, res: Response, next: NextFunction) => {
    if ((req.method === 'GET' || req.method === 'HEAD') && req.path.toLowerCase().endsWith('.html')) {
      const rawStripped = req.path.replace(/\/index\.html$/i, '/').replace(/\.html$/i, '');
      const normalized = `/${rawStripped.replace(/^\/+/, '')}`;
      const queryIndex = req.originalUrl.indexOf('?');
      const query = queryIndex >= 0 ? req.originalUrl.slice(queryIndex) : '';
      res.redirect(301, `${normalized}${query}`);
      return;
    }
    next();
  });

  // Auth and application documents must never use an old cached SPA shell.
  app.use((req: Request, res: Response, next: NextFunction) => {
    const hostKind = classifyRequestHost(req);
    const clean = req.path.length > 1 ? req.path.replace(/\/+$/, '') : '/';
    if (AUTH_PAGE_ROUTES.includes(clean) || hostKind === 'app' || req.path.startsWith('/api/v1/')) {
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    }
    if (AUTH_PAGE_ROUTES.includes(clean)) res.setHeader('Referrer-Policy', 'no-referrer');
    if (hostKind === 'app' && (req.method === 'GET' || req.method === 'HEAD') && MARKETING_KNOWN_ROUTES.has(clean) && clean !== '/') {
      res.redirect(302, AUTH_PAGE_ROUTES.includes(clean) ? 'https://zillbill.com' + clean : '/dashboard');
      return;
    }
    // Keep public marketing and private application entry points on their own hosts.
    if (hostKind === 'marketing' && (req.method === 'GET' || req.method === 'HEAD') && APP_HOST_ROUTES.has(clean) && clean !== '/') {
      res.redirect(302, 'https://app.zillbill.com' + clean);
      return;
    }
    next();
  });
  app.use(express.json({ limit: '64kb' }));

  // Website health check endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    const webhookConfigured = Boolean(parseSafeHttpsWebhookUrl(process.env.LEAD_WEBHOOK_URL));
    const contactEmail = sanitizeText(process.env.PUBLIC_CONTACT_EMAIL, 160);
    res.json({
      status: 'ok',
      service: 'zill-bill-public-website',
      inquiryDeliveryMode: webhookConfigured ? 'webhook' : 'email_handoff',
      hasPublicContactEmail: Boolean(contactEmail && EMAIL_REGEX.test(contactEmail)),
    });
  });

  // Same-origin /api/v1/* proxy to Zill Bill Engine (ENGINE_URL or https://api.zillbill.com)
  // Covers GET /api/v1/packages, auth callback/me/logout, dashboard, onboarding, tenant, and super-admin routes.
  app.all(/^\/api\/v1(\/.*)?$/, async (req: Request, res: Response) => {
    const engineOrigin = getConfiguredEngineOrigin();
    const targetUrl = `${engineOrigin}${req.originalUrl}`;
    // The owner statement is an HTML document, not a JSON API payload.
    // Keep its document protections across the same-origin engine proxy.
    const statementRequest = isInvoiceStatementPath(req.path);
    if (statementRequest) {
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      res.setHeader('Referrer-Policy', 'no-referrer');
      res.setHeader('Content-Security-Policy', INVOICE_STATEMENT_CSP);
    }

    const forwardHeaders: Record<string, string> = {
      Accept: statementRequest ? 'text/html, application/json' : 'application/json',
      'User-Agent': 'ZillBill-Frontend/1.0',
    };

    const incomingOrigin = req.get('origin');
    if (incomingOrigin) forwardHeaders.Origin = incomingOrigin;
    const incomingContentType = req.get('content-type');
    if (incomingContentType) forwardHeaders['Content-Type'] = incomingContentType;
    const incomingCookie = req.get('cookie');
    if (incomingCookie) forwardHeaders.Cookie = incomingCookie;
    const incomingAuth = req.get('authorization');
    if (incomingAuth) forwardHeaders.Authorization = incomingAuth;
    const incomingHost = req.get('host');
    if (incomingHost) forwardHeaders['X-Forwarded-Host'] = incomingHost;
    const clientIp = req.ip || req.socket.remoteAddress;
    if (clientIp) forwardHeaders['X-Forwarded-For'] = clientIp;

    const hasBody = !['GET', 'HEAD'].includes(req.method.toUpperCase());
    const requestBody = hasBody && req.body !== undefined ? JSON.stringify(req.body) : undefined;

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), req.path.startsWith('/api/v1/auth/') ? 40000 : 10000);
      const upstream = await fetch(targetUrl, {
        method: req.method,
        headers: forwardHeaders,
        body: requestBody,
        redirect: 'manual',
        signal: controller.signal,
      });
      clearTimeout(timeout);

      const contentType = upstream.headers.get('content-type');
      if (contentType) res.setHeader('Content-Type', contentType);
      if (statementRequest && upstream.ok && contentType?.toLowerCase().startsWith('text/html')) {
        res.setHeader('Content-Disposition', 'inline');
      }
      const retryAfter = upstream.headers.get('retry-after');
      if (retryAfter) res.setHeader('Retry-After', retryAfter);

      // Preserve Set-Cookie headers (zillbill_session / zillbill_staff) verbatim from the engine
      const getSetCookie = (upstream.headers as unknown as { getSetCookie?: () => string[] }).getSetCookie;
      const setCookies = typeof getSetCookie === 'function' ? getSetCookie.call(upstream.headers) : [];
      if (setCookies.length > 0) {
        res.setHeader('Set-Cookie', setCookies);
      } else {
        const singleCookie = upstream.headers.get('set-cookie');
        if (singleCookie) res.setHeader('Set-Cookie', singleCookie);
      }

      const buffer = Buffer.from(await upstream.arrayBuffer());
      res.status(upstream.status).send(buffer);
    } catch {
      res.status(502).json({
        error: 'Unable to reach the Zill Bill Engine API right now. Please retry shortly.',
      });
    }
  });

  // Validated inquiry endpoint — forwards to configured HTTPS webhook OR returns honest email handoff instructions
  app.post('/api/inquiries', async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const rate = checkRateLimit(clientIp);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        ok: false,
        error: 'Too many submissions from this network. Please wait a few minutes and try again.',
      });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ ok: false, error: 'Invalid request payload.' });
      return;
    }

    // Honeypot anti-spam trap
    const honeypot = sanitizeText(body.companyWebsiteTrap, 120);
    if (honeypot.length > 0) {
      res.status(400).json({ ok: false, error: 'Submission rejected by spam protection.' });
      return;
    }

    const inquiryType = sanitizeText(body.inquiryType, 32).toLowerCase();
    const fullName = sanitizeText(body.fullName, 120);
    const workEmail = sanitizeText(body.workEmail, 160);
    const phone = sanitizeText(body.phone, 40);
    const businessName = sanitizeText(body.businessName, 160);
    const cityCountry = sanitizeText(body.cityCountry, 120);
    const businessType = sanitizeText(body.businessType, 80);
    const branchCount = sanitizeText(body.branchCount, 40);
    const selectedPlan = sanitizeText(body.selectedPlan, 60);
    const selectedModules = sanitizeStringArray(body.selectedModules, 40, 80);
    const message = sanitizeText(body.message, 2000);
    const sourcePath = sanitizeText(body.sourcePath, 160);

    const fieldErrors: Record<string, string> = {};
    if (!VALID_INQUIRY_TYPES.has(inquiryType)) {
      fieldErrors.inquiryType = 'Select a valid inquiry category.';
    }
    if (fullName.length < 2) {
      fieldErrors.fullName = 'Please enter your full name.';
    }
    if (!EMAIL_REGEX.test(workEmail)) {
      fieldErrors.workEmail = 'Please enter a valid email address.';
    }
    if (businessName.length < 2) {
      fieldErrors.businessName = 'Please enter your restaurant or company name.';
    }
    if (phone && !/^[+\d\s\-()]{7,30}$/.test(phone)) {
      fieldErrors.phone = 'Please enter a valid phone number.';
    }

    if (Object.keys(fieldErrors).length > 0) {
      res.status(400).json({
        ok: false,
        error: 'Please review the highlighted fields and try again.',
        fieldErrors,
      });
      return;
    }

    const referenceId = `ZB-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const timestamp = new Date().toISOString();
    const payload = {
      referenceId,
      timestamp,
      inquiryType,
      fullName,
      workEmail,
      phone,
      businessName,
      cityCountry,
      businessType,
      branchCount,
      selectedPlan,
      selectedModules,
      message,
      sourcePath,
    };

    const webhookUrl = parseSafeHttpsWebhookUrl(process.env.LEAD_WEBHOOK_URL);
    if (webhookUrl) {
      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          'User-Agent': 'ZillBill-Website/1.0',
        };
        const authToken = process.env.LEAD_WEBHOOK_AUTH_TOKEN?.trim();
        if (authToken) {
          headers.Authorization = `Bearer ${authToken}`;
        }

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 8000);
        const upstream = await fetch(webhookUrl.toString(), {
          method: 'POST',
          headers,
          body: JSON.stringify(payload),
          signal: controller.signal,
        });
        clearTimeout(timeout);

        if (!upstream.ok) {
          res.status(502).json({
            ok: false,
            error:
              'Our lead delivery endpoint is temporarily unavailable. Please use the direct email handoff below or retry shortly.',
            deliveryMode: 'email_handoff',
            referenceId,
            contactEmail: sanitizeText(process.env.PUBLIC_CONTACT_EMAIL, 160) || null,
          });
          return;
        }

        res.status(200).json({
          ok: true,
          deliveryMode: 'webhook',
          referenceId,
          message: 'Your inquiry has been delivered to the Zill Bill team.',
        });
        return;
      } catch {
        res.status(502).json({
          ok: false,
          error:
            'Could not reach the configured lead webhook. Your structured inquiry summary is ready below for direct email handoff.',
          deliveryMode: 'email_handoff',
          referenceId,
          contactEmail: sanitizeText(process.env.PUBLIC_CONTACT_EMAIL, 160) || null,
        });
        return;
      }
    }

    // Honest non-simulated handoff when LEAD_WEBHOOK_URL is not configured in the environment
    const rawEmail = sanitizeText(process.env.PUBLIC_CONTACT_EMAIL, 160);
    const contactEmail = rawEmail && EMAIL_REGEX.test(rawEmail) ? rawEmail : null;

    res.status(200).json({
      ok: true,
      deliveryMode: 'email_handoff',
      referenceId,
      contactEmail,
      message:
        'Your request summary is ready below. Send it directly via email or copy your reference brief for the Zill Bill onboarding team.',
    });
  });

  // Dynamic robots.txt
  app.get('/robots.txt', (req: Request, res: Response) => {
    const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
    const hostKind = classifyRequestHost(req);
    if (hostKind !== 'marketing') {
      res.type('text/plain').send(['User-agent: *', 'Disallow: /'].join('\n'));
      return;
    }
    res.type('text/plain').send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /api/',
        'Disallow: /login',
        'Disallow: /get-started',
        'Disallow: /forgot-password',
        'Disallow: /reset-password',
        'Disallow: /verify-email',
        'Disallow: /privacy',
        'Disallow: /terms',
        '',
        `Sitemap: ${baseUrl}/sitemap.xml`,
      ].join('\n')
    );
  });

  // Dynamic XML sitemap (only indexable public clean URLs)
  app.get('/sitemap.xml', (req: Request, res: Response) => {
    if (classifyRequestHost(req) !== 'marketing') { res.status(404).end(); return; }
    const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
    const today = new Date().toISOString().split('T')[0];
    const urls = PUBLIC_INDEXABLE_ROUTES.map(
      (route) =>
        `  <url>\n    <loc>${baseUrl}${route}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${route === '/' || route.startsWith('/products') ? 'weekly' : 'monthly'}</changefreq>\n    <priority>${route === '/' ? '1.0' : route.startsWith('/products') || route === '/pricing' || route === '/book-demo' ? '0.9' : '0.8'}</priority>\n  </url>`
    ).join('\n');

    res
      .type('application/xml')
      .send(
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`
      );
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        allowedHosts: ['zillbill.com', '.zillbill.com'],
      },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.use(async (req: Request, res: Response, next: NextFunction) => {
      if (req.method !== 'GET' || req.path.startsWith('/api/')) {
        next();
        return;
      }
      try {
        const cleanPath = req.path.length > 1 ? req.path.replace(/\/+$/, '') : '/';
        const hostKind = classifyRequestHost(req);
        const statusCode = isKnownRouteForHost(hostKind, cleanPath) ? 200 : 404;
        const rawHtml = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
        const html = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        res.status(statusCode).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(html);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        index: false,
        maxAge: '7d',
        setHeaders: (res, filename) => {
          if (/(?:sw\.js|registerSW\.js|index\.html)$/.test(filename)) res.setHeader('Cache-Control', 'no-store');
        },
      })
    );

    app.use((req: Request, res: Response, next: NextFunction) => {
      if (req.method !== 'GET' || req.path.startsWith('/api/')) {
        next();
        return;
      }
      const cleanPath = req.path.length > 1 ? req.path.replace(/\/+$/, '') : '/';
      const hostKind = classifyRequestHost(req);
      const statusCode = isKnownRouteForHost(hostKind, cleanPath) ? 200 : 404;
      res.status(statusCode).setHeader('Cache-Control', 'no-store');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`Zill Bill server running on http://${HOST}:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start Zill Bill server:', err);
  process.exit(1);
});
