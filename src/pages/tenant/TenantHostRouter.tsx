import { useCallback, useEffect, useState } from 'react';
import { Link, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChefHat,
  CreditCard,
  KeyRound,
  Lock,
  Monitor,
  RefreshCw,
  Smartphone,
} from 'lucide-react';
import { BRAND_ASSETS } from '@/data/assets';
import {
  ApiError,
  checkTenantAccess,
  resolveTenant,
  submitTenantPin,
  type DashboardTenant,
  type TenantAccessResponse,
} from '@/lib/api';
import { getAppHostOrigin, getMarketingOrigin, setPreviewHost, useHostContext } from '@/lib/host';
import { formatPaisa } from '@/lib/money';
import { useFeedback } from '@/components/ui/FeedbackProvider';

interface SurfaceMeta {
  id: 'pos' | 'kitchen' | 'waiter' | 'pay' | 'owner';
  path: string;
  role: string;
  product: string;
  description: string;
  dark?: boolean;
  icon: typeof Monitor;
}

const TENANT_SURFACES: SurfaceMeta[] = [
  {
    id: 'pos',
    path: '/pos',
    role: 'Cashier',
    product: 'Zill Bill POS',
    description: 'Counter order entry, shift opening float, blind Close-Z, and takeaway billing.',
    icon: Monitor,
  },
  {
    id: 'kitchen',
    path: '/kitchen',
    role: 'Chef / Kitchen',
    product: 'Zill Bill Kitchen',
    description: 'Dark-mode station KDS routing, prep timers, and expo pass coordination.',
    dark: true,
    icon: ChefHat,
  },
  {
    id: 'waiter',
    path: '/waiter',
    role: 'Waiter / Service',
    product: 'Zill Bill Connect',
    description: 'Tableside floor plan ordering, modifiers, and course firing.',
    icon: Smartphone,
  },
  {
    id: 'pay',
    path: '/pay',
    role: 'Payments',
    product: 'Zill Bill Pay',
    description: 'Multi-tender checkout, split checks, and fiscal receipt settlement.',
    icon: CreditCard,
  },
  {
    id: 'owner',
    path: '/owner',
    role: 'Owner / Manager',
    product: 'Zill Bill Insights',
    description: 'Branch sales summary, menu catalog visibility, and shift oversight.',
    icon: BarChart3,
  },
];

