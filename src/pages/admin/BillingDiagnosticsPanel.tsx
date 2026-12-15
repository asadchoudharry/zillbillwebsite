import { useEffect, useState } from 'react';
import { getAdminBillingDiagnostics, type AdminBillingDiagnosticResponse } from '@/lib/api';
import { billingDiagnosticDescription, billingDiagnosticIssueCodes, type BillingDiagnosticIssue } from '@/lib/billing-diagnostics';
import { formatDateTimeShort } from '@/lib/money';

const pageSize = 25;
const control = 'min-h-11 px-3.5 rounded-lg border border-[#101820]/15 bg-white text-sm font-semibold text-[#101820] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#101820]';

export function BillingDiagnosticsPanel() {
  const [issue, setIssue] = useState<BillingDiagnosticIssue | ''>('');
  const [offset, setOffset] = useState(0);
  const [run, setRun] = useState(0);
  const [data, setData] = useState<AdminBillingDiagnosticResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (run === 0) return;
    let active = true;
    setLoading(true);
    setError('');
    setData(null);
    void Promise.resolve().then(() => getAdminBillingDiagnostics(issue, offset, pageSize)).then(result => {
      if (active) setData(result);
    }).catch((err: unknown) => {
      if (active) setError(err instanceof Error ? err.message : 'Unable to check billing consistency.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [issue, offset, run]);

  const refresh = () => {
    setOffset(0);
    setRun(n => n + 1);
  };

  return (
    <section aria-labelledby="billing-diagnostics-title" className="rounded-xl border border-[#101820]/12 bg-white overflow-hidden">
      <div className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h2 id="billing-diagnostics-title" className="text-lg font-bold text-[#101820]">Billing consistency review</h2>
            <p className="mt-1 text-sm text-[#475569]">Check recorded expired subscription periods for missing or inconsistent tenant, renewal invoice and reminder records.</p>
          </div>
          <button type="button" className={control.replace('bg-white', 'bg-[#C8F546]')} disabled={loading} onClick={refresh}>
            {run === 0 ? 'Run check' : 'Refresh check'}
          </button>
        </div>
        <div className="border-l-2 border-[#101820] pl-3 text-xs leading-relaxed text-[#475569]">
          Findings are review candidates, not confirmed financial errors. This read-only check never changes an invoice, grants or removes access, or sends an email. Active subscriptions and older billing periods are outside its scope.
        </div>
        <label className="block max-w-sm text-sm font-semibold text-[#101820]">Finding type
          <select value={issue} onChange={e => { setOffset(0); setIssue(e.target.value as BillingDiagnosticIssue | ''); }} className="mt-1 block min-h-11 w-full rounded-lg border border-[#101820]/20 bg-white px-3 text-sm">
            <option value="">All findings</option>
            {billingDiagnosticIssueCodes.map(code => <option key={code} value={code}>{billingDiagnosticDescription(code).label}</option>)}
          </select>
        </label>
        {run === 0 && <p className="text-sm text-[#475569]">Run the check to load current review findings.</p>}
        {loading && <p role="status" className="text-sm text-[#475569]">Checking stored billing records…</p>}
        {error && <div role="alert" className="space-y-2 text-sm text-red-800"><p>{error}</p><button type="button" className={control} onClick={refresh}>Retry check</button></div>}
        {!loading && !error && data && <div role="status" className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
          <span className="font-semibold text-[#101820]">{data.findings.length} finding record{data.findings.length === 1 ? '' : 's'} on this page</span>
          <span className="text-xs text-[#475569]">Checked {formatDateTimeShort(data.checked_at)}</span>
        </div>}
        {!loading && !error && data?.findings.length === 0 && <p className="text-sm text-[#475569]">No matching findings on this page. This does not certify the entire billing ledger.</p>}
      </div>
      {!loading && !error && data && data.findings.length > 0 && <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Billing consistency findings">
        <table className="w-full min-w-[840px] border-collapse text-left text-sm">
          <thead className="border-y border-[#101820]/10 bg-[#F7F8F3] text-xs text-[#475569]">
            <tr><th scope="col" className="px-4 py-3">Restaurant / expired period</th><th scope="col" className="px-4 py-3">Review findings</th><th scope="col" className="px-4 py-3">Recorded evidence</th></tr>
          </thead>
          <tbody className="divide-y divide-[#101820]/10">
            {data.findings.map(row => <tr key={row.subscription_id}>
              <td className="px-4 py-4 align-top">
                <div className="font-semibold text-[#101820] max-w-xs break-words">{row.restaurant_name || 'Unknown restaurant'}</div>
                <div className="mt-1 text-xs text-[#475569] break-all">{row.slug}</div>
                <div className="mt-2 text-xs text-[#475569]">Period ended: {formatDateTimeShort(row.period_end)}</div>
                <div className="mt-1 text-xs text-[#475569] max-w-xs break-all">Subscription: {row.subscription_id}</div>
              </td>
              <td className="px-4 py-4 align-top">
                <ul className="space-y-3 max-w-md">
                  {row.issues.map(code => {
                    const finding = billingDiagnosticDescription(code);
                    return <li key={code}>
                      <div className="font-semibold text-amber-900">{finding.label}</div>
                      <p className="mt-1 text-xs leading-relaxed text-[#475569]">{finding.review}</p>
                    </li>;
                  })}
                </ul>
              </td>
              <td className="px-4 py-4 align-top text-xs text-[#475569]">
                <dl className="space-y-2">
                  <div className="flex justify-between gap-4"><dt>Subscriptions</dt><dd className="font-semibold tabular-nums text-[#101820]">{row.subscription_count}</dd></div>
                  <div className="flex justify-between gap-4"><dt>Tenants / not suspended</dt><dd className="font-semibold tabular-nums text-[#101820]">{row.tenant_count} / {row.unsuspended_tenant_count}</dd></div>
                  <div className="flex justify-between gap-4"><dt>Renewals for period</dt><dd className="font-semibold tabular-nums text-[#101820]">{row.renewal_invoice_count}</dd></div>
                  <div className="flex justify-between gap-4"><dt>Expected-key reminders</dt><dd className="font-semibold tabular-nums text-[#101820]">{row.expected_key_reminder_count}</dd></div>
                  {row.renewal_invoice_id && <div className="max-w-xs"><dt>Renewal invoice ({row.renewal_invoice_status || 'status unavailable'})</dt><dd className="mt-1 font-semibold text-[#101820] break-all">{row.renewal_invoice_id}</dd></div>}
                </dl>
              </td>
            </tr>)}
          </tbody>
        </table>
      </div>}
      {run > 0 && <div className="flex flex-wrap items-center gap-3 border-t border-[#101820]/10 p-4 sm:px-6">
        <button type="button" className={control} disabled={offset === 0 || loading} onClick={() => setOffset(v => Math.max(0, v - pageSize))}>Previous</button>
        <span className="text-sm text-[#475569]">Page {Math.floor(offset / pageSize) + 1}</span>
        <button type="button" className={control} disabled={!data?.has_more || loading} onClick={() => setOffset(v => v + pageSize)}>Next</button>
      </div>}
    </section>
  );
}
