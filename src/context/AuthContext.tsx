import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  fetchSessionMe,
  logoutSession,
  hostedLoginURL,
  type AuthSession,
} from '@/lib/auth';
import { getMarketingOrigin, setPreviewPersona, useHostContext } from '@/lib/host';

interface AuthContextValue {
  session: AuthSession;
  loading: boolean;
  error: string | null;
  refreshSession: () => Promise<AuthSession>;
  login: (returnTo?: string) => Promise<void>;
  signup: (returnTo?: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const host = useHostContext();
  const [session, setSession] = useState<AuthSession>({ authenticated: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const generation = useRef(0);

  const refreshSession = useCallback(async () => {
    const request = ++generation.current;
    setLoading(true);
    setError(null);
    try {
      const next = await fetchSessionMe();
      if (request === generation.current) setSession(next);
      return next;
    } catch (err) {
      if (request === generation.current) setError(err instanceof Error ? err.message : 'Unable to check your session.');
      throw err;
    } finally {
      if (request === generation.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession().catch(() => {});
  }, [refreshSession, host.previewEnabled, host.previewPersona, host.kind]);

  const login = useCallback(
    async (returnTo?: string) => {
      if (!host.isProductionDomain && host.previewEnabled) {
        setPreviewPersona(returnTo?.startsWith('/admin') ? 'master_admin' : 'onboarded_customer');
        return;
      }
      window.location.assign(hostedLoginURL(returnTo));
    },
    [host.isProductionDomain, host.previewEnabled]
  );

  const signup = useCallback(
    async (_returnTo?: string) => {
      if (!host.isProductionDomain && host.previewEnabled) {
        setPreviewPersona('new_customer');
        return;
      }
      window.location.assign(getMarketingOrigin() + '/get-started');
    },
    [host.isProductionDomain, host.previewEnabled]
  );

  const logout = useCallback(async () => {
    await logoutSession();
    if (!host.isProductionDomain && host.previewEnabled) {
      setPreviewPersona('logged_out');
    }
    ++generation.current;
    setError(null);
    setLoading(false);
    setSession({ authenticated: false });
  }, [host.isProductionDomain, host.previewEnabled]);

  return (
    <AuthContext.Provider value={{ session, loading, error, refreshSession, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
