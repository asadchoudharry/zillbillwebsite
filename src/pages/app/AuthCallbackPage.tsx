import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Loader2 } from 'lucide-react';
import { BRAND_ASSETS } from '@/data/assets';
import { useAuth } from '@/context/AuthContext';
import { ApiError, getDashboard } from '@/lib/api';
import { consumeReturnTo, exchangeAuthCallback } from '@/lib/auth';
import { getMarketingOrigin, setPreviewHost, useHostContext } from '@/lib/host';

/**
 * Root entry point on app.zillbill.com (/):
 * 1. If Keycloak returns ?code=&state=, validates state, cleans URL via history.replaceState,
 *    exchanges code server-side at POST /api/v1/auth/callback, then navigates to validated
 *    zillbill.returnTo OR routes via GET /api/v1/dashboard (onboarded -> /dashboard, else /onboarding).
 * 2. Otherwise checks current session and redirects to /dashboard or /onboarding,
 *    or presents a clean Keycloak PKCE sign-in / free-trial gate (no password form, no social buttons).
 */
export function AuthCallbackPage() {
  const navigate = useNavigate();
  const host = useHostContext();
  const { login, signup, refreshSession } = useAuth();
  const [status, setStatus] = useState<'working' | 'gate' | 'error'>('working');
  const [statusLabel, setStatusLabel] = useState('Checking your Zill Bill session…');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const run = async () => {
      const params = new URLSearchParams(window.location.search);
      const code = params.get('code');
      const state = params.get('state');
      const kcError = params.get('error');
      const kcErrorDesc = params.get('error_description');

      if (kcError) {
        window.history.replaceState({}, '', '/');
        if (!active) return;
        setStatus('error');
        setErrorMessage(kcErrorDesc || 'Sign-in was cancelled or rejected by Rektrs ID.');
        return;
      }

      if (code && state) {
        // Strip auth code & state immediately from browser history
        window.history.replaceState({}, '', '/');
        if (!active) return;
        setStatusLabel('Completing secure Rektrs ID sign-in…');
        try {
          await exchangeAuthCallback(code, state);
          await refreshSession();

          const returnTo = consumeReturnTo();
          if (returnTo) {
            if (returnTo.startsWith('/')) {
              navigate(returnTo, { replace: true });
            } else {
              window.location.assign(returnTo);
            }
            return;
          }
        } catch (err) {
          if (!active) return;
          setStatus('error');
          setErrorMessage(err instanceof Error ? err.message : 'Unable to complete sign-in.');
          return;
        }
      }

      // Check dashboard state to route returning vs first-time owners cleanly
      try {
        const dash = await getDashboard();
        if (!active) return;
        if (dash.onboarded) {
          navigate('/dashboard', { replace: true });
        } else {
          navigate('/onboarding', { replace: true });
        }
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiError && err.status === 401) {
          setStatus('gate');
          return;
        }
        setStatus('error');
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Unable to reach Zill Bill right now. Please try again shortly.'
        );
      }
    };

    void run();
    return () => {
      active = false;
    };
  }, [navigate, refreshSession, host.previewEnabled, host.previewPersona]);

  const handleBackToWebsite = () => {
    if (!host.isProductionDomain && host.previewEnabled) {
      setPreviewHost('marketing');
      navigate('/');
      return;
    }
    window.location.assign(getMarketingOrigin());
  };

  return (
    <div className="min-h-screen bg-[#F7F8F3] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-white border border-[#101820]/12 p-8 space-y-6 shadow-[0_12px_32px_rgba(16,24,32,0.06)]">
        <div className="flex items-center justify-between">
          <img src={BRAND_ASSETS.logoPrimary} alt="Zill Bill" className="h-7 w-auto" />
          <button
            type="button"
            onClick={handleBackToWebsite}
            className="text-xs font-medium text-[#64748B] hover:text-[#101820] cursor-pointer"
          >
            zillbill.com
          </button>
        </div>

        {status === 'working' && (
          <div className="py-6 text-center space-y-4">
            <div className="w-11 h-11 rounded-xl bg-[#101820] text-[#C8F546] flex items-center justify-center mx-auto">
              <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
            </div>
            <p className="text-sm font-medium text-[#101820]">{statusLabel}</p>
          </div>
        )}

        {status === 'gate' && (
          <div className="space-y-5">
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#64748B]">Zill Bill Customer Portal</p>
              <h1 className="text-2xl font-bold text-[#101820]">Sign in to your workspace</h1>
              <p className="text-sm text-[#475569] leading-relaxed">
                Authenticate securely through Rektrs ID to manage your restaurant plan, subdomain, and surface links—or start a 3-day free trial.
              </p>
            </div>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => void login('/dashboard')}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-[#101820] bg-[#C8F546] hover:bg-[#D4FA63] rounded-lg border border-[#101820]/15 transition-colors cursor-pointer"
              >
                <span>Log in with Rektrs ID</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => void signup('/onboarding')}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-[#101820] bg-white hover:bg-[#F7F8F3] rounded-lg border border-[#101820]/15 transition-colors cursor-pointer"
              >
                <span>Start 3-Day Free Trial</span>
              </button>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="space-y-5">
            <div className="flex items-start gap-3 p-4 rounded-xl bg-red-50 border border-red-200 text-red-900">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
              <div className="space-y-1">
                <div className="text-sm font-semibold">Sign-in could not be completed</div>
                <p className="text-xs leading-relaxed text-red-800">{errorMessage}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => void login('/dashboard')}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#101820] bg-[#C8F546] hover:bg-[#D4FA63] rounded-lg border border-[#101820]/15 cursor-pointer"
              >
                <span>Try Log in Again</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