function SurfaceEntryView({
  surface,
  tenant,
  pinUnlocked,
  onUnlockRequest,
}: {
  surface: SurfaceMeta;
  tenant: DashboardTenant;
  pinUnlocked: boolean;
  onUnlockRequest: () => void;
}) {
  const Icon = surface.icon;
  const isDark = Boolean(surface.dark);

  return (
    <div className="space-y-6">
      <Link
        to="/"
        className={`inline-flex items-center gap-1.5 text-xs font-semibold hover:underline ${
          isDark ? 'text-slate-300 hover:text-white' : 'text-[#475569] hover:text-[#101820]'
        }`}
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Back to {tenant.branch_name} Launcher</span>
      </Link>

      <div
        className={`rounded-2xl p-6 sm:p-8 border space-y-6 ${
          isDark
            ? 'bg-[#0B1120] text-white border-white/12'
            : 'bg-white text-[#101820] border-[#101820]/12'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-[#101820] text-[#C8F546] border border-white/10 flex items-center justify-center shrink-0">
              <Icon className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <div className={`text-xs font-medium ${isDark ? 'text-[#C8F546]' : 'text-[#64748B]'}`}>
                {surface.product} · Surface Entry Launcher
              </div>
              <h1 className="text-2xl font-bold">{surface.role}</h1>
              <p className={`text-sm max-w-2xl leading-relaxed ${isDark ? 'text-slate-300' : 'text-[#475569]'}`}>
                {surface.description}
              </p>
            </div>
          </div>

          <div className="text-right text-xs space-y-1">
            <div className={isDark ? 'text-slate-400' : 'text-[#64748B]'}>Staff PIN Session</div>
            <div
              className={`font-semibold inline-flex items-center gap-1.5 ${
                pinUnlocked ? 'text-[#059669]' : isDark ? 'text-amber-300' : 'text-amber-700'
              }`}
            >
              {pinUnlocked ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Verified (12h session)</span>
                </>
              ) : (
                <>
                  <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Not unlocked yet</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Honest Runtime Status Note */}
        <div
          className={`p-4 rounded-xl border text-xs sm:text-sm leading-relaxed ${
            isDark
              ? 'bg-white/5 border-white/12 text-slate-200'
              : 'bg-[#F7F8F3] border-[#101820]/10 text-[#475569]'
          }`}
        >
          <span className={`font-semibold ${isDark ? 'text-white' : 'text-[#101820]'}`}>
            Entry launcher active:
          </span>{' '}
          Your restaurant tenant ({tenant.slug}.zillbill.com), branch settings, and Staff PIN authentication are live. Full runtime application wiring for {surface.product} behind this route is currently in progress.
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className={`p-4 rounded-xl border ${isDark ? 'border-white/10 bg-white/5' : 'border-[#101820]/10 bg-[#F7F8F3]'}`}>
            <div className={isDark ? 'text-slate-400' : 'text-[#64748B]'}>Branch</div>
            <div className="font-bold text-sm mt-1">{tenant.branch_name}</div>
          </div>
          <div className={`p-4 rounded-xl border ${isDark ? 'border-white/10 bg-white/5' : 'border-[#101820]/10 bg-[#F7F8F3]'}`}>
            <div className={isDark ? 'text-slate-400' : 'text-[#64748B]'}>Configured Tables</div>
            <div className="font-mono-tabular font-bold text-sm mt-1">{tenant.tables_count}</div>
          </div>
          <div className={`p-4 rounded-xl border ${isDark ? 'border-white/10 bg-white/5' : 'border-[#101820]/10 bg-[#F7F8F3]'}`}>
            <div className={isDark ? 'text-slate-400' : 'text-[#64748B]'}>Starter Menu Items</div>
            <div className="font-mono-tabular font-bold text-sm mt-1">{tenant.menu_items?.length ?? 0}</div>
          </div>
        </div>

        {!pinUnlocked && tenant.staff_pin_set && (
          <div className="pt-2">
            <button
              type="button"
              onClick={onUnlockRequest}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#101820] bg-[#C8F546] hover:bg-[#D4FA63] rounded-lg border border-[#101820]/15 cursor-pointer"
            >
              <KeyRound className="w-4 h-4" aria-hidden="true" />
              <span>Unlock with Branch Staff PIN</span>
            </button>
          </div>
        )}

        {tenant.menu_items && tenant.menu_items.length > 0 && (
          <div className="space-y-2.5 pt-2 border-t border-current/10">
            <h2 className="text-xs font-semibold opacity-75">Provisioned Branch Menu Items</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {tenant.menu_items.slice(0, 8).map((item, idx) => (
                <div
                  key={`${item.name}-${idx}`}
                  className={`px-3.5 py-2.5 rounded-lg flex items-center justify-between gap-3 ${
                    isDark ? 'bg-white/5' : 'bg-[#F7F8F3]'
                  }`}
                >
                  <span className="font-medium truncate">{item.name}</span>
                  <span className="font-mono-tabular shrink-0 opacity-80">
                    {item.price_paisa !== undefined ? formatPaisa(item.price_paisa) : '—'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function TenantHostRouter({ slug }: { slug: string }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const host = useHostContext();
  const { toast } = useFeedback();

  const [tenant, setTenant] = useState<DashboardTenant | null>(null);
  const [access, setAccess] = useState<TenantAccessResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinValue, setPinValue] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinSubmitting, setPinSubmitting] = useState(false);
  const [pinUnlocked, setPinUnlocked] = useState(false);

  const loadTenant = useCallback(async () => {
    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const resolved = await resolveTenant(slug);
      const accessRes = await checkTenantAccess(resolved.tenant.slug);
      setTenant(resolved.tenant);
      setAccess(accessRes);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setNotFound(true);
      } else {
        setError(err instanceof Error ? err.message : 'Unable to resolve this restaurant workspace.');
      }
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void loadTenant();
  }, [loadTenant, host.previewEnabled]);

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4,6}$/.test(pinValue)) {
      setPinError('Enter your 4 to 6 digit numeric Staff PIN.');
      return;
    }
    setPinSubmitting(true);
    setPinError(null);
    try {
      await submitTenantPin(pinValue);
      setPinUnlocked(true);
      setPinModalOpen(false);
      setPinValue('');
      toast.success('Branch Staff PIN verified for this device.');
    } catch (err) {
      setPinError(err instanceof Error ? err.message : 'Invalid Staff PIN.');
    } finally {
      setPinSubmitting(false);
    }
  };

  const handleOpenOwnerDashboard = () => {
    if (!host.isProductionDomain && host.previewEnabled) {
      setPreviewHost('app');
      navigate('/dashboard');
      return;
    }
    window.location.assign(`${getAppHostOrigin()}/dashboard`);
  };

  const isKitchenDark = pathname === '/kitchen';

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F8F3] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl bg-white border border-[#101820]/10 p-8 space-y-4">
          <div className="h-6 w-32 bg-[#101820]/10 rounded animate-pulse" />
          <div className="h-4 w-56 bg-[#101820]/8 rounded animate-pulse" />
          <div className="h-24 w-full bg-[#101820]/6 rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="min-h-screen bg-[#F7F8F3] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl bg-white border border-[#101820]/12 p-8 text-center space-y-5">
          <img src={BRAND_ASSETS.logoPrimary} alt="Zill Bill" className="h-7 w-auto mx-auto" />
          <div className="space-y-1.5">
            <p className="text-xs font-mono-tabular text-[#64748B]">{slug}.zillbill.com</p>
            <h1 className="text-xl font-bold text-[#101820]">Restaurant workspace not found</h1>
            <p className="text-sm text-[#475569]">
              Double-check your subdomain address or launch a new workspace on Zill Bill.
            </p>
          </div>
          <a
            href={getMarketingOrigin()}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#101820] bg-[#C8F546] rounded-lg border border-[#101820]/15"
          >
            <span>Go to zillbill.com</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>
      </div>
    );
  }

  if (error || !tenant || !access) {
    return (
      <div className="min-h-screen bg-[#F7F8F3] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl bg-white border border-red-200 p-8 text-center space-y-4">
          <AlertCircle className="w-6 h-6 text-red-600 mx-auto" aria-hidden="true" />
          <h1 className="text-lg font-bold text-[#101820]">Workspace temporarily unavailable</h1>
          <p className="text-sm text-[#475569]">{error}</p>
          <button
            type="button"
            onClick={() => void loadTenant()}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold bg-[#C8F546] text-[#101820] rounded-lg border border-[#101820]/15 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      </div>
    );
  }

  if (!access.allowed) {
    return (
      <div className="min-h-screen bg-[#F7F8F3] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl bg-white border border-[#101820]/12 p-8 space-y-5 text-center">
          <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-mono-tabular text-[#64748B]">
              {tenant.slug}.zillbill.com · {access.subscription_status}
            </p>
            <h1 className="text-xl font-bold text-[#101820]">Workspace access paused</h1>
            <p className="text-sm text-[#475569] leading-relaxed">
              This restaurant workspace is currently <span className="font-semibold capitalize">{access.tenant_status}</span> ({access.subscription_status}). Restaurant owners can review invoice status in the Customer Dashboard.
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenOwnerDashboard}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#101820] bg-[#C8F546] hover:bg-[#D4FA63] rounded-lg border border-[#101820]/15 cursor-pointer"
          >
            <span>Open Owner Dashboard</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${isKitchenDark ? 'bg-[#070B14] text-white' : 'bg-[#F7F8F3] text-[#101820]'}`}>
      {/* Tenant Host Header */}
      <header
        className={`border-b px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 ${
          isKitchenDark ? 'bg-[#0B1120] border-white/10' : 'bg-white border-[#101820]/10'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <Link to="/" className="shrink-0">
            <img
              src={isKitchenDark ? BRAND_ASSETS.logoReversedWhite : BRAND_ASSETS.logoPrimary}
              alt="Zill Bill"
              className="h-6 w-auto"
            />
          </Link>
          <span className="text-xs opacity-40" aria-hidden="true">/</span>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-bold truncate">{tenant.branch_name}</div>
            <div className="font-mono-tabular text-[11px] opacity-65 truncate">{tenant.slug}.zillbill.com</div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {tenant.staff_pin_set && (
            <button
              type="button"
              onClick={() => setPinModalOpen(true)}
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                pinUnlocked
                  ? 'border-[#059669]/35 bg-[#059669]/10 text-[#059669]'
                  : 'border-[#101820]/15 bg-[#C8F546] text-[#101820]'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{pinUnlocked ? 'PIN Verified' : 'Staff PIN'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleOpenOwnerDashboard}
            className={`min-h-[40px] px-3 py-2 text-xs font-medium rounded-lg border cursor-pointer whitespace-nowrap ${
              isKitchenDark
                ? 'border-white/15 text-slate-200 hover:bg-white/5'
                : 'border-[#101820]/15 text-[#101820] hover:bg-[#F7F8F3]'
            }`}
          >
            Owner Dashboard
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <Routes>
          <Route
            path="/"
            element={
              <div className="space-y-8">
                <div className="space-y-2">
                  <p className="text-xs font-mono-tabular text-[#64748B]">
                    {tenant.slug}.zillbill.com · {access.subscription_status} · {tenant.tables_count} tables
                  </p>
                  <h1 className="text-2xl sm:text-3xl font-bold text-[#101820]">
                    {tenant.branch_name} — Surface Launcher
                  </h1>
                  <p className="text-sm text-[#475569] max-w-2xl">
                    Select an operating surface below to open its entry launcher page on this restaurant subdomain.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {TENANT_SURFACES.map((surface) => {
                    const Icon = surface.icon;
                    return (
                      <Link
                        key={surface.id}
                        to={surface.path}
                        className="group rounded-xl bg-white border border-[#101820]/12 hover:border-[#101820]/35 p-5 flex flex-col justify-between gap-5 transition-colors"
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="w-10 h-10 rounded-lg bg-[#101820] text-[#C8F546] flex items-center justify-center">
                              <Icon className="w-5 h-5" aria-hidden="true" />
                            </div>
                            <span className="text-xs font-medium text-[#64748B]">{surface.product}</span>
                          </div>
                          <div>
                            <h2 className="text-base font-bold text-[#101820]">{surface.role}</h2>
                            <p className="text-xs text-[#475569] mt-1 leading-relaxed">{surface.description}</p>
                          </div>
                        </div>
                        <div className="flex items-center justify-between pt-3 border-t border-[#101820]/8 text-xs font-semibold text-[#101820]">
                          <span className="font-mono-tabular text-[#64748B]">{surface.path}</span>
                          <span className="inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                            Open Launcher <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            }
          />
          {TENANT_SURFACES.map((surface) => (
            <Route
              key={surface.id}
              path={surface.path}
              element={
                <SurfaceEntryView
                  surface={surface}
                  tenant={tenant}
                  pinUnlocked={pinUnlocked}
                  onUnlockRequest={() => setPinModalOpen(true)}
                />
              }
            />
          ))}
          <Route
            path="*"
            element={
              <div className="rounded-2xl bg-white border border-[#101820]/12 p-8 text-center space-y-4">
                <h1 className="text-lg font-bold text-[#101820]">Surface not found</h1>
                <Link
                  to="/"
                  className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-[#C8F546] text-[#101820] rounded-lg border border-[#101820]/15"
                >
                  <span>Return to Workspace Launcher</span>
                </Link>
              </div>
            }
          />
        </Routes>
      </main>

      {/* Staff PIN Modal */}
      {pinModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Branch Staff PIN login"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#101820]/65"
          onClick={() => setPinModalOpen(false)}
        >
          <form
            onSubmit={handlePinSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-white text-[#101820] border border-[#101820]/15 p-6 space-y-5 shadow-2xl"
          >
            <div className="space-y-1">
              <p className="text-xs font-mono-tabular text-[#64748B]">{tenant.slug}.zillbill.com</p>
              <h2 className="text-lg font-bold">Enter Branch Staff PIN</h2>
              <p className="text-xs text-[#475569]">
                Unlocks a 12-hour tenant-scoped staff session cookie on this terminal.
              </p>
            </div>

            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              autoFocus
              value={pinValue}
              onChange={(e) => {
                setPinError(null);
                setPinValue(e.target.value.replace(/\D/g, '').slice(0, 6));
              }}
              placeholder="••••"
              aria-label="Staff PIN"
              className="w-full min-h-[48px] px-4 py-2.5 text-center text-xl font-mono-tabular tracking-[0.4em] bg-[#F7F8F3] border border-[#101820]/18 rounded-lg"
            />

            {!host.isProductionDomain && host.previewEnabled && (
              <p className="text-[11px] text-[#64748B] text-center">
                Preview Mode sample Staff PIN: <span className="font-mono-tabular font-semibold">1234</span>
              </p>
            )}

            {pinError && (
              <p role="alert" className="text-xs text-red-600 text-center">
                {pinError}
              </p>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPinModalOpen(false)}
                className="flex-1 min-h-[44px] px-4 py-2 text-sm font-medium text-[#101820] bg-white hover:bg-[#F7F8F3] border border-[#101820]/15 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={pinSubmitting}
                className="flex-1 min-h-[44px] px-4 py-2 text-sm font-semibold text-[#101820] bg-[#C8F546] hover:bg-[#D4FA63] rounded-lg border border-[#101820]/15 disabled:opacity-60 cursor-pointer"
              >
                {pinSubmitting ? 'Verifying…' : 'Verify PIN'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
