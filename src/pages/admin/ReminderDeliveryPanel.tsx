import { useEffect, useState } from 'react';
import { getAdminReminderDelivery, type AdminReminderDeliveryResponse, type ReminderDeliveryStatus } from '@/lib/api';
import { formatDateTimeShort } from '@/lib/money';
import { reminderStatuses, reminderStatusLabel, reminderOutcomeLabel, reminderKindLabel } from '@/lib/reminder-delivery';

const pageSize = 25;
const action = 'min-h-11 px-3.5 rounded-lg border border-[#101820]/15 bg-white text-sm font-semibold text-[#101820] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#101820]';
const stamp = (value?: string) => value ? formatDateTimeShort(value) : 'Not recorded';

export function ReminderDeliveryPanel() {
  const [status, setStatus] = useState<ReminderDeliveryStatus | ''>('');
  const [offset, setOffset] = useState(0);
  const [version, setVersion] = useState(0);
  const [data, setData] = useState<AdminReminderDeliveryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setData(null);
    void Promise.resolve().then(() => getAdminReminderDelivery(status, offset, pageSize)).then(result => {
      if (active) setData(result);
    }).catch((err: unknown) => {
      if (active) setError(err instanceof Error ? err.message : 'Unable to load reminder delivery status.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [status, offset, version]);

  return <section aria-labelledby="billing-reminders-title" className="rounded-xl border border-[#101820]/12 bg-white overflow-hidden">
    <div className="p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <h2 id="billing-reminders-title" className="text-lg font-bold text-[#101820]">Billing reminder delivery</h2>
          <p className="mt-1 text-sm text-[#475569]">Monitor subscription reminder attempts and failures. Relay acceptance is not proof that an email reached the inbox.</p>
        </div>
        <button type="button" className={action} disabled={loading} onClick={() => setVersion(v => v + 1)}>Refresh delivery</button>
      </div>
      {data && <div className="flex flex-wrap items-baseline gap-2 rounded-lg border border-[#101820]/10 bg-[#F7F8F3] px-4 py-3 text-sm">
        <span className="font-semibold text-[#101820]">{data.mailer_configured ? 'Relay configured' : 'Relay not configured'}</span>
        <span className="text-[#475569]">{data.mailer_configured ? 'Configuration is present; actual delivery depends on relay acceptance.' : 'Queued reminders stay pending until a sender is configured.'}</span>
      </div>}
      <p className="text-xs text-[#475569]">Definite failures retry with increasing delays, up to five attempts. Review-required items are not automatically resent. This screen never sends email or changes an invoice.</p>
      <label className="block max-w-xs text-sm font-semibold text-[#101820]">Delivery status
        <select value={status} onChange={e => { setOffset(0); setStatus(e.target.value as ReminderDeliveryStatus | ''); }} className="mt-1 block min-h-11 w-full rounded-lg border border-[#101820]/20 bg-white px-3 text-sm">
          <option value="">All statuses</option>
          {reminderStatuses.map(key => <option key={key} value={key}>{reminderStatusLabel(key)}</option>)}
        </select>
      </label>
      {loading && <p role="status" className="text-sm text-[#475569]">Loading delivery history…</p>}
      {error && <div role="alert" className="space-y-2 text-sm text-red-700"><p>{error}</p><button type="button" className={action} onClick={() => setVersion(v => v + 1)}>Retry loading</button></div>}
      {!loading && !error && data?.reminders.length === 0 && <p className="text-sm text-[#475569]">No matching billing reminders on this page.</p>}
    </div>
    {!loading && !error && data && data.reminders.length > 0 && <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Billing reminder delivery table">
      <table className="w-full min-w-[760px] border-collapse text-left text-sm">
        <thead className="border-y border-[#101820]/10 bg-[#F7F8F3] text-xs text-[#475569]">
          <tr><th scope="col" className="px-4 py-3">Restaurant / reminder</th><th scope="col" className="px-4 py-3">Delivery status</th><th scope="col" className="px-4 py-3">Attempts</th><th scope="col" className="px-4 py-3">Timing</th></tr>
        </thead>
        <tbody className="divide-y divide-[#101820]/10">
          {data.reminders.map(row => <tr key={row.id}>
            <td className="px-4 py-3 align-top"><div className="font-semibold text-[#101820] break-words max-w-xs">{row.restaurant_name || 'Unknown restaurant'}</div><div className="mt-1 text-xs text-[#475569]">{reminderKindLabel(row.kind)}</div><div className="mt-1 text-xs text-[#475569] break-all max-w-xs">Ref: {row.invoice_id || row.id}</div></td>
            <td className="px-4 py-3 align-top"><div className={row.status === 'failed' || row.status === 'uncertain' ? 'font-semibold text-red-800' : row.status === 'sent' ? 'font-semibold text-emerald-800' : 'font-semibold text-[#101820]'}>{reminderStatusLabel(row.status)}</div><p className="mt-1 text-xs text-[#475569] max-w-[260px]">{reminderOutcomeLabel(row.last_outcome)}</p></td>
            <td className="px-4 py-3 align-top tabular-nums font-semibold text-[#101820]">{row.attempt_count || (row.status === 'sent' && !row.last_attempt_at ? 'Not recorded' : 0)}</td>
            <td className="px-4 py-3 align-top text-xs text-[#475569] space-y-1"><div>Queued: {stamp(row.created_at)}</div>{row.last_attempt_at && <div>Last attempt: {stamp(row.last_attempt_at)}</div>}{row.next_attempt_at && <div>Retry eligible: {stamp(row.next_attempt_at)}</div>}{row.status === 'sent' && <div>Accepted: {stamp(row.sent_at)}</div>}</td>
          </tr>)}
        </tbody>
      </table>
    </div>}
    <div className="flex flex-wrap items-center gap-3 border-t border-[#101820]/10 p-4 sm:px-6">
      <button type="button" className={action} disabled={offset === 0 || loading} onClick={() => setOffset(v => Math.max(0, v - pageSize))}>Previous</button>
      <span className="text-sm text-[#475569]">Page {Math.floor(offset / pageSize) + 1}</span>
      <button type="button" className={action} disabled={!data?.has_more || loading} onClick={() => setOffset(v => v + pageSize)}>Next</button>
    </div>
  </section>;
}
