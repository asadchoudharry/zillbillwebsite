import { useEffect, useState, type FormEvent } from 'react';
import {
  getCustomerInvoices, getCustomerPlanChanges, getPackages, requestCustomerPlanChange,
  withdrawCustomerPlanChange, type CustomerInvoicesResponse, type DashboardSubscription,
  type InvoiceStatus, type PackagePlan, type PlanChangeRequest, type PlanId,
} from '@/lib/api';
import { formatDateShort, formatMonthlyPaisa, formatPaisa } from '@/lib/money';
import { invoiceStatementPath } from '@/lib/invoice-statement';

const PAGE_SIZE = 25;
const button = 'min-h-11 rounded-lg border border-[#101820]/15 px-4 text-sm font-semibold disabled:opacity-50';
const primary = button + ' bg-[#C8F546] text-[#101820]';
const surface = 'rounded-xl border border-[#101820]/12 bg-white p-5 sm:p-6 space-y-4';

function InvoiceStatementLink({ id }: { id: string }) {
  const url = invoiceStatementPath(id);
  if (!url) return <span className="text-xs text-[#64748B]">Statement unavailable</span>;
  return <a
    href={url}
    target="_blank"
    rel="noopener noreferrer"
    aria-label={'Open printable statement for invoice ' + id + ' in a new tab'}
    className="inline-flex min-h-11 items-center text-xs font-semibold underline underline-offset-2 text-[#101820] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#101820]"
  >View statement (new tab)</a>;
}

