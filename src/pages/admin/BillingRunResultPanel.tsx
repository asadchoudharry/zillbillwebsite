import { billingRunPresentation, type BillingRunOutcome } from '@/lib/billing-run';
import { formatDateTimeShort } from '@/lib/money';

export function BillingRunResultPanel({ outcome, receivedAt }: { outcome: BillingRunOutcome; receivedAt: string }) {
  const presentation = billingRunPresentation(outcome);
  const counts = 'counts' in outcome ? outcome.counts : null;
  const tone = presentation.tone === 'warning'
    ? 'border-amber-300 bg-amber-50'
    : presentation.tone === 'success' ? 'border-[#101820]/15 bg-white' : 'border-[#101820]/12 bg-[#F7F8F3]';
  return (
    <section role="status" aria-live="polite" aria-labelledby="billing-run-result-title" className={'rounded-xl border p-5 sm:p-6 space-y-4 ' + tone}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-3xl">
          <h2 id="billing-run-result-title" className="text-base font-bold text-[#101820]">{presentation.title}</h2>
          <p className="mt-1 text-sm leading-relaxed text-[#475569]">{presentation.detail}</p>
        </div>
        <span className="text-xs text-[#475569]">Result received {formatDateTimeShort(receivedAt)}</span>
      </div>
      {counts && (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-4 border-t border-[#101820]/15 pt-4 sm:grid-cols-3 xl:grid-cols-5">
          {([
            ['Subscriptions expired', counts.expired],
            ['Renewal invoices created', counts.renewal_invoices],
            ['Reminders queued', counts.reminders_queued],
            ['Tenants suspended', counts.tenants_suspended],
            ['Unconfirmed work units', counts.failed],
          ] as const).map(([label, value]) => (
            <div key={label} className="min-w-0 space-y-1">
              <dt className="text-xs font-medium text-[#475569]">{label}</dt>
              <dd className={'text-2xl font-bold tabular-nums break-all ' + (label === 'Unconfirmed work units' && value > 0 ? 'text-amber-900' : 'text-[#101820]')}>{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {outcome.kind === 'unknown' && <p className="text-xs font-semibold text-[#475569]">Committed counts are unavailable. No automatic retry was made.</p>}
    </section>
  );
}
