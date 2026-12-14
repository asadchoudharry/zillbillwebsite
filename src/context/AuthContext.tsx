import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  fetchSessionMe,
  logoutSession,
  redirectToKeycloak,
  type AuthSession,
} from '@/lib/auth';
import { setPreviewPersona, useHostContext } from '@/lib/host';

interface AuthContextValue {
  session: AuthSession;
  loading: boolean;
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

  const refreshSession = useCallback(async () => {
    setLoading(true);
    const next = await fetchSessionMe();
    setSession(next);
    setLoading(false);
    return next;
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession, host.previewEnabled, host.previewPersona, host.kind]);

  const login = useCallback(
    async (returnTo?: string) => {
      if (!host.isProductionDomain && host.previewEnabled) {
        setPreviewPersona(returnTo?.startsWith('/admin') ? 'master_admin' : 'onboarded_customer');
        return;
      }
      await redirectToKeycloak('login', returnTo);
    },
    [host.isProductionDomain, host.previewEnabled]
  );

  const signup = useCallback(
    async (returnTo?: string) => {
      if (!host.isProductionDomain && host.previewEnabled) {
        setPreviewPersona('new_customer');
        return;
      }
      await redirectToKeycloak('signup', returnTo);
    },
    [host.isProductionDomain, host.previewEnabled]
  );

  const logout = useCallback(async () => {
    await logoutSession();
    if (!host.isProductionDomain && host.previewEnabled) {
      setPreviewPersona('logged_out');
    }
    setSession({ authenticated: false });
  }, [host.isProductionDomain, host.previewEnabled]);

  return (
    <AuthContext.Provider value={{ session, loading, refreshSession, login, signup, logout }}>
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