export function CustomerBillingPanel({ subscription }: { subscription: DashboardSubscription }) {
  const [filter, setFilter] = useState<InvoiceStatus | ''>('');
  const [offset, setOffset] = useState(0);
  const [invoicePage, setInvoicePage] = useState<CustomerInvoicesResponse | null>(null);
  const [invoiceError, setInvoiceError] = useState('');
  const [invoiceLoading, setInvoiceLoading] = useState(true);
  const [invoiceVersion, setInvoiceVersion] = useState(0);
  const [plans, setPlans] = useState<PackagePlan[]>([]);
  const [requests, setRequests] = useState<PlanChangeRequest[]>([]);
  const [planLoading, setPlanLoading] = useState(true);
  const [planError, setPlanError] = useState('');
  const [actionError, setActionError] = useState('');
  const [message, setMessage] = useState('');
  const [planVersion, setPlanVersion] = useState(0);
  const [selected, setSelected] = useState<PlanId | ''>('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    setInvoiceLoading(true); setInvoiceError(''); setInvoicePage(null);
    void getCustomerInvoices(filter, offset, PAGE_SIZE).then(data => {
      if (active) setInvoicePage(data);
    }).catch((err: unknown) => {
      if (active) setInvoiceError(err instanceof Error ? err.message : 'Unable to load invoices.');
    }).finally(() => { if (active) setInvoiceLoading(false); });
    return () => { active = false; };
  }, [filter, offset, invoiceVersion]);

  useEffect(() => {
    let active = true;
    setPlanLoading(true); setPlanError('');
    void Promise.all([getPackages(), getCustomerPlanChanges()]).then(([catalog, data]) => {
      if (active) { setPlans(catalog.plans); setRequests(data.requests); }
    }).catch((err: unknown) => {
      if (active) setPlanError(err instanceof Error ? err.message : 'Unable to load plan requests.');
    }).finally(() => { if (active) setPlanLoading(false); });
    return () => { active = false; };
  }, [planVersion]);

  const current = plans.find(plan => plan.id === subscription.plan_id);
  const upgrades = current ? plans.filter(plan => plan.monthly_paisa > current.monthly_paisa) : [];
  const pending = requests.find(request => request.status === 'pending');

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selected || busy || pending || !upgrades.some(p => p.id === selected)) return;
    setBusy(true); setMessage(''); setActionError('');
    try {
      const result = await requestCustomerPlanChange(selected);
      setRequests(prev => [result.request, ...prev.filter(p => p.id !== result.request.id)]);
      setSelected('');
      setMessage('Request recorded for review. Your subscription and amount due have not changed.');
      setPlanVersion(v => v + 1);
    } catch (err) { setActionError(err instanceof Error ? err.message : 'Unable to submit request.'); }
    finally { setBusy(false); }
  }

  async function withdraw(id: string) {
    setBusy(true); setMessage(''); setActionError('');
    try {
      const result = await withdrawCustomerPlanChange(id);
      setRequests(prev => prev.map(p => p.id === id ? result.request : p));
      setMessage('Plan request withdrawn.');
      setPlanVersion(v => v + 1);
    } catch (err) { setActionError(err instanceof Error ? err.message : 'Unable to withdraw request.'); }
    finally { setBusy(false); }
  }

  return <section aria-label="Subscription and billing" className="space-y-4">
    <div className="flex flex-wrap items-end justify-between gap-2">
      <div><h2 className="text-xl font-bold">Subscription & billing</h2><p className="text-sm text-[#64748B]">Manage your Zill Bill subscription, not restaurant sales or tenders.</p></div>
    </div>
    <section className={surface} aria-label="Plan management">
      <div className="flex flex-wrap justify-between gap-3 items-center">
        <div><h3 className="font-bold">Manage plan</h3><p className="text-sm text-[#64748B]">Current plan: {current?.name ?? subscription.plan_id} · {formatMonthlyPaisa(subscription.monthly_paisa)}</p></div>
        <button className={button} disabled={busy || planLoading} onClick={() => setPlanVersion(v => v + 1)}>Refresh plans</button>
      </div>
      {planLoading ? <p role="status" className="text-sm">Loading plans and requests…</p> : planError ? <p role="alert" className="text-sm text-red-700">{planError}</p> : <>
        {pending ? <div className="rounded-lg bg-[#F7F8F3] p-4 space-y-3">
          <p className="font-semibold text-sm">Pending: {pending.from_plan} → {pending.to_plan}</p>
          <p className="text-sm text-[#475569]">Published target price: {formatMonthlyPaisa(pending.quoted_monthly_paisa)}. This request does not activate a new plan or charge you.</p>
          <button className={button} disabled={busy} onClick={() => void withdraw(pending.id)}>Withdraw request</button>
        </div> : upgrades.length ? <form onSubmit={submit} className="space-y-3">
          <label className="block text-sm font-semibold">Request a higher plan
            <select className="block mt-1 w-full min-h-11 border border-[#101820]/20 rounded-lg px-3 bg-white" value={selected} onChange={e => setSelected(e.target.value as PlanId | '')} required>
              <option value="">Select a plan</option>
              {upgrades.map(p => <option key={p.id} value={p.id}>{p.name} · {formatMonthlyPaisa(p.monthly_paisa)} · {p.branches} branch{p.branches === 1 ? '' : 'es'}</option>)}
            </select>
          </label>
          {selected && <p className="text-xs text-[#64748B]">The team must confirm billing terms and restaurant provisioning before activation. No payment is initiated here.</p>}
          <button className={primary} disabled={busy || !selected}>{busy ? 'Submitting…' : 'Request upgrade'}</button>
        </form> : <p className="text-sm text-[#64748B]">No higher published plan is available.</p>}
        {requests.some(p => p.status !== 'pending') && <div className="space-y-2">
          <h4 className="text-sm font-semibold">Recent request history</h4>
          {requests.filter(p => p.status !== 'pending').slice(0, 5).map(p => <div key={p.id} className="text-sm border-t pt-2">
            <span className="font-semibold capitalize">{p.to_plan} · {p.status}</span> <span className="text-[#64748B]">{formatDateShort(p.created_at)}</span>
            {p.resolution && <p className="text-[#475569] break-words">{p.resolution}</p>}
          </div>)}
        </div>}
      </>}
      {actionError && <p role="alert" className="text-sm text-red-700">{actionError}</p>}
      {message && <p role="status" className="text-sm text-[#101820]">{message}</p>}
    </section>
    <section className={surface} aria-label="Invoices and confirmed payment history">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h3 className="font-bold">Invoices & payments</h3><p className="text-sm text-[#64748B]">Payment history shows confirmed paid invoices, not bank transaction details. Open a statement to print or save a PDF copy.</p></div>
        <button className={button} onClick={() => setInvoiceVersion(v => v + 1)} disabled={invoiceLoading}>Refresh invoices</button>
      </div>
      <label className="block text-sm font-semibold">Invoice status
        <select className="block mt-1 min-h-11 rounded-lg border border-[#101820]/20 px-3 bg-white" value={filter} onChange={e => { setOffset(0); setFilter(e.target.value as InvoiceStatus | ''); }}>
          <option value="">All invoices</option><option value="paid">Confirmed payments</option><option value="unpaid">Unpaid</option><option value="void">Void</option>
        </select>
      </label>
      {invoiceLoading ? <p role="status" className="text-sm">Loading invoices…</p> : invoiceError ? <p role="alert" className="text-sm text-red-700">{invoiceError}</p> : !invoicePage?.invoices.length ? <p className="text-sm text-[#64748B]">No matching invoices on this page.</p> :
        <div className="overflow-x-auto">
          <table className="w-full min-w-[630px] text-left text-sm border-collapse">
            <thead className="text-[#64748B]"><tr><th scope="col" className="py-2 pr-3">Reference / type</th><th scope="col" className="py-2 px-3">Billing period</th><th scope="col" className="py-2 px-3 text-right">Amount</th><th scope="col" className="py-2 px-3">Status</th><th scope="col" className="py-2 pl-3">Paid date</th></tr></thead>
            <tbody className="divide-y divide-[#101820]/10">
              {invoicePage.invoices.map(inv => <tr key={inv.id}>
                <td className="py-3 pr-3"><p className="font-semibold break-all">{inv.id}</p><p className="text-xs capitalize text-[#64748B]">{inv.kind}</p><InvoiceStatementLink id={inv.id} /></td>
                <td className="py-3 px-3 whitespace-nowrap">{formatDateShort(inv.period_start)} – {formatDateShort(inv.period_end)}</td>
                <td className="py-3 px-3 text-right font-semibold whitespace-nowrap">{formatPaisa(inv.amount_paisa)}</td>
                <td className="py-3 px-3 capitalize">{inv.status}</td><td className="py-3 pl-3 whitespace-nowrap">{formatDateShort(inv.paid_at)}</td>
              </tr>)}
            </tbody>
          </table>
        </div>}
      <div className="flex flex-wrap items-center gap-3">
        <button className={button} disabled={offset === 0 || invoiceLoading} onClick={() => setOffset(v => Math.max(0,v-PAGE_SIZE))}>Previous</button>
        <span className="text-sm text-[#64748B]">Page {Math.floor(offset / PAGE_SIZE) + 1}</span>
        <button className={button} disabled={!invoicePage?.has_more || invoiceLoading} onClick={() => setOffset(v => v+PAGE_SIZE)}>Next</button>
      </div>
    </section>
  </section>;
}
