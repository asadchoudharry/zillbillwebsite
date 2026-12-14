import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { ApiError, getDashboard } from '@/lib/api';
import { consumeReturnTo, exchangeAuthCallback, hostedLoginURL, type AuthSession } from '@/lib/auth';
import { appReturnPath } from '@/lib/auth-routing';
import { HostedLoginRedirect } from '@/pages/auth/HostedLoginRedirect';
import { BRAND_ASSETS } from '@/data/assets';

// StrictMode runs effects twice; reuse a single callback exchange promise.
// The authorization code is consumed exactly once and removed from history.
export function AuthCallbackPage() {
  const navigate = useNavigate();
  const { refreshSession } = useAuth();
  const exchange = useRef<Promise<AuthSession> | null>(null);
  const callbackError = useRef(false);
  const [status, setStatus] = useState<'working' | 'login' | 'error'>('working');
  const [message, setMessage] = useState('Checking your Zill Bill session…');
  useEffect(() => {
    let active = true;
    const run = async () => {
      const params = new URLSearchParams(window.location.search);
      const code = params.get('code');
      const state = params.get('state');
      if (params.has('error') || (Boolean(code) !== Boolean(state))) {
        callbackError.current = true;
        window.history.replaceState({}, '', '/');
      }
      if (callbackError.current) { setMessage('Sign-in could not be completed. Please sign in again.'); setStatus('error'); return; }
      try {
        if (code && state && !exchange.current) {
          exchange.current = exchangeAuthCallback(code, state);
          window.history.replaceState({}, '', '/');
        }
        if (exchange.current) {
          setMessage('Completing secure Rektrs ID sign-in…');
          await exchange.current;
          if (!active) return;
          const session = await refreshSession();
          if (!active) return;
          if (!session.authenticated) throw new Error('Your sign-in session could not be saved. Please retry.');
          const next = appReturnPath(consumeReturnTo());
          if (next?.startsWith('/admin') && session.master_admin) { navigate(next, { replace: true }); return; }
        }
        const dashboard = await getDashboard();
        if (!active) return;
        navigate(dashboard.onboarded ? '/dashboard' : dashboard.user.master_admin ? '/admin' : '/onboarding', { replace: true });
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiError && err.status === 401 && !exchange.current) { setStatus('login'); return; }
        setMessage(err instanceof Error ? err.message : 'Unable to check your workspace. Please retry.');
        setStatus('error');
      }
    };
    void run();
    return () => { active = false; };
  }, [navigate, refreshSession]);

  if (status === 'login') return <HostedLoginRedirect />;
  return <main className="min-h-screen grid place-items-center bg-[#F7F8F3] p-4">
    <section className="max-w-md w-full bg-white border border-[#101820]/10 rounded-xl p-6 sm:p-8 space-y-5">
      <img src={BRAND_ASSETS.logoPrimary} alt="Zill Bill" className="h-8 w-auto" />
      <p role={status === 'error' ? 'alert' : 'status'} className="text-sm text-[#475569]">{message}</p>
      {status === 'error' && <div className="flex flex-wrap gap-3">
        <a href={hostedLoginURL()} className="min-h-11 inline-flex items-center px-4 rounded-lg bg-[#C8F546] font-semibold">Log in</a>
        {!exchange.current && <button onClick={() => window.location.reload()} className="min-h-11 px-4 border rounded-lg">Retry</button>}
      </div>}
    </section>
  </main>;
}
