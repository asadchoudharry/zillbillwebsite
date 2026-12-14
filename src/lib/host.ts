import { useSyncExternalStore } from 'react';

export type HostKind = 'marketing' | 'app' | 'tenant';
export type PreviewPersona = 'logged_out' | 'new_customer' | 'onboarded_customer' | 'master_admin';

export interface HostContext {
  kind: HostKind;
  isProductionDomain: boolean;
  tenantSlug: string | null;
  previewEnabled: boolean;
  previewPersona: PreviewPersona;
}

const PREVIEW_STORAGE_KEY = 'zillbill.preview.state';

interface StoredPreviewState {
  enabled: boolean;
  hostKind: HostKind;
  tenantSlug: string;
  persona: PreviewPersona;
}

const DEFAULT_PREVIEW_STATE: StoredPreviewState = {
  enabled: false,
  hostKind: 'marketing',
  tenantSlug: 'rektrs',
  persona: 'onboarded_customer',
};

const listeners = new Set<() => void>();

function detectProductionHost(): { isProductionDomain: boolean; kind: HostKind; tenantSlug: string | null } {
  if (typeof window === 'undefined') {
    return { isProductionDomain: false, kind: 'marketing', tenantSlug: null };
  }
  const hostname = window.location.hostname.toLowerCase();
  if (hostname === 'zillbill.com' || hostname === 'www.zillbill.com') {
    return { isProductionDomain: true, kind: 'marketing', tenantSlug: null };
  }
  if (hostname === 'app.zillbill.com') {
    return { isProductionDomain: true, kind: 'app', tenantSlug: null };
  }
  if (hostname.endsWith('.zillbill.com')) {
    const slug = hostname.slice(0, -'.zillbill.com'.length);
    if (slug && !slug.includes('.') && slug !== 'www' && slug !== 'app' && slug !== 'api') {
      return { isProductionDomain: true, kind: 'tenant', tenantSlug: slug };
    }
  }
  return { isProductionDomain: false, kind: 'marketing', tenantSlug: null };
}

function readStoredPreviewState(): StoredPreviewState {
  const prod = detectProductionHost();
  if (prod.isProductionDomain || typeof window === 'undefined') {
    return DEFAULT_PREVIEW_STATE;
  }
  try {
    const raw = window.sessionStorage.getItem(PREVIEW_STORAGE_KEY);
    if (!raw) return DEFAULT_PREVIEW_STATE;
    const parsed = JSON.parse(raw) as Partial<StoredPreviewState>;
    const validKinds: HostKind[] = ['marketing', 'app', 'tenant'];
    const validPersonas: PreviewPersona[] = ['logged_out', 'new_customer', 'onboarded_customer', 'master_admin'];
    return {
      enabled: Boolean(parsed.enabled),
      hostKind: validKinds.includes(parsed.hostKind as HostKind) ? (parsed.hostKind as HostKind) : 'marketing',
      tenantSlug: typeof parsed.tenantSlug === 'string' && parsed.tenantSlug.trim() ? parsed.tenantSlug.trim() : 'rektrs',
      persona: validPersonas.includes(parsed.persona as PreviewPersona)
        ? (parsed.persona as PreviewPersona)
        : 'onboarded_customer',
    };
  } catch {
    return DEFAULT_PREVIEW_STATE;
  }
}

let currentPreviewState: StoredPreviewState = readStoredPreviewState();

function persistAndEmit(next: StoredPreviewState) {
  currentPreviewState = next;
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors in sandboxed iframes
    }
  }
  listeners.forEach((fn) => fn());
}

export function getHostContext(): HostContext {
  const prod = detectProductionHost();
  if (prod.isProductionDomain) {
    return {
      kind: prod.kind,
      isProductionDomain: true,
      tenantSlug: prod.tenantSlug,
      previewEnabled: false,
      previewPersona: 'logged_out',
    };
  }
  if (!currentPreviewState.enabled) {
    return {
      kind: 'marketing',
      isProductionDomain: false,
      tenantSlug: null,
      previewEnabled: false,
      previewPersona: 'logged_out',
    };
  }
  return {
    kind: currentPreviewState.hostKind,
    isProductionDomain: false,
    tenantSlug: currentPreviewState.hostKind === 'tenant' ? currentPreviewState.tenantSlug : null,
    previewEnabled: true,
    previewPersona: currentPreviewState.persona,
  };
}

let cachedSnapshot: HostContext = getHostContext();

function getSnapshot(): HostContext {
  const next = getHostContext();
  if (
    cachedSnapshot.kind === next.kind &&
    cachedSnapshot.isProductionDomain === next.isProductionDomain &&
    cachedSnapshot.tenantSlug === next.tenantSlug &&
    cachedSnapshot.previewEnabled === next.previewEnabled &&
    cachedSnapshot.previewPersona === next.previewPersona
  ) {
    return cachedSnapshot;
  }
  cachedSnapshot = next;
  return cachedSnapshot;
}

export function useHostContext(): HostContext {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getSnapshot,
    getSnapshot
  );
}

export function setPreviewModeEnabled(enabled: boolean) {
  if (detectProductionHost().isProductionDomain) return;
  persistAndEmit({
    ...currentPreviewState,
    enabled,
    hostKind: enabled ? currentPreviewState.hostKind : 'marketing',
  });
}

export function setPreviewHost(hostKind: HostKind, tenantSlug = 'rektrs') {
  if (detectProductionHost().isProductionDomain) return;
  persistAndEmit({
    ...currentPreviewState,
    enabled: true,
    hostKind,
    tenantSlug,
  });
}

export function setPreviewPersona(persona: PreviewPersona) {
  if (detectProductionHost().isProductionDomain) return;
  persistAndEmit({
    ...currentPreviewState,
    enabled: true,
    persona,
  });
}

export function getAppHostOrigin(): string {
  const raw = (import.meta.env.VITE_REKTRS_APP_URL as string | undefined)?.trim();
  if (raw) {
    try {
      const parsed = new URL(raw);
      if (parsed.protocol === 'https:') return parsed.origin;
    } catch {
      // Fallback
    }
  }
  return 'https://app.zillbill.com';
}

export function getMarketingOrigin(): string {
  return 'https://zillbill.com';
}

export function getEngineOrigin(): string {
  return 'https://api.zillbill.com';
}
