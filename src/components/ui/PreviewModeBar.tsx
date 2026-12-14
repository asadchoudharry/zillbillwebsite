import { useNavigate } from 'react-router-dom';
import { Eye, Layers, X } from 'lucide-react';
import {
  setPreviewHost,
  setPreviewModeEnabled,
  setPreviewPersona,
  useHostContext,
  type HostKind,
  type PreviewPersona,
} from '@/lib/host';

/**
 * Non-production Preview Mode control bar.
 * Strictly returns null on production domains (zillbill.com, app.zillbill.com, *.zillbill.com).
 * Allows inspecting all four hosts and role states in dev/preview before live Keycloak cookies are active.
 */
export function PreviewModeBar() {
  const ctx = useHostContext();
  const navigate = useNavigate();

  // Never render on any production *.zillbill.com host
  if (ctx.isProductionDomain) return null;

  const switchHost = (kind: HostKind, defaultPath: string, persona?: PreviewPersona) => {
    setPreviewHost(kind, 'rektrs');
    if (persona) setPreviewPersona(persona);
    navigate(defaultPath, { replace: true });
  };

  if (!ctx.previewEnabled) {
    return (
      <div className="fixed bottom-4 left-4 z-[80]">
        <button
          type="button"
          onClick={() => setPreviewModeEnabled(true)}
          className="min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-[#101820] hover:bg-[#1E293B] border border-white/15 rounded-lg shadow-[0_8px_24px_rgba(16,24,32,0.22)] transition-colors cursor-pointer whitespace-nowrap"
        >
          <Eye className="w-3.5 h-3.5 text-[#C8F546]" aria-hidden="true" />
          <span>Preview Mode (Sample Data)</span>
        </button>
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label="Preview Mode host and role switcher"
      className="sticky top-0 z-[85] bg-amber-950 text-amber-50 border-b border-amber-800/80"
    >
      <div className="max-w-[1440px] mx-auto px-4 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 font-medium">
          <Layers className="w-3.5 h-3.5 text-[#C8F546] shrink-0" aria-hidden="true" />
          <span>Preview Mode (Sample Data)</span>
          <span className="text-amber-300/80 hidden sm:inline">· Production enforces strict subdomain routing</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => switchHost('marketing', '/')}
            className={`px-2.5 py-1.5 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap ${
              ctx.kind === 'marketing'
                ? 'bg-[#C8F546] text-[#101820]'
                : 'bg-amber-900/70 text-amber-100 hover:bg-amber-800'
            }`}
          >
            zillbill.com
          </button>
          <button
            type="button"
            onClick={() => switchHost('app', '/onboarding', 'new_customer')}
            className={`px-2.5 py-1.5 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap ${
              ctx.kind === 'app' && ctx.previewPersona === 'new_customer'
                ? 'bg-[#C8F546] text-[#101820]'
                : 'bg-amber-900/70 text-amber-100 hover:bg-amber-800'
            }`}
          >
            app · Onboarding
          </button>
          <button
            type="button"
            onClick={() => switchHost('app', '/dashboard', 'onboarded_customer')}
            className={`px-2.5 py-1.5 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap ${
              ctx.kind === 'app' && ctx.previewPersona === 'onboarded_customer'
                ? 'bg-[#C8F546] text-[#101820]'
                : 'bg-amber-900/70 text-amber-100 hover:bg-amber-800'
            }`}
          >
            app · Dashboard
          </button>
          <button
            type="button"
            onClick={() => switchHost('app', '/admin', 'master_admin')}
            className={`px-2.5 py-1.5 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap ${
              ctx.kind === 'app' && ctx.previewPersona === 'master_admin'
                ? 'bg-[#C8F546] text-[#101820]'
                : 'bg-amber-900/70 text-amber-100 hover:bg-amber-800'
            }`}
          >
            app · /admin
          </button>
          <button
            type="button"
            onClick={() => switchHost('tenant', '/', 'onboarded_customer')}
            className={`px-2.5 py-1.5 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap ${
              ctx.kind === 'tenant'
                ? 'bg-[#C8F546] text-[#101820]'
                : 'bg-amber-900/70 text-amber-100 hover:bg-amber-800'
            }`}
          >
            rektrs.zillbill.com
          </button>

          <select
            aria-label="Preview auth role"
            value={ctx.previewPersona}
            onChange={(e) => setPreviewPersona(e.target.value as PreviewPersona)}
            className="ml-1 px-2 py-1.5 rounded-md bg-amber-900 text-amber-50 border border-amber-700 text-xs cursor-pointer"
          >
            <option value="logged_out">Role: Logged out</option>
            <option value="new_customer">Role: New Customer</option>
            <option value="onboarded_customer">Role: Active Customer</option>
            <option value="master_admin">Role: Master Admin</option>
          </select>

          <button
            type="button"
            onClick={() => {
              setPreviewModeEnabled(false);
              navigate('/', { replace: true });
            }}
            aria-label="Exit Preview Mode and return to Live API"
            className="ml-1 inline-flex items-center gap-1 px-2 py-1.5 rounded-md bg-amber-900/80 hover:bg-amber-800 text-amber-100 cursor-pointer whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Exit</span>
          </button>
        </div>
      </div>
    </div>
  );
}
