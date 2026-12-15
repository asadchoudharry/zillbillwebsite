import { useState, type FormEvent } from 'react';
import { useAuth } from '@/context/AuthContext';
import { hostedAuthRequest } from '@/lib/auth';
import { strongPassword } from '@/lib/auth-routing';
import { useHostContext } from '@/lib/host';
export function AccountSecurityNotice() {
  const { session, refreshSession } = useAuth();
  const host = useHostContext();
  const [busy, setBusy] = useState(false);
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  if (!session.authenticated || (!host.isProductionDomain && host.previewEnabled)) return null;
  const verify = session.email_verified === false;
  const setup = session.has_password === false;
  if (!verify && !setup && !session.identity_status_unavailable && !message) return null;
  async function resend() {
    setBusy(true); setError(''); setMessage('');
    try {
      const result = await hostedAuthRequest<{sent?: boolean; verified?: boolean}>('verify/resend', {});
      setMessage(result.verified ? 'Your email is already verified.' : result.sent ? 'Verification email accepted by our mail service.' : 'Email delivery could not be confirmed.');
      await refreshSession();
    } catch (err) { setError(err instanceof Error ? err.message : 'Email delivery unavailable.'); }
    finally { setBusy(false); }
  }
  async function setOwn(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(''); setMessage('');
    if (!strongPassword(password)) { setError('Use 10 to 256 characters with uppercase, lowercase and a number.'); return; }
    setBusy(true);
    try {
      await hostedAuthRequest('set-password', {password});
      setPassword(''); setMessage('Zill Bill password saved. You can now use hosted login.');
      await refreshSession();
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to set password.'); }
    finally { setBusy(false); }
  }
  return <section aria-label="Account security" className="zb-security-notice mb-5 rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3 shadow-sm">
    {verify && <div className="flex flex-wrap justify-between items-center gap-3">
      <div><h2 className="font-semibold">Verify your email address</h2><p className="text-sm text-[#64748B]">You can continue using your workspace while email verification is pending.</p></div>
      <button type="button" disabled={busy} onClick={() => void resend()} className="min-h-11 px-4 rounded-lg border font-semibold text-sm">Resend verification email</button>
    </div>}
    {setup && <form onSubmit={setOwn} className="space-y-2">
      <h2 className="font-semibold">Set your Zill Bill password</h2>
      <p className="text-sm text-[#64748B]">Keep your existing account and add a password for hosted login.</p>
      <label className="block text-sm font-medium">New password<input className="block w-full max-w-sm min-h-11 border rounded-lg px-3 mt-1" type="password" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} required maxLength={256} /></label>
      <button disabled={busy} className="min-h-11 px-4 rounded-lg bg-[#C8F546] font-semibold text-sm">Set password</button>
    </form>}
    {session.identity_status_unavailable && <p role="alert" className="text-sm">Account security status is temporarily unavailable.</p>}
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    {message && <p role="status" className="text-sm">{message}</p>}
  </section>;
}
