
import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '@/context/AuthContext';
import {
  changeCustomerPassword,
  getCustomerProfile,
  getCustomerSecurityEvents,
  getCustomerSessions,
  revokeCustomerSession,
  revokeOtherCustomerSessions,
  updateCustomerProfile,
  type CustomerProfile,
  type CustomerSecurityEvent,
  type ManagedCustomerSession,
} from '@/lib/api';
import { strongPassword } from '@/lib/auth-routing';
import { formatDateTimeShort } from '@/lib/money';

const fieldClass = 'block w-full min-h-11 rounded-lg border border-[#101820]/20 bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-[#101820] focus-visible:outline-offset-2';
const buttonClass = 'min-h-11 rounded-lg border border-[#101820]/15 px-4 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed';
const primaryClass = buttonClass + ' bg-[#C8F546] text-[#101820]';
const cardClass = 'rounded-xl border border-[#101820]/12 bg-white p-5 sm:p-6 space-y-4';

function eventLabel(action: string): string {
  return action.replaceAll('_', ' ');
}

export function AccountManagementPanel() {
  const { refreshSession } = useAuth();
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [sessions, setSessions] = useState<ManagedCustomerSession[]>([]);
  const [events, setEvents] = useState<CustomerSecurityEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [activityLoading, setActivityLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  async function refreshActivity() {
    setActivityLoading(true);
    try {
      const [sessionResult, eventResult] = await Promise.all([
        getCustomerSessions(),
        getCustomerSecurityEvents(25),
      ]);
      setSessions(sessionResult.sessions);
      setEvents(eventResult.events);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to refresh security activity.');
    } finally {
      setActivityLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([getCustomerProfile(), getCustomerSessions(), getCustomerSecurityEvents(25)])
      .then(([profileResult, sessionResult, eventResult]) => {
        if (!active) return;
        setProfile(profileResult.profile);
        setDisplayName(profileResult.profile.display_name);
        setPhone(profileResult.profile.phone);
        setSessions(sessionResult.sessions);
        setEvents(eventResult.events);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load account security.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  async function saveProfile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const result = await updateCustomerProfile({ display_name: displayName, phone });
      setProfile(result.profile);
      setDisplayName(result.profile.display_name);
      setPhone(result.profile.phone);
      setMessage('Profile updated. Your Zill Bill sessions now use the new display name.');
      await refreshSession().catch(() => {});
      await refreshActivity();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setBusy(false);
    }
  }

  async function signOutDevice(item: ManagedCustomerSession) {
    if (busy || item.current) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await revokeCustomerSession(item.id);
      setMessage('The selected device has been signed out.');
      await refreshActivity();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to revoke this session.');
    } finally {
      setBusy(false);
    }
  }

  async function signOutOthers() {
    if (busy) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const result = await revokeOtherCustomerSessions();
      setMessage(result.revoked === 0 ? 'There were no other active sessions.' : `${result.revoked} other device session(s) signed out.`);
      await refreshActivity();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign out other devices.');
    } finally {
      setBusy(false);
    }
  }

  async function changePassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setError('');
    setMessage('');
    if (!strongPassword(newPassword)) {
      setError('Use 10 to 256 characters with uppercase, lowercase and a number.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const result = await changeCustomerPassword({ current_password: currentPassword, new_password: newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setMessage(`Password changed. ${result.other_sessions_revoked} other session(s) were signed out.`);
      await refreshSession().catch(() => {});
      await refreshActivity();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to change password.');
    } finally {
      setBusy(false);
    }
  }

  const otherSessions = sessions.filter(item => !item.current);

  return (
    <section aria-label="Account profile and security" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#101820]">Account profile & security</h2>
          <p className="text-sm text-[#64748B]">Manage your Zill Bill identity and the devices signed in to your account.</p>
        </div>
        <button type="button" className={buttonClass} disabled={loading || activityLoading || busy} onClick={() => void refreshActivity()}>
          Refresh security activity
        </button>
      </div>

      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
      {message && <p role="status" className="rounded-lg border border-[#101820]/10 bg-white px-4 py-3 text-sm text-[#101820]">{message}</p>}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={cardClass} aria-label="Editable owner profile">
          <div>
            <h3 className="font-bold text-[#101820]">Owner profile</h3>
            <p className="mt-1 text-sm text-[#64748B]">Your sign-in email is fixed. Changing it requires a separate verified email-change process.</p>
          </div>
          {loading ? <p role="status" className="text-sm text-[#64748B]">Loading profile…</p> : profile ? (
            <form onSubmit={saveProfile} className="space-y-3">
              <label className="block text-sm font-semibold">Sign-in email
                <input className={fieldClass + ' mt-1 bg-[#F7F8F3] text-[#64748B]'} value={profile.email} readOnly aria-describedby="account-email-note" />
              </label>
              <p id="account-email-note" className="text-xs text-[#64748B]">Email changes are not available here.</p>
              <label className="block text-sm font-semibold">Display name
                <input className={fieldClass + ' mt-1'} autoComplete="name" value={displayName} onChange={e => setDisplayName(e.target.value)} required maxLength={160} />
              </label>
              <label className="block text-sm font-semibold">Contact phone
                <input className={fieldClass + ' mt-1'} type="tel" autoComplete="tel" value={phone} onChange={e => setPhone(e.target.value)} maxLength={25} placeholder="+1 555 123 4567" />
              </label>
              <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#64748B]">
                <span>Email: {profile.email_verified ? 'Verified' : 'Pending verification'}</span>
                <span>Login: {profile.provider === 'zillbill' ? 'Zill Bill password' : 'Rektrs ID'}</span>
              </div>
              <button className={primaryClass} disabled={busy || loading}>{busy ? 'Saving…' : 'Save profile'}</button>
            </form>
          ) : <p className="text-sm text-[#64748B]">Profile information is unavailable.</p>}
        </section>

        <section className={cardClass} aria-label="Password management">
          <div>
            <h3 className="font-bold text-[#101820]">Password</h3>
            <p className="mt-1 text-sm text-[#64748B]">Changing your Zill Bill password signs out every other device and keeps this browser signed in.</p>
          </div>
          {loading ? <p role="status" className="text-sm text-[#64748B]">Checking password status…</p> : profile?.has_password ? (
            <form onSubmit={changePassword} className="space-y-3">
              <label className="block text-sm font-semibold">Current password
                <input className={fieldClass + ' mt-1'} type="password" autoComplete="current-password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} required maxLength={256} />
              </label>
              <label className="block text-sm font-semibold">New password
                <input className={fieldClass + ' mt-1'} type="password" autoComplete="new-password" value={newPassword} onChange={e => setNewPassword(e.target.value)} required maxLength={256} />
              </label>
              <label className="block text-sm font-semibold">Confirm new password
                <input className={fieldClass + ' mt-1'} type="password" autoComplete="new-password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required maxLength={256} />
              </label>
              <p className="text-xs text-[#64748B]">10–256 characters, including uppercase, lowercase and a number.</p>
              <button className={primaryClass} disabled={busy}>{busy ? 'Updating…' : 'Change password'}</button>
            </form>
          ) : (
            <div className="rounded-lg bg-[#F7F8F3] p-4 space-y-2">
              <p className="text-sm font-semibold">No Zill Bill password is set yet.</p>
              <p className="text-sm text-[#64748B]">Use the account-security prompt above to create one. Your Rektrs ID password is managed separately.</p>
            </div>
          )}
          <p className="text-xs text-[#64748B]">Forgot your password? <a className="font-semibold underline" href="https://zillbill.com/forgot-password">Reset it securely</a>.</p>
        </section>
      </div>

      <section className={cardClass} aria-label="Active signed-in devices">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-[#101820]">Active sessions</h3>
            <p className="mt-1 text-sm text-[#64748B]">Review signed-in browsers and remove access from devices you no longer use.</p>
          </div>
          <button type="button" className={buttonClass} disabled={busy || activityLoading || otherSessions.length === 0} onClick={() => void signOutOthers()}>
            Sign out other devices
          </button>
        </div>
        {loading || activityLoading ? <p role="status" className="text-sm text-[#64748B]">Loading active sessions…</p> : sessions.length === 0 ? (
          <p className="text-sm text-[#64748B]">No active sessions were returned.</p>
        ) : (
          <div className="divide-y divide-[#101820]/10">
            {sessions.map(item => (
              <article key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-[#101820]">{item.device}</p>
                    {item.current && <span className="rounded-full bg-[#C8F546]/35 px-2 py-1 text-[11px] font-semibold text-[#101820]">This device</span>}
                  </div>
                  <p className="mt-1 text-xs text-[#64748B]">Last active {formatDateTimeShort(item.last_seen_at)} · Expires {formatDateTimeShort(item.expires_at)}</p>
                </div>
                {!item.current && <button type="button" className={buttonClass} disabled={busy} onClick={() => void signOutDevice(item)}>Sign out</button>}
              </article>
            ))}
          </div>
        )}
      </section>

      <section className={cardClass} aria-label="Recent account security events">
        <div>
          <h3 className="font-bold text-[#101820]">Recent security activity</h3>
          <p className="mt-1 text-sm text-[#64748B]">Sign-ins, password changes, profile updates and session revocations for this account.</p>
        </div>
        {loading || activityLoading ? <p role="status" className="text-sm text-[#64748B]">Loading activity…</p> : events.length === 0 ? (
          <p className="text-sm text-[#64748B]">No account security events are available yet.</p>
        ) : (
          <ol className="divide-y divide-[#101820]/10">
            {events.map((event, index) => (
              <li key={event.action + event.created_at + index} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                <span className="font-medium capitalize text-[#101820]">{eventLabel(event.action)}</span>
                <span className="text-xs text-[#64748B]">{event.outcome} · {formatDateTimeShort(event.created_at)}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
      <p className="text-xs text-[#64748B]">Restaurant staff accounts, PINs and role permissions remain managed in the original restaurant POS, not in this owner identity panel.</p>
    </section>
  );
}
