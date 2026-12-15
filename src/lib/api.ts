import type { BillingDiagnosticIssue } from './billing-diagnostics';
import { getHostContext } from './host';
import { isConfirmedTenantMutation, type ConfirmedTenantMutation } from './admin-tenant-mutations';
import { demoPagePath, validDemoPage, validDemoStatusMutation, type DemoPageStatus } from './admin-demo-page';
import { executeBillingRun, type BillingRunOutcome } from './billing-run';

export class ApiError extends Error {
  status: number;
  retryAfter?: string;

  constructor(status: number, message: string, retryAfter?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

/* ── Exact Backend Contracts (Technical Appendix, 2026-12-14) ── */

export type PlanId = 'starter' | 'growth' | 'pro';
export type SubscriptionStatus = 'trial' | 'active' | 'expired' | 'suspended';
export type InvoiceStatus = 'unpaid' | 'paid' | 'void';
export type InvoiceKind = 'initial' | 'renewal';
export type DemoRequestStatus = 'new' | 'contacted' | 'closed';

export interface PackagePlan {
  id: PlanId;
  name: string;
  monthly_paisa: number;
  branches: number;
  users: string | number;
  products: string[];
  features: string[];
  popular?: boolean;
  trial_days: number;
}

export interface IntegrationMention {
  name: string;
  description: string;
  website: string;
}

export interface PackagesResponse {
  plans: PackagePlan[];
  package?: PackagePlan;
  integrations?: IntegrationMention[];
}

export interface DashboardSurface {
  id: 'pos' | 'kitchen' | 'waiter' | 'pay' | 'owner' | string;
  role: string;
  product: string;
  description: string;
  url: string;
}

export interface DashboardMenuItem {
  name: string;
  price_paisa?: number;
}

export interface DashboardAccount {
  id: string;
  email: string;
  owner_name?: string;
  restaurant_name: string;
  slug: string;
  created_at: string;
}

export interface DashboardTenant {
  id: string;
  account_id?: string;
  slug: string;
  status: 'provisioned' | 'suspended' | string;
  branch_name: string;
  tables_count: number;
  menu_items: DashboardMenuItem[];
  staff_pin_set: boolean;
}

export interface DashboardSubscription {
  id: string;
  status: SubscriptionStatus;
  plan_id: PlanId;
  sendqon_addon: boolean;
  monthly_paisa: number;
  trial_ends_at: string;
  current_period_end: string;
}

export interface DashboardInvoice {
  id: string;
  amount_paisa: number;
  status: InvoiceStatus;
  kind: InvoiceKind;
  period_start: string;
  period_end: string;
  created_at: string;
  paid_at?: string | null;
}

export interface DashboardResponse {
  authenticated: boolean;
  user: {
    email: string;
    name: string;
    master_admin: boolean;
  };
  onboarded: boolean;
  existed?: boolean;
  account?: DashboardAccount;
  tenant?: DashboardTenant;
  subscription?: DashboardSubscription;
  invoice?: DashboardInvoice;
  plan?: PackagePlan;
  trial_days_left?: number;
  tenant_url?: string;
  surfaces?: DashboardSurface[];
}

export interface OnboardingPayload {
  restaurant_name: string;
  plan: PlanId;
  sendqon_addon: boolean;
  onboarding: {
    owner_name?: string;
    branch_name: string;
    tables_count: number;
    menu_items: DashboardMenuItem[];
    staff_pin: string;
  };
}

export interface TenantResolveResponse {
  tenant: DashboardTenant;
}

export interface TenantAccessResponse {
  slug: string;
  allowed: boolean;
  tenant_status: string;
  subscription_status: SubscriptionStatus | string;
}

export interface TenantPinResponse {
  authenticated: boolean;
  slug: string;
}

export interface AdminStatsResponse {
  tenants_total: number;
  trial: number;
  active: number;
  expired: number;
  suspended: number;
  expected_monthly_paisa: number;
  unpaid_invoices: number;
  unpaid_paisa: number;
  paid_paisa: number;
  demo_requests_pending: number;
  demo_requests_total: number;
}

export interface AdminTenantView {
  restaurant_name: string;
  slug: string;
  subdomain: string;
  owner_email: string;
  owner_name?: string;
  branch_name: string;
  tables_count: number;
  menu_count: number;
  menu_items?: DashboardMenuItem[];
  staff_pin_set: boolean;
  tenant_status: 'provisioned' | 'suspended';
  plan_id: PlanId;
  plan_name: string;
  monthly_paisa: number;
  subscription_status: SubscriptionStatus;
  trial_ends_at: string;
  current_period_end: string;
  latest_invoice_id?: string;
  invoice_status?: InvoiceStatus;
  invoice_amount_paisa?: number;
  created_at: string;
}

export interface AdminInvoiceView {
  id: string;
  account_id: string;
  amount_paisa: number;
  status: InvoiceStatus;
  kind: InvoiceKind;
  period_start: string;
  period_end: string;
  created_at: string;
  paid_at?: string | null;
  restaurant_name: string;
  slug: string;
  owner_email: string;
  due_date: string;
}

export interface AdminDemoRequest {
  id: string;
  full_name: string;
  business_email: string;
  phone: string;
  restaurant_name: string;
  business_type: string;
  locations: number | string;
  country: string;
  message?: string;
  status: DemoRequestStatus;
  created_at: string;
}

export type { BillingRunCounts as AdminBillingRunResult } from './billing-run';

/* ── Official Plan Reference (exact backend values, used strictly in Preview Mode) ── */

const PREVIEW_PACKAGES: PackagesResponse = {
  plans: [
    {
      id: 'starter',
      name: 'Starter',
      monthly_paisa: 600000,
      branches: 1,
      users: 'Unlimited',
      products: ['Zill Bill POS', 'Zill Bill Pay'],
      features: [
        '1 branch included',
        'Zill Bill POS + Zill Bill Pay',
        'Unlimited staff users',
        'Basic daily shift & sales reports',
        '3-day free trial included',
      ],
      trial_days: 3,
    },
    {
      id: 'growth',
      name: 'Growth',
      monthly_paisa: 1200000,
      branches: 1,
      users: 'Unlimited',
      products: ['Zill Bill POS', 'Zill Bill Kitchen', 'Zill Bill Connect', 'Zill Bill Pay', 'Zill Bill Insights'],
      features: [
        '1 branch included',
        'All five Zill Bill products',
        'Unlimited staff users',
        'Kitchen Display, Waiter Connect & Insights',
        '3-day free trial included',
      ],
      popular: true,
      trial_days: 3,
    },
    {
      id: 'pro',
      name: 'Pro',
      monthly_paisa: 2400000,
      branches: 3,
      users: 'Unlimited',
      products: ['Zill Bill POS', 'Zill Bill Kitchen', 'Zill Bill Connect', 'Zill Bill Pay', 'Zill Bill Insights'],
      features: [
        'Up to 3 branches included',
        'All five Zill Bill products',
        'Advanced Owner Insights & multi-branch analytics',
        'Priority onboarding & operational support',
        '3-day free trial included',
      ],
      trial_days: 3,
    },
  ],
  integrations: [
    {
      name: 'Sendqon',
      description:
        'Connect WhatsApp & SMS customer receipts, order alerts, and notifications using your own Sendqon account. Separate billing lives on sendqon.rektrs.com.',
      website: 'https://sendqon.rektrs.com',
    },
  ],
};

function buildSurfacesForSlug(slug: string): DashboardSurface[] {
  const base = `https://${slug}.zillbill.com`;
  return [
    {
      id: 'pos',
      role: 'Cashier',
      product: 'Zill Bill POS',
      description: 'Counter billing, shift opening float, blind Close-Z, and takeaway orders.',
      url: `${base}/pos`,
    },
    {
      id: 'kitchen',
      role: 'Chef / Kitchen',
      product: 'Zill Bill Kitchen',
      description: 'Dark-mode station KDS routing, prep pacing, and expo pass completion.',
      url: `${base}/kitchen`,
    },
    {
      id: 'waiter',
      role: 'Waiter / Service',
      product: 'Zill Bill Connect',
      description: 'Tableside ordering, floor plan status, modifiers, and course firing.',
      url: `${base}/waiter`,
    },
    {
      id: 'pay',
      role: 'Payments',
      product: 'Zill Bill Pay',
      description: 'Multi-tender checkout, split checks, and fiscal receipt settlement.',
      url: `${base}/pay`,
    },
    {
      id: 'owner',
      role: 'Owner / Manager',
      product: 'Zill Bill Insights',
      description: 'Live branch sales pulse, food-cost visibility, and shift variance oversight.',
      url: `${base}/owner`,
    },
  ];
}

/* ── Non-Production Preview Mode In-Memory Store (strictly isolated, never active on *.zillbill.com) ── */

interface PreviewStore {
  newCustomerOnboarded: boolean;
  newCustomerDashboard: DashboardResponse | null;
  tenants: AdminTenantView[];
  invoices: AdminInvoiceView[];
  demoRequests: AdminDemoRequest[];
}

function createInitialPreviewStore(): PreviewStore {
  const now = Date.now();
  const day = 24 * 3600 * 1000;
  return {
    newCustomerOnboarded: false,
    newCustomerDashboard: null,
    tenants: [
      {
        restaurant_name: 'Rektrs Demo Restaurant',
        slug: 'rektrs',
        subdomain: 'rektrs.zillbill.com',
        owner_email: 'demo@rektrs.com',
        owner_name: 'Rektrs Demo Owner',
        branch_name: 'Gulberg Main Branch',
        tables_count: 18,
        menu_count: 4,
        menu_items: [
          { name: 'Mutton Karahi (Full)', price_paisa: 340000 },
          { name: 'Chicken Malai Boti', price_paisa: 115000 },
          { name: 'Roghni Naan', price_paisa: 12000 },
          { name: 'Mint Margarita', price_paisa: 45000 },
        ],
        staff_pin_set: true,
        tenant_status: 'provisioned',
        plan_id: 'growth',
        plan_name: 'Growth',
        monthly_paisa: 1200000,
        subscription_status: 'trial',
        trial_ends_at: new Date(now + 2 * day).toISOString(),
        current_period_end: new Date(now + 2 * day).toISOString(),
        latest_invoice_id: 'inv_sample_001',
        invoice_status: 'unpaid',
        invoice_amount_paisa: 1200000,
        created_at: new Date(now - 1 * day).toISOString(),
      },
      {
        restaurant_name: 'Sample Chai & Paratha House',
        slug: 'sample-chai',
        subdomain: 'sample-chai.zillbill.com',
        owner_email: 'ops@samplechai.pk',
        owner_name: 'Tariq Mahmood',
        branch_name: 'DHA Phase 6',
        tables_count: 12,
        menu_count: 6,
        menu_items: [
          { name: 'Doodh Patti Chai', price_paisa: 25000 },
          { name: 'Aloo Cheese Paratha', price_paisa: 45000 },
        ],
        staff_pin_set: true,
        tenant_status: 'provisioned',
        plan_id: 'starter',
        plan_name: 'Starter',
        monthly_paisa: 600000,
        subscription_status: 'active',
        trial_ends_at: new Date(now - 12 * day).toISOString(),
        current_period_end: new Date(now + 18 * day).toISOString(),
        latest_invoice_id: 'inv_sample_002',
        invoice_status: 'paid',
        invoice_amount_paisa: 600000,
        created_at: new Date(now - 15 * day).toISOString(),
      },
      {
        restaurant_name: 'Sample Urban Grill Group',
        slug: 'sample-grill',
        subdomain: 'sample-grill.zillbill.com',
        owner_email: 'finance@samplegrill.pk',
        owner_name: 'Sana Farooq',
        branch_name: 'Johar Town HQ',
        tables_count: 34,
        menu_count: 14,
        menu_items: [{ name: 'Smoked Beef Smash Burger', price_paisa: 135000 }],
        staff_pin_set: true,
        tenant_status: 'suspended',
        plan_id: 'pro',
        plan_name: 'Pro',
        monthly_paisa: 2400000,
        subscription_status: 'expired',
        trial_ends_at: new Date(now - 4 * day).toISOString(),
        current_period_end: new Date(now - 1 * day).toISOString(),
        latest_invoice_id: 'inv_sample_003',
        invoice_status: 'unpaid',
        invoice_amount_paisa: 2400000,
        created_at: new Date(now - 7 * day).toISOString(),
      },
    ],
    invoices: [
      {
        id: 'inv_sample_001',
        account_id: 'acc_rektrs',
        amount_paisa: 1200000,
        status: 'unpaid',
        kind: 'initial',
        period_start: new Date(now - 1 * day).toISOString(),
        period_end: new Date(now + 29 * day).toISOString(),
        created_at: new Date(now - 1 * day).toISOString(),
        paid_at: null,
        restaurant_name: 'Rektrs Demo Restaurant',
        slug: 'rektrs',
        owner_email: 'demo@rektrs.com',
        due_date: new Date(now + 2 * day).toISOString().slice(0, 10),
      },
      {
        id: 'inv_sample_002',
        account_id: 'acc_chai',
        amount_paisa: 600000,
        status: 'paid',
        kind: 'initial',
        period_start: new Date(now - 12 * day).toISOString(),
        period_end: new Date(now + 18 * day).toISOString(),
        created_at: new Date(now - 15 * day).toISOString(),
        paid_at: new Date(now - 13 * day).toISOString(),
        restaurant_name: 'Sample Chai & Paratha House',
        slug: 'sample-chai',
        owner_email: 'ops@samplechai.pk',
        due_date: new Date(now - 12 * day).toISOString().slice(0, 10),
      },
      {
        id: 'inv_sample_003',
        account_id: 'acc_grill',
        amount_paisa: 2400000,
        status: 'unpaid',
        kind: 'renewal',
        period_start: new Date(now - 1 * day).toISOString(),
        period_end: new Date(now + 29 * day).toISOString(),
        created_at: new Date(now - 1 * day).toISOString(),
        paid_at: null,
        restaurant_name: 'Sample Urban Grill Group',
        slug: 'sample-grill',
        owner_email: 'finance@samplegrill.pk',
        due_date: new Date(now + 1 * day).toISOString().slice(0, 10),
      },
    ],
    demoRequests: [
      {
        id: 'demo_sample_01',
        full_name: 'Hamza Raza (Sample)',
        business_email: 'hamza@samplebistro.pk',
        phone: '+92 300 0000001',
        restaurant_name: 'Sample Lahore Bistro',
        business_type: 'Dine-In Restaurant',
        locations: '2',
        country: 'Pakistan',
        message: 'Looking to migrate 2 branches with Kitchen Display and PRA fiscal invoicing.',
        status: 'new',
        created_at: new Date(now - 3 * 3600 * 1000).toISOString(),
      },
      {
        id: 'demo_sample_02',
        full_name: 'Aisha Khan (Sample)',
        business_email: 'aisha@samplecafe.pk',
        phone: '+92 321 0000002',
        restaurant_name: 'Sample Roast Café',
        business_type: 'Café & Bakery',
        locations: '1',
        country: 'Pakistan',
        message: 'Interested in Growth plan 3-day trial.',
        status: 'contacted',
        created_at: new Date(now - 26 * 3600 * 1000).toISOString(),
      },
    ],
  };
}

const previewStore: PreviewStore = createInitialPreviewStore();

function isPreviewActive(): boolean {
  const ctx = getHostContext();
  return !ctx.isProductionDomain && ctx.previewEnabled;
}

async function requestJson<T>(
  path: string,
  options: { method?: string; body?: unknown; credentials?: RequestCredentials } = {}
): Promise<T> {
  const { method = 'GET', body, credentials = 'same-origin' } = options;
  const res = await fetch(path, {
    method,
    credentials,
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const errMsg =
      typeof data.error === 'string' && data.error.trim()
        ? data.error
        : `Request failed with status ${res.status}.`;
    throw new ApiError(res.status, errMsg, res.headers.get('Retry-After') || undefined);
  }
  return data as T;
}

/* ── Public APIs ── */

export async function getPackages(): Promise<PackagesResponse> {
  if (isPreviewActive()) {
    return PREVIEW_PACKAGES;
  }
  return requestJson<PackagesResponse>('/api/v1/packages');
}

export async function submitPublicDemoRequest(payload: {
  full_name: string;
  business_email: string;
  phone: string;
  restaurant_name: string;
  business_type: string;
  locations: string;
  country: string;
  message?: string;
}): Promise<{ id: string; status: string }> {
  if (isPreviewActive()) {
    const item: AdminDemoRequest = {
      id: `demo_sample_${Date.now().toString(36)}`,
      ...payload,
      status: 'new',
      created_at: new Date().toISOString(),
    };
    previewStore.demoRequests.unshift(item);
    return { id: item.id, status: item.status };
  }
  return requestJson('/api/v1/demo-requests', { method: 'POST', body: payload });
}

/* ── Customer Dashboard & Onboarding APIs ── */

export async function getDashboard(): Promise<DashboardResponse> {
  if (isPreviewActive()) {
    const ctx = getHostContext();
    if (ctx.previewPersona === 'logged_out') {
      throw new ApiError(401, 'Login required');
    }
    if (ctx.previewPersona === 'new_customer') {
      if (previewStore.newCustomerOnboarded && previewStore.newCustomerDashboard) {
        return previewStore.newCustomerDashboard;
      }
      return {
        authenticated: true,
        user: { email: 'owner@spicehouse.pk', name: 'Bilal Ahmed', master_admin: false },
        onboarded: false,
      };
    }

    const demoTenant = previewStore.tenants[0];
    const demoInvoice = previewStore.invoices.find((i) => i.id === demoTenant.latest_invoice_id) || previewStore.invoices[0];
    const plan = PREVIEW_PACKAGES.plans.find((p) => p.id === demoTenant.plan_id) || PREVIEW_PACKAGES.plans[1];
    const trialDays = Math.max(0, Math.ceil((new Date(demoTenant.trial_ends_at).getTime() - Date.now()) / 86400000));

    return {
      authenticated: true,
      user: {
        email: ctx.previewPersona === 'master_admin' ? 'admin@rektrs.com' : demoTenant.owner_email,
        name: ctx.previewPersona === 'master_admin' ? 'Zill Bill Master Admin' : demoTenant.owner_name || 'Demo Owner',
        master_admin: ctx.previewPersona === 'master_admin',
      },
      onboarded: true,
      account: {
        id: 'acc_rektrs',
        email: demoTenant.owner_email,
        owner_name: demoTenant.owner_name,
        restaurant_name: demoTenant.restaurant_name,
        slug: demoTenant.slug,
        created_at: demoTenant.created_at,
      },
      tenant: {
        id: 'ten_rektrs',
        slug: demoTenant.slug,
        status: demoTenant.tenant_status,
        branch_name: demoTenant.branch_name,
        tables_count: demoTenant.tables_count,
        menu_items: demoTenant.menu_items || [],
        staff_pin_set: demoTenant.staff_pin_set,
      },
      subscription: {
        id: 'sub_rektrs',
        status: demoTenant.subscription_status,
        plan_id: demoTenant.plan_id,
        sendqon_addon: false,
        monthly_paisa: demoTenant.monthly_paisa,
        trial_ends_at: demoTenant.trial_ends_at,
        current_period_end: demoTenant.current_period_end,
      },
      invoice: {
        id: demoInvoice.id,
        amount_paisa: demoInvoice.amount_paisa,
        status: demoInvoice.status,
        kind: demoInvoice.kind,
        period_start: demoInvoice.period_start,
        period_end: demoInvoice.period_end,
        created_at: demoInvoice.created_at,
        paid_at: demoInvoice.paid_at,
      },
      plan,
      trial_days_left: trialDays,
      tenant_url: `https://${demoTenant.slug}.zillbill.com`,
      surfaces: buildSurfacesForSlug(demoTenant.slug),
    };
  }

  return requestJson<DashboardResponse>('/api/v1/dashboard');
}

export async function submitOnboarding(payload: OnboardingPayload): Promise<DashboardResponse> {
  if (isPreviewActive()) {
    const slug =
      payload.restaurant_name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 24) || 'my-restaurant';
    const plan = PREVIEW_PACKAGES.plans.find((p) => p.id === payload.plan) || PREVIEW_PACKAGES.plans[1];
    const now = Date.now();
    const day = 86400000;
    const invoiceId = `inv_sample_${Date.now().toString(36)}`;

    const created: DashboardResponse = {
      authenticated: true,
      user: {
        email: 'owner@spicehouse.pk',
        name: payload.onboarding.owner_name || 'Restaurant Owner',
        master_admin: false,
      },
      onboarded: true,
      existed: false,
      account: {
        id: `acc_${slug}`,
        email: 'owner@spicehouse.pk',
        owner_name: payload.onboarding.owner_name,
        restaurant_name: payload.restaurant_name,
        slug,
        created_at: new Date(now).toISOString(),
      },
      tenant: {
        id: `ten_${slug}`,
        slug,
        status: 'provisioned',
        branch_name: payload.onboarding.branch_name,
        tables_count: payload.onboarding.tables_count,
        menu_items: payload.onboarding.menu_items,
        staff_pin_set: true,
      },
      subscription: {
        id: `sub_${slug}`,
        status: 'trial',
        plan_id: plan.id,
        sendqon_addon: payload.sendqon_addon,
        monthly_paisa: plan.monthly_paisa,
        trial_ends_at: new Date(now + 3 * day).toISOString(),
        current_period_end: new Date(now + 3 * day).toISOString(),
      },
      invoice: {
        id: invoiceId,
        amount_paisa: plan.monthly_paisa,
        status: 'unpaid',
        kind: 'initial',
        period_start: new Date(now).toISOString(),
        period_end: new Date(now + 30 * day).toISOString(),
        created_at: new Date(now).toISOString(),
        paid_at: null,
      },
      plan,
      trial_days_left: 3,
      tenant_url: `https://${slug}.zillbill.com`,
      surfaces: buildSurfacesForSlug(slug),
    };

    previewStore.newCustomerOnboarded = true;
    previewStore.newCustomerDashboard = created;
    previewStore.tenants.unshift({
      restaurant_name: payload.restaurant_name,
      slug,
      subdomain: `${slug}.zillbill.com`,
      owner_email: 'owner@spicehouse.pk',
      owner_name: payload.onboarding.owner_name,
      branch_name: payload.onboarding.branch_name,
      tables_count: payload.onboarding.tables_count,
      menu_count: payload.onboarding.menu_items.length,
      menu_items: payload.onboarding.menu_items,
      staff_pin_set: true,
      tenant_status: 'provisioned',
      plan_id: plan.id,
      plan_name: plan.name,
      monthly_paisa: plan.monthly_paisa,
      subscription_status: 'trial',
      trial_ends_at: new Date(now + 3 * day).toISOString(),
      current_period_end: new Date(now + 3 * day).toISOString(),
      latest_invoice_id: invoiceId,
      invoice_status: 'unpaid',
      invoice_amount_paisa: plan.monthly_paisa,
      created_at: new Date(now).toISOString(),
    });
    return created;
  }

  return requestJson<DashboardResponse>('/api/v1/onboarding', {
    method: 'POST',
    body: payload,
  });
}

/* ── Tenant Host APIs ── */

export async function resolveTenant(slug?: string | null): Promise<TenantResolveResponse> {
  if (isPreviewActive()) {
    const lookup = (slug || 'rektrs').toLowerCase();
    const match = previewStore.tenants.find((t) => t.slug === lookup) || previewStore.tenants[0];
    return {
      tenant: {
        id: `ten_${match.slug}`,
        slug: match.slug,
        status: match.tenant_status,
        branch_name: match.branch_name,
        tables_count: match.tables_count,
        menu_items: match.menu_items || [],
        staff_pin_set: match.staff_pin_set,
      },
    };
  }
  const query = slug ? `?slug=${encodeURIComponent(slug)}` : '';
  return requestJson<TenantResolveResponse>(`/api/v1/tenant/resolve${query}`);
}

export async function checkTenantAccess(slug: string): Promise<TenantAccessResponse> {
  if (isPreviewActive()) {
    const match = previewStore.tenants.find((t) => t.slug === slug.toLowerCase()) || previewStore.tenants[0];
    return {
      slug: match.slug,
      allowed: match.tenant_status === 'provisioned' && match.subscription_status !== 'expired' && match.subscription_status !== 'suspended',
      tenant_status: match.tenant_status,
      subscription_status: match.subscription_status,
    };
  }
  return requestJson<TenantAccessResponse>(`/api/v1/tenant/${encodeURIComponent(slug)}/access`);
}

export async function submitTenantPin(pin: string): Promise<TenantPinResponse> {
  if (isPreviewActive()) {
    if (pin !== '1234' && pin !== '123456') {
      throw new ApiError(401, 'Invalid staff PIN. (Preview Mode sample PIN is 1234)');
    }
    const ctx = getHostContext();
    return { authenticated: true, slug: ctx.tenantSlug || 'rektrs' };
  }
  return requestJson<TenantPinResponse>('/api/v1/tenant/pin', {
    method: 'POST',
    body: { pin },
  });
}

/* ── Super Admin APIs (Master Admin Only) ── */

function assertPreviewMasterAdmin() {
  const ctx = getHostContext();
  if (ctx.previewPersona === 'logged_out') {
    throw new ApiError(401, 'login required');
  }
  if (ctx.previewPersona !== 'master_admin') {
    throw new ApiError(403, 'master admin only');
  }
}

export async function getAdminStats(): Promise<AdminStatsResponse> {
  if (isPreviewActive()) {
    assertPreviewMasterAdmin();
    const tenants = previewStore.tenants;
    const invoices = previewStore.invoices;
    const demos = previewStore.demoRequests;
    return {
      tenants_total: tenants.length,
      trial: tenants.filter((t) => t.subscription_status === 'trial').length,
      active: tenants.filter((t) => t.subscription_status === 'active').length,
      expired: tenants.filter((t) => t.subscription_status === 'expired').length,
      suspended: tenants.filter((t) => t.subscription_status === 'suspended' || t.tenant_status === 'suspended').length,
      expected_monthly_paisa: tenants
        .filter((t) => t.tenant_status === 'provisioned')
        .reduce((sum, t) => sum + t.monthly_paisa, 0),
      unpaid_invoices: invoices.filter((i) => i.status === 'unpaid').length,
      unpaid_paisa: invoices.filter((i) => i.status === 'unpaid').reduce((sum, i) => sum + i.amount_paisa, 0),
      paid_paisa: invoices.filter((i) => i.status === 'paid').reduce((sum, i) => sum + i.amount_paisa, 0),
      demo_requests_pending: demos.filter((d) => d.status === 'new').length,
      demo_requests_total: demos.length,
    };
  }
  return requestJson<AdminStatsResponse>('/api/v1/admin/stats');
}

export async function getAdminTenants(): Promise<{ tenants: AdminTenantView[]; count: number }> {
  if (isPreviewActive()) {
    assertPreviewMasterAdmin();
    return { tenants: [...previewStore.tenants], count: previewStore.tenants.length };
  }
  return requestJson('/api/v1/admin/tenants');
}

export async function getAdminTenantDetail(slug: string): Promise<{ tenant: AdminTenantView }> {
  if (isPreviewActive()) {
    assertPreviewMasterAdmin();
    const found = previewStore.tenants.find((t) => t.slug === slug);
    if (!found) throw new ApiError(404, 'Tenant not found');
    return { tenant: { ...found } };
  }
  return requestJson(`/api/v1/admin/tenants/${encodeURIComponent(slug)}`);
}

export async function suspendAdminTenant(slug: string): Promise<ConfirmedTenantMutation<AdminTenantView>> {
  if (isPreviewActive()) {
    assertPreviewMasterAdmin();
    const found = previewStore.tenants.find((t) => t.slug === slug);
    if (!found) throw new ApiError(404, 'Tenant not found');
    found.tenant_status = 'suspended';
    const result = { tenant: { ...found }, confirmed: true as const };
    if (!isConfirmedTenantMutation<AdminTenantView>(result, slug, 'suspended')) {
      throw new ApiError(502, 'Tenant suspension was not confirmed.');
    }
    return result;
  }
  const result = await requestJson<unknown>(`/api/v1/admin/tenants/${encodeURIComponent(slug)}/suspend`, { method: 'POST' });
  if (!isConfirmedTenantMutation<AdminTenantView>(result, slug, 'suspended')) {
    throw new ApiError(502, 'Tenant suspension was not confirmed. Refresh before retrying.');
  }
  return result;
}

export async function activateAdminTenant(slug: string): Promise<ConfirmedTenantMutation<AdminTenantView>> {
  if (isPreviewActive()) {
    assertPreviewMasterAdmin();
    const found = previewStore.tenants.find((t) => t.slug === slug);
    if (!found) throw new ApiError(404, 'Tenant not found');
    found.tenant_status = 'provisioned';
    if (found.subscription_status === 'expired') {
      found.subscription_status = 'active';
      found.current_period_end = new Date(Date.now() + 30 * 86400000).toISOString();
    }
    const result = { tenant: { ...found }, confirmed: true as const };
    if (!isConfirmedTenantMutation<AdminTenantView>(result, slug, 'provisioned')) {
      throw new ApiError(502, 'Tenant activation was not confirmed.');
    }
    return result;
  }
  const result = await requestJson<unknown>(`/api/v1/admin/tenants/${encodeURIComponent(slug)}/activate`, { method: 'POST' });
  if (!isConfirmedTenantMutation<AdminTenantView>(result, slug, 'provisioned')) {
    throw new ApiError(502, 'Tenant activation was not confirmed. Refresh before retrying.');
  }
  return result;
}

export async function extendAdminTenantTrial(slug: string, days: number): Promise<ConfirmedTenantMutation<AdminTenantView>> {
  if (isPreviewActive()) {
    assertPreviewMasterAdmin();
    if (!Number.isInteger(days) || days < 1 || days > 365) {
      throw new ApiError(400, 'Days must be between 1 and 365.');
    }
    const found = previewStore.tenants.find((t) => t.slug === slug);
    if (!found) throw new ApiError(404, 'Tenant not found');
    const periodEndMs = Date.parse(found.current_period_end || found.trial_ends_at);
    const baseMs = Number.isFinite(periodEndMs) ? Math.max(Date.now(), periodEndMs) : Date.now();
    const next = new Date(baseMs + days * 86400000).toISOString();
    found.trial_ends_at = next;
    found.current_period_end = next;
    found.subscription_status = 'trial';
    found.tenant_status = 'provisioned';
    const result = { tenant: { ...found }, confirmed: true as const };
    if (!isConfirmedTenantMutation<AdminTenantView>(result, slug, 'provisioned', 'trial')) {
      throw new ApiError(502, 'Trial extension was not confirmed.');
    }
    return result;
  }
  const result = await requestJson<unknown>(`/api/v1/admin/tenants/${encodeURIComponent(slug)}/extend-trial`, {
    method: 'POST',
    body: { days },
  });
  if (!isConfirmedTenantMutation<AdminTenantView>(result, slug, 'provisioned', 'trial')) {
    throw new ApiError(502, 'Trial extension was not confirmed. Refresh before retrying.');
  }
  return result;
}

export async function getAdminInvoices(): Promise<{ invoices: AdminInvoiceView[]; count: number }> {
  if (isPreviewActive()) {
    assertPreviewMasterAdmin();
    return { invoices: [...previewStore.invoices], count: previewStore.invoices.length };
  }
  return requestJson('/api/v1/admin/invoices');
}

export async function markAdminInvoicePaid(invoiceId: string): Promise<{ invoice: AdminInvoiceView }> {
  if (isPreviewActive()) {
    assertPreviewMasterAdmin();
    const inv = previewStore.invoices.find((i) => i.id === invoiceId);
    if (!inv) throw new ApiError(404, 'Invoice not found');
    if (inv.status !== 'paid') {
      inv.status = 'paid';
      inv.paid_at = new Date().toISOString();
      const tenant = previewStore.tenants.find((t) => t.slug === inv.slug);
      if (tenant) {
        tenant.invoice_status = 'paid';
        tenant.tenant_status = 'provisioned';
        tenant.subscription_status = 'active';
        tenant.current_period_end = new Date(Date.now() + 30 * 86400000).toISOString();
      }
    }
    return { invoice: { ...inv } };
  }
  return requestJson(`/api/v1/admin/invoices/${encodeURIComponent(invoiceId)}/mark-paid`, { method: 'POST' });
}

export interface AdminDemoPageResponse {
  demo_requests: AdminDemoRequest[];
  count: number;
  offset: number;
  has_more: boolean;
}
export async function getAdminDemoRequests(limit = 100, offset = 0, status: DemoPageStatus = '', search = ''): Promise<AdminDemoPageResponse> {
  if (isPreviewActive()) throw new ApiError(503, 'Live demo requests are not available in preview.');
  const data = await requestJson<unknown>(demoPagePath(limit, offset, status, search));
  if (!validDemoPage(data, limit, offset)) throw new ApiError(502, 'Demo request page response is incomplete or invalid.');
  return data as AdminDemoPageResponse;
}

export interface AdminDemoStatusMutationResponse {
  demo_request: AdminDemoRequest;
  confirmed: true;
}
export async function updateAdminDemoRequestStatus(
  id: string,
  status: DemoRequestStatus
): Promise<AdminDemoStatusMutationResponse> {
  if (isPreviewActive()) throw new ApiError(503, 'Live demo request updates are not available in preview.');
  const data = await requestJson<unknown>(`/api/v1/admin/demo-requests/${encodeURIComponent(id)}/status`, {
    method: 'POST',
    body: { status },
  });
  if (!validDemoStatusMutation(data, id, status)) {
    throw new ApiError(502, 'The server did not confirm the requested lead status.');
  }
  return data as AdminDemoStatusMutationResponse;
}

export async function runAdminBillingCycle(): Promise<BillingRunOutcome> {
  if (isPreviewActive()) return { kind: 'not_started', reason: 'preview' };
  return executeBillingRun();
}


/* Customer subscription management: real engine data only. */
export interface PlanChangeRequest {
  id: string;
  account_id: string;
  from_plan: PlanId;
  to_plan: PlanId;
  quoted_monthly_paisa: number;
  status: 'pending' | 'withdrawn' | 'declined';
  created_at: string;
  resolved_at?: string;
  resolution?: string;
}
export interface CustomerInvoicesResponse {
  invoices: DashboardInvoice[];
  has_more: boolean;
}
function requireLiveBilling() {
  if (isPreviewActive()) throw new ApiError(503, 'Live billing is not available in preview mode.');
}
export function getCustomerInvoices(status: InvoiceStatus | '', offset = 0, limit = 25): Promise<CustomerInvoicesResponse> {
  requireLiveBilling();
  const query = new URLSearchParams({ status, offset: String(offset), limit: String(limit) });
  return requestJson('/api/v1/customer/invoices?' + query.toString());
}
export function getCustomerPlanChanges(): Promise<{ requests: PlanChangeRequest[] }> {
  requireLiveBilling();
  return requestJson('/api/v1/customer/plan-change?limit=100');
}
export function requestCustomerPlanChange(planId: PlanId): Promise<{ request: PlanChangeRequest }> {
  requireLiveBilling();
  return requestJson('/api/v1/customer/plan-change', { method: 'POST', body: { plan_id: planId } });
}
export function withdrawCustomerPlanChange(id: string): Promise<{ request: PlanChangeRequest }> {
  requireLiveBilling();
  return requestJson('/api/v1/customer/plan-change/' + encodeURIComponent(id) + '/withdraw', { method: 'POST', body: {} });
}
export function getAdminPlanChanges(offset = 0): Promise<{ requests: PlanChangeRequest[] }> {
  requireLiveBilling();
  return requestJson('/api/v1/admin/plan-changes?limit=25&offset=' + encodeURIComponent(String(offset)));
}
export function declineAdminPlanChange(id: string, reason: string): Promise<{ request: PlanChangeRequest }> {
  requireLiveBilling();
  return requestJson('/api/v1/admin/plan-changes/' + encodeURIComponent(id) + '/decline', { method: 'POST', body: { reason } });
}

/* Owner identity and device security. All reads are account-scoped by the engine session. */
export interface CustomerProfile {
  email: string;
  display_name: string;
  phone: string;
  email_verified: boolean;
  has_password: boolean;
  provider: 'zillbill' | 'rektrs_id' | string;
  updated_at: string;
}
export interface ManagedCustomerSession {
  id: string;
  device: string;
  current: boolean;
  created_at: string;
  last_seen_at: string;
  expires_at: string;
}
export interface CustomerSecurityEvent {
  action: string;
  outcome: string;
  created_at: string;
}
function requireLiveAccountServices() {
  if (isPreviewActive()) throw new ApiError(503, 'Account security is not available in preview mode.');
}
export function getCustomerProfile(): Promise<{ profile: CustomerProfile }> {
  requireLiveAccountServices();
  return requestJson('/api/v1/customer/profile');
}
export function updateCustomerProfile(input: { display_name: string; phone: string }): Promise<{ profile: CustomerProfile }> {
  requireLiveAccountServices();
  return requestJson('/api/v1/customer/profile', { method: 'PUT', body: input });
}
export function getCustomerSessions(): Promise<{ sessions: ManagedCustomerSession[] }> {
  requireLiveAccountServices();
  return requestJson('/api/v1/customer/sessions');
}
export function revokeCustomerSession(id: string): Promise<{ revoked: boolean; current_session_revoked: boolean }> {
  requireLiveAccountServices();
  return requestJson('/api/v1/customer/sessions/' + encodeURIComponent(id), { method: 'DELETE' });
}
export function revokeOtherCustomerSessions(): Promise<{ revoked: number; current_session_preserved: boolean }> {
  requireLiveAccountServices();
  return requestJson('/api/v1/customer/sessions', { method: 'DELETE' });
}
export function changeCustomerPassword(input: { current_password: string; new_password: string }): Promise<{ ok: boolean; other_sessions_revoked: number }> {
  requireLiveAccountServices();
  return requestJson('/api/v1/customer/password/change', { method: 'POST', body: input });
}
export function getCustomerSecurityEvents(limit = 25): Promise<{ events: CustomerSecurityEvent[] }> {
  requireLiveAccountServices();
  return requestJson('/api/v1/customer/security-events?limit=' + encodeURIComponent(String(limit)));
}

export type ReminderDeliveryStatus = 'queued' | 'sending' | 'sent' | 'failed' | 'uncertain' | 'suppressed';
export interface AdminReminderDelivery {
  id: string;
  invoice_id?: string;
  restaurant_name: string;
  kind: string;
  status: ReminderDeliveryStatus;
  created_at: string;
  attempt_count: number;
  last_attempt_at?: string;
  next_attempt_at?: string;
  sent_at?: string;
  last_outcome?: string;
}
export interface AdminReminderDeliveryResponse {
  reminders: AdminReminderDelivery[];
  has_more: boolean;
  mailer_configured: boolean;
}

export function getAdminReminderDelivery(status: ReminderDeliveryStatus | '', offset: number, limit = 25): Promise<AdminReminderDeliveryResponse> {
  if (isPreviewActive()) throw new ApiError(503, 'Live billing reminder delivery is not available in preview.');
  const query = new URLSearchParams({ status, offset: String(offset), limit: String(limit) });
  return requestJson('/api/v1/admin/reminder-delivery?' + query.toString());
}

/* Read-only review of currently recorded expired subscription periods. */
export interface AdminBillingDiagnostic {
  subscription_id: string;
  restaurant_name: string;
  slug: string;
  period_end: string;
  subscription_count: number;
  tenant_count: number;
  unsuspended_tenant_count: number;
  renewal_invoice_count: number;
  renewal_invoice_id?: string;
  renewal_invoice_status?: string;
  expected_key_reminder_count: number;
  issues: string[];
}
export interface AdminBillingDiagnosticResponse {
  findings: AdminBillingDiagnostic[];
  has_more: boolean;
  checked_at: string;
  scope: 'current_expired_subscriptions';
}
export function getAdminBillingDiagnostics(issue: BillingDiagnosticIssue | '', offset: number, limit = 25): Promise<AdminBillingDiagnosticResponse> {
  if (isPreviewActive()) throw new ApiError(503, 'Live billing diagnostics are not available in preview.');
  const query = new URLSearchParams({ issue, offset: String(offset), limit: String(limit) });
  return requestJson('/api/v1/admin/billing-diagnostics?' + query.toString());
}
