import { getAppHostOrigin, getEngineOrigin, getHostContext } from './host';

export const KEYCLOAK_ISSUER = 'https://login.rektrs.com/realms/zillbill';
export const KEYCLOAK_CLIENT_ID = 'zillbill-engine';
export const KEYCLOAK_REDIRECT_URI = `${getAppHostOrigin()}/`;

export const PKCE_STORAGE_KEYS = {
  verifier: 'zillbill.pkce.verifier',
  state: 'zillbill.pkce.state',
  nonce: 'zillbill.pkce.nonce',
  returnTo: 'zillbill.returnTo',
} as const;

export interface AuthSession {
  authenticated: boolean;
  email?: string;
  name?: string;
  master_admin?: boolean;
  expires_at?: string;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function generateRandomBase64Url(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  window.crypto.getRandomValues(bytes);
  return bytesToBase64Url(bytes);
}

async function computeS256Challenge(verifier: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(verifier);
  const digest = await window.crypto.subtle.digest('SHA-256', data);
  return bytesToBase64Url(new Uint8Array(digest));
}

/**
 * Validates zillbill.returnTo against strict open-redirect rules:
 * allows same-site relative paths (/dashboard, /admin) or https://*.zillbill.com URLs only.
 */
export function sanitizeReturnTo(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.startsWith('/\\')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (parsed.protocol === 'https:' && (host === 'zillbill.com' || host.endsWith('.zillbill.com'))) {
      return parsed.toString();
    }
  } catch {
    return null;
  }

  return null;
}

export function saveReturnTo(target: string | null | undefined) {
  const safe = sanitizeReturnTo(target);
  if (!safe || typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(PKCE_STORAGE_KEYS.returnTo, safe);
  } catch {
    // Ignore storage restriction
  }
}

export function consumeReturnTo(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(PKCE_STORAGE_KEYS.returnTo);
    window.sessionStorage.removeItem(PKCE_STORAGE_KEYS.returnTo);
    return sanitizeReturnTo(raw);
  } catch {
    return null;
  }
}

/**
 * Builds fresh PKCE S256 parameters and redirects straight to Keycloak login (/auth)
 * or signup (/registrations). Never links directly to the base URL without PKCE.
 */
export async function buildKeycloakUrl(flow: 'login' | 'signup', returnTo?: string): Promise<string> {
  const verifier = generateRandomBase64Url(32);
  const challenge = await computeS256Challenge(verifier);
  const state = generateRandomBase64Url(24);
  const nonce = generateRandomBase64Url(24);

  window.sessionStorage.setItem(PKCE_STORAGE_KEYS.verifier, verifier);
  window.sessionStorage.setItem(PKCE_STORAGE_KEYS.state, state);
  window.sessionStorage.setItem(PKCE_STORAGE_KEYS.nonce, nonce);

  if (returnTo) {
    saveReturnTo(returnTo);
  }

  const endpoint = flow === 'signup' ? 'registrations' : 'auth';
  const params = new URLSearchParams({
    client_id: KEYCLOAK_CLIENT_ID,
    response_type: 'code',
    scope: 'openid',
    redirect_uri: KEYCLOAK_REDIRECT_URI,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    state,
    nonce,
  });

  return `${KEYCLOAK_ISSUER}/protocol/openid-connect/${endpoint}?${params.toString()}`;
}

export async function redirectToKeycloak(flow: 'login' | 'signup', returnTo?: string): Promise<void> {
  const url = await buildKeycloakUrl(flow, returnTo);
  window.location.assign(url);
}

function getAuthEndpoint(path: string): { url: string; credentials: RequestCredentials } {
  const ctx = getHostContext();
  // On app.zillbill.com and <slug>.zillbill.com, use same-origin /api/v1/* proxy with credentials: 'same-origin'.
  // On zillbill.com marketing host, call https://api.zillbill.com with credentials: 'include' (CORS allows *.zillbill.com).
  if (ctx.isProductionDomain && ctx.kind === 'marketing') {
    return { url: `${getEngineOrigin()}${path}`, credentials: 'include' };
  }
  return { url: path, credentials: 'same-origin' };
}

export async function fetchSessionMe(): Promise<AuthSession> {
  const ctx = getHostContext();
  if (!ctx.isProductionDomain && ctx.previewEnabled) {
    if (ctx.previewPersona === 'logged_out') {
      return { authenticated: false };
    }
    if (ctx.previewPersona === 'master_admin') {
      return {
        authenticated: true,
        email: 'admin@rektrs.com',
        name: 'Zill Bill Master Admin',
        master_admin: true,
        expires_at: new Date(Date.now() + 7 * 3600 * 1000).toISOString(),
      };
    }
    return {
      authenticated: true,
      email: ctx.previewPersona === 'new_customer' ? 'owner@spicehouse.pk' : 'demo@rektrs.com',
      name: ctx.previewPersona === 'new_customer' ? 'Bilal Ahmed' : 'Rektrs Demo Owner',
      master_admin: false,
      expires_at: new Date(Date.now() + 7 * 3600 * 1000).toISOString(),
    };
  }

  const { url, credentials } = getAuthEndpoint('/api/v1/auth/me');
  try {
    const res = await fetch(url, {
      method: 'GET',
      credentials,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      return { authenticated: false };
    }
    const data = (await res.json()) as AuthSession;
    return data.authenticated ? data : { authenticated: false };
  } catch {
    return { authenticated: false };
  }
}

export async function exchangeAuthCallback(code: string, state: string): Promise<AuthSession> {
  const expectedState = window.sessionStorage.getItem(PKCE_STORAGE_KEYS.state);
  const verifier = window.sessionStorage.getItem(PKCE_STORAGE_KEYS.verifier);
  const nonce = window.sessionStorage.getItem(PKCE_STORAGE_KEYS.nonce);

  // Immediately clear one-time PKCE secrets from sessionStorage
  window.sessionStorage.removeItem(PKCE_STORAGE_KEYS.state);
  window.sessionStorage.removeItem(PKCE_STORAGE_KEYS.verifier);
  window.sessionStorage.removeItem(PKCE_STORAGE_KEYS.nonce);

  if (!expectedState || expectedState !== state) {
    throw new Error('Authentication state verification failed. Please sign in again.');
  }
  if (!verifier || !nonce) {
    throw new Error('Your sign-in session expired before completion. Please try logging in again.');
  }

  const res = await fetch('/api/v1/auth/callback', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      code,
      code_verifier: verifier,
      redirect_uri: KEYCLOAK_REDIRECT_URI,
      nonce,
    }),
  });

  const data = (await res.json().catch(() => ({}))) as AuthSession & { error?: string };
  if (!res.ok || !data.authenticated) {
    throw new Error(data.error || 'Could not complete sign-in with Zill Bill. Please try again.');
  }
  return data;
}

export async function logoutSession(): Promise<void> {
  const ctx = getHostContext();
  if (!ctx.isProductionDomain && ctx.previewEnabled) {
    return;
  }
  const { url, credentials } = getAuthEndpoint('/api/v1/auth/logout');
  try {
    await fetch(url, {
      method: 'POST',
      credentials,
      headers: { Accept: 'application/json' },
    });
  } catch {
    // Best-effort clear even if network drops
  }
}
