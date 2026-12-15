import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { BRAND_ASSETS } from '@/data/assets';
import { getAppHostOrigin, setPreviewHost, setPreviewPersona, useHostContext } from '@/lib/host';
import { getAuthMode, hostedAuthRequest, redirectToKeycloak, type AuthMode, type AuthSession } from '@/lib/auth';
import { appReturnPath, readRecoveryToken, strongPassword } from '@/lib/auth-routing';
import { TurnstileField } from './TurnstileField';

type Mode = 'login' | 'signup' | 'forgot' | 'reset' | 'verify';
const headings: Record<Mode, [string, string]> = {
  login: ['Welcome back.', 'Log in to manage your restaurant workspace.'],
  signup: ['Your restaurant, connected.', 'Create your account and start your 3-day trial.'],
  forgot: ['Reset your password.', 'Enter the email associated with your account.'],
  reset: ['Choose a new password.', 'Your old sessions will be signed out when you save.'],
  verify: ['Verify your email.', 'Confirm that this email belongs to you.'],
};
const inputClass = 'w-full min-h-12 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-base text-slate-900 focus-visible:outline-2 focus-visible:outline-[#059669] focus-visible:outline-offset-2 focus-visible:ring-2 focus-visible:ring-[#059669]/20';
const primaryClass = 'min-h-12 w-full rounded-lg bg-[#C8F546] border border-[#C8F546] px-4 font-bold text-[#101820] shadow-sm hover:bg-[#D4FA63] disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-[#059669] focus-visible:outline-offset-2 focus-visible:ring-2 focus-visible:ring-[#059669]/20';
export default function HostedAuthPage({ mode }: { mode: Mode }) {
  const host = useHostContext();
  const navigate = useNavigate();
  const { session, loading: sessionLoading, refreshSession } = useAuth();
  const [authMode, setAuthMode] = useState<AuthMode | null>(null);
  const [configError, setConfigError] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [challenge, setChallenge] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [recoveryToken] = useState(() => readRecoveryToken(window.location.hash, window.location.search));
  const [returnTo] = useState(() => appReturnPath(new URLSearchParams(window.location.search).get('returnTo')));
  const isEntry = mode === 'login' || mode === 'signup';
  const needsConfig = isEntry || mode === 'forgot';
  const hasPassword = isEntry || mode === 'reset';
  const needsChallenge = needsConfig && Boolean(authMode?.turnstile_site_key);
  const ownDisabled = authMode?.mode === 'keycloak' && needsConfig;
  const keycloakEnabled = authMode?.mode === 'both' || authMode?.mode === 'keycloak';
  const preview = !host.isProductionDomain && host.previewEnabled;
  useEffect(() => {
    if (!needsConfig) return;
    let active = true;
    void getAuthMode().then((value) => {
      if (!['own','both','keycloak'].includes(value.mode)) throw new Error('Sign-in configuration unavailable.');
      if (active) setAuthMode(value);
    }).catch(() => { if (active) setConfigError('Sign-in service is unavailable. Reload to retry.'); });
    return () => { active = false; };
  }, [needsConfig]);
  useEffect(() => {
    if (mode === 'reset' || mode === 'verify') window.history.replaceState({}, '', window.location.pathname);
  }, [mode]);

  function openWorkspace(isSignup = false) {
    const path = isSignup ? '/onboarding' : returnTo || '/';
    if (preview) { setPreviewHost('app'); navigate(path === '/' ? '/dashboard' : path, { replace: true }); }
    else window.location.assign(getAppHostOrigin() + path);
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || (needsConfig && (!authMode || ownDisabled)) || (needsChallenge && !challenge)) return;
    setError('');
    if ((mode === 'signup' || mode === 'reset') && !strongPassword(password)) { setError('Use 10 to 256 characters with uppercase, lowercase and a number.'); return; }
    if (mode === 'reset' && password !== confirmation) { setError('Passwords do not match.'); return; }
    if ((mode === 'reset' || mode === 'verify') && !recoveryToken) { setError('This link is missing or invalid. Request a new link.'); return; }
    setBusy(true);
    try {
      if (isEntry) {
        if (preview) {
          setPreviewPersona(mode === 'signup' ? 'new_customer' : 'onboarded_customer');
          openWorkspace(mode === 'signup'); return;
        }
        const body = mode === 'login'
          ? { email, password, remember, turnstile_token: challenge }
          : { name, email, phone, password, turnstile_token: challenge };
        const result = await hostedAuthRequest<AuthSession>(mode === 'login' ? 'login' : 'register', body);
        if (!result.authenticated) throw new Error('Unable to establish your session.');
        const current = await refreshSession();
        if (!current.authenticated) throw new Error('Your session could not be saved. Please retry.');
        openWorkspace(mode === 'signup'); return;
      }
      if (mode === 'forgot') {
        await hostedAuthRequest('reset/request', { email, turnstile_token: challenge });
        setSuccess('If an account exists and email service is available, a reset link may arrive. If not, contact support.');
      } else if (mode === 'reset') {
        await hostedAuthRequest('reset/confirm', { token: recoveryToken, password });
        setPassword(''); setConfirmation('');
        setSuccess('Your password has been changed. Log in with your new password.');
        void refreshSession().catch(() => {});
      } else {
        await hostedAuthRequest('verify/confirm', { token: recoveryToken });
        setSuccess('Your email is verified. You can return to your workspace.');
        void refreshSession().catch(() => {});
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete your request.');
    } finally { setBusy(false); setAttempt((value) => value + 1); }
  }

  return <section className="zb-auth-page bg-[#F8FAFC] py-8 sm:py-12 lg:py-16">
    <div className="zb-container max-w-5xl grid lg:grid-cols-[.95fr_1.05fr] border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-[0_18px_55px_rgba(15,23,42,0.08)]">
      <aside className="zb-auth-aside bg-slate-50 text-slate-900 px-6 py-8 sm:p-10 lg:p-12 flex flex-col justify-between gap-9">
        <img src={BRAND_ASSETS.logoPrimary} alt="Zill Bill" className="h-8 w-fit max-w-full" />
        <div className="space-y-5">
          <div className="w-12 h-1 rounded-full bg-[#059669]" />
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-[1.12] tracking-tight text-slate-900">Every order.<br />One system.</h2>
          <p className="text-slate-600 leading-relaxed text-sm sm:text-base">Manage your restaurant plan, branches and connected operational surfaces from your Zill Bill workspace.</p>
        </div>
        <p className="text-xs text-slate-500">Secure access to your restaurant workspace.</p>
      </aside>
      <div className="zb-auth-form min-w-0 px-5 py-8 sm:p-10 lg:p-12">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{headings[mode][0]}</h1>
        <p className="text-sm text-[#64748B] mt-2 mb-7">{headings[mode][1]}</p>
        {configError && <p role="alert" className="text-sm text-red-700 mb-4">{configError}</p>}
        {error && <p role="alert" className="text-sm text-red-700 bg-red-50 rounded-lg p-3 mb-4">{error}</p>}
        {success ? <div className="space-y-4">
          <p role="status" className="text-sm leading-relaxed bg-[#F7F8F3] rounded-lg p-4">{success}</p>
          <Link to="/login" className="underline font-semibold text-sm">Back to log in</Link>
          {mode === 'verify' && <button className={primaryClass} onClick={() => openWorkspace()}>Open workspace</button>}
        </div> : isEntry && !sessionLoading && session.authenticated && !preview ? (
          <div className="space-y-4">
            <p className="text-sm break-all">Signed in as {session.email}</p>
            <button className={primaryClass} onClick={() => openWorkspace()}>Open workspace</button>
          </div>
        ) : <div className="space-y-5">
          {needsConfig && !authMode && !configError && <p role="status" className="text-sm text-[#64748B]">Loading sign-in configuration…</p>}
          {!ownDisabled && <form onSubmit={submit} className="space-y-4">
            {mode === 'signup' && <label className="block text-sm font-semibold space-y-1.5">Full name<input className={inputClass} autoComplete="name" value={name} onChange={e => setName(e.target.value)} required maxLength={160} /></label>}
            {(isEntry || mode === 'forgot') && <label className="block text-sm font-semibold space-y-1.5">Email address<input className={inputClass} type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required maxLength={254} /></label>}
            {mode === 'signup' && <label className="block text-sm font-semibold space-y-1.5">Phone number<input className={inputClass} type="tel" autoComplete="tel" value={phone} onChange={e => setPhone(e.target.value)} required maxLength={50} /></label>}
            {hasPassword && <div className="space-y-1.5">
              <label htmlFor="auth-password" className="text-sm font-semibold">{mode === 'reset' ? 'New password' : 'Password'}</label>
              <div className="relative"><input id="auth-password" className={inputClass + ' pr-20'} type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={e => setPassword(e.target.value)} maxLength={256} required />
                <button type="button" aria-pressed={showPassword} className="absolute right-2 top-1 min-h-10 px-2 text-xs font-semibold" onClick={() => setShowPassword(v => !v)}>{showPassword ? 'Hide' : 'Show'}</button>
              </div>
              {mode !== 'login' && <p className="text-xs text-[#64748B]">10 or more characters, including uppercase, lowercase and a number.</p>}
            </div>}
            {mode === 'reset' && <label className="block text-sm font-semibold space-y-1.5">Confirm new password<input className={inputClass} type="password" autoComplete="new-password" value={confirmation} onChange={e => setConfirmation(e.target.value)} required maxLength={256} /></label>}
            {mode === 'login' && <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
              <label className="flex items-center gap-2 min-h-10"><input type="checkbox" className="size-4 accent-[#101820]" checked={remember} onChange={e => setRemember(e.target.checked)} /> Remember me</label>
              <Link className="underline font-semibold" to="/forgot-password">Forgot password?</Link>
            </div>}
            {(mode === 'reset' || mode === 'verify') && !recoveryToken && <p role="alert" className="text-sm text-red-700">This link is missing or invalid. Request a new link.</p>}
            {needsChallenge && authMode?.turnstile_site_key && <TurnstileField siteKey={authMode.turnstile_site_key} onToken={setChallenge} attempt={attempt} />}
            <button type="submit" className={primaryClass} disabled={busy || (needsConfig && !authMode) || (needsChallenge && !challenge) || ((mode === 'reset' || mode === 'verify') && !recoveryToken)}>
              {busy ? 'Please wait…' : mode === 'login' ? 'Log in' : mode === 'signup' ? 'Create account' : mode === 'forgot' ? 'Request reset link' : mode === 'reset' ? 'Save new password' : 'Verify email'}
            </button>
          </form>}
          {isEntry && keycloakEnabled && <div className="pt-4 border-t border-[#101820]/10">
            <button type="button" disabled={busy} className="min-h-12 w-full px-4 rounded-lg border border-[#101820]/20 font-semibold" onClick={() => { setBusy(true); void redirectToKeycloak(mode === 'signup' && ownDisabled ? 'signup' : 'login', returnTo).catch(() => { setBusy(false); setError('Unable to start single sign-on.'); }); }}>Continue with single sign-on</button>
          </div>}
          {/* Future Google provider entry belongs here. No social controls until enabled. */}
          {mode === 'login' && <p className="text-sm">New to Zill Bill? <Link className="font-semibold underline" to="/get-started">Start your free trial</Link></p>}
          {mode === 'signup' && <p className="text-sm">Already have an account? <Link className="font-semibold underline" to="/login">Log in</Link></p>}
          {mode === 'forgot' && ownDisabled && <p className="text-sm">Hosted password recovery is unavailable. Use your identity provider to manage your password.</p>}
          {!isEntry && <p className="text-sm"><Link className="font-semibold underline" to="/login">Back to log in</Link> · <Link className="underline" to="/support">Contact support</Link></p>}
          {mode === 'reset' && <Link className="text-sm underline" to="/forgot-password">Request a new link</Link>}
        </div>}
      </div>
    </div>
  </section>;
}
