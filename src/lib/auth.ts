import { getAppHostOrigin, getEngineOrigin, getHostContext, getMarketingOrigin } from './host';
import { appReturnPath } from './auth-routing';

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
  email_verified?: boolean;
  has_password?: boolean;
  verification_email_sent?: boolean;
  identity_status_unavailable?: boolean;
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

/*
 * PKCE handoff across hosts: login may start on zillbill.com while the
 * Keycloak callback lands on app.zillbill.com — sessionStorage is per-origin,
 * so the one-time verifier/state/nonce/returnTo are also kept in short-lived
 * (10 min) Secure cookies scoped to .zillbill.com, and cleared on callback.
 */
const PKCE_COOKIE_MAX_AGE = 600;

function setPkceCookie(key: string, value: string) {
  if (typeof document === 'undefined') return;
  const host = window.location.hostname.toLowerCase();
  const domain = host === 'zillbill.com' || host.endsWith('.zillbill.com') ? '; Domain=.zillbill.com' : '';
  document.cookie = `${key}=${encodeURIComponent(value)}; Path=/; Max-Age=${PKCE_COOKIE_MAX_AGE}; SameSite=Lax; Secure${domain}`;
}

function getPkceCookie(key: string): string | null {
  if (typeof document === 'undefined') return null;
  const prefix = `${key}=`;
  for (const part of document.cookie.split(';')) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      try {
        return decodeURIComponent(trimmed.slice(prefix.length));
      } catch {
        return null;
      }
    }
  }
  return null;
}

function clearPkceCookie(key: string) {
  if (typeof document === 'undefined') return;
  const host = window.location.hostname.toLowerCase();
  const domain = host === 'zillbill.com' || host.endsWith('.zillbill.com') ? '; Domain=.zillbill.com' : '';
  document.cookie = `${key}=; Path=/; Max-Age=0; SameSite=Lax; Secure${domain}`;
}

function storePkceValue(key: string, value: string) {
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    // Ignore storage restriction; cookie below is the cross-host copy
  }
  setPkceCookie(key, value);
}

function readPkceValue(key: string): string | null {
  try {
    const fromStorage = window.sessionStorage.getItem(key);
    if (fromStorage) return fromStorage;
  } catch {
    // Fall through to cookie
  }
  return getPkceCookie(key);
}

function clearPkceValue(key: string) {
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    // Ignore storage restriction
  }
  clearPkceCookie(key);
}

export function saveReturnTo(target: string | null | undefined) {
  const safe = sanitizeReturnTo(target);
  if (!safe || typeof window === 'undefined') return;
  storePkceValue(PKCE_STORAGE_KEYS.returnTo, safe);
}

export function consumeReturnTo(): string | null {
  if (typeof window === 'undefined') return null;
  const raw = readPkceValue(PKCE_STORAGE_KEYS.returnTo);
  clearPkceValue(PKCE_STORAGE_KEYS.returnTo);
  return sanitizeReturnTo(raw);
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

  storePkceValue(PKCE_STORAGE_KEYS.verifier, verifier);
  storePkceValue(PKCE_STORAGE_KEYS.state, state);
  storePkceValue(PKCE_STORAGE_KEYS.nonce, nonce);

  clearPkceValue(PKCE_STORAGE_KEYS.returnTo);
  if (returnTo) saveReturnTo(appReturnPath(returnTo));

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
        email: 'asadchoudhary@rektrs.com',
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
  const res = await fetch(url, { credentials, cache: 'no-store', headers: { Accept: 'application/json' } });
  if (res.status === 401) return { authenticated: false };
  if (!res.ok) throw new Error('Unable to check your Zill Bill session. Please retry.');
  const data = (await res.json()) as AuthSession;
  if (data.authenticated !== true) throw new Error('Unexpected session response. Please retry.');
  return data;
}

export async function exchangeAuthCallback(code: string, state: string): Promise<AuthSession> {
  const expectedState = readPkceValue(PKCE_STORAGE_KEYS.state);
  const verifier = readPkceValue(PKCE_STORAGE_KEYS.verifier);
  const nonce = readPkceValue(PKCE_STORAGE_KEYS.nonce);

  // Immediately clear one-time PKCE secrets from storage and cookies
  clearPkceValue(PKCE_STORAGE_KEYS.state);
  clearPkceValue(PKCE_STORAGE_KEYS.verifier);
  clearPkceValue(PKCE_STORAGE_KEYS.nonce);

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
  await hostedAuthRequest<{ authenticated: boolean }>('logout', {});
}

export type AuthMode = { mode: 'own' | 'both' | 'keycloak'; turnstile_site_key?: string };
export async function hostedAuthRequest<T>(action: string, body?: unknown): Promise<T> {
  const { url, credentials } = getAuthEndpoint('/api/v1/auth/' + action);
  const res = await fetch(url, {
    method: body === undefined ? 'GET' : 'POST',
    credentials,
    cache: 'no-store',
    headers: { Accept: 'application/json', ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => null) as (T & { error?: string }) | null;
  if (!res.ok || data === null) {
    throw new Error(data?.error || 'Zill Bill could not complete your request. Please retry.');
  }
  return data;
}
export function getAuthMode(): Promise<AuthMode> {
  const ctx = getHostContext();
  if (!ctx.isProductionDomain && ctx.previewEnabled) return Promise.resolve({ mode: 'both' });
  return hostedAuthRequest<AuthMode>('mode');
}
export function hostedLoginURL(returnTo?: string): string {
  const path = appReturnPath(returnTo);
  return getMarketingOrigin() + '/login' + (path ? '?returnTo=' + encodeURIComponent(path) : '');
}
