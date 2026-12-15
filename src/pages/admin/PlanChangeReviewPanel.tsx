import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '@/context/AuthContext';
import { getAdminPlanChanges, declineAdminPlanChange, type PlanChangeRequest, type AdminInvoiceView } from '@/lib/api';
import { useHostContext } from '@/lib/host';
import { formatDateShort, formatMonthlyPaisa } from '@/lib/money';

export function PlanChangeReviewPanel({ invoices }: { invoices: AdminInvoiceView[] }) {
  const { session } = useAuth();
  const host = useHostContext();
  const enabled = session.master_admin === true && (host.isProductionDomain || !host.previewEnabled);
  const [rows, setRows] = useState<PlanChangeRequest[]>([]);
  const [offset, setOffset] = useState(0);
  const [version, setVersion] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    setLoading(true);setError('');
    void getAdminPlanChanges(offset).then(data => { if(active) setRows(data.requests); }).catch((err: unknown) => { if(active) setError(err instanceof Error ? err.message : 'Unable to load plan requests.'); }).finally(() => { if(active) setLoading(false); });
    return () => { active = false; };
  }, [enabled, offset, version]);
  if (!enabled) return null;
  async function decline(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if(!selected || !reason.trim() || busy) return;
    setBusy(true);setError('');setMessage('');
    try {
      await declineAdminPlanChange(selected, reason.trim());
      setRows(old => old.filter(p => p.id !== selected));setSelected(null);setReason('');
      setMessage('Request declined. The customer can see the reason. Subscription is unchanged.');
      setOffset(0);setVersion(v => v+1);
    } catch(err) {setError(err instanceof Error ? err.message : 'Unable to decline request.');}
    finally {setBusy(false);}
  }
  return <section aria-label="Plan change review" className="rounded-xl bg-white border border-[#101820]/10 p-5 space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><div>
      <h2 className="text-lg font-bold">Pending plan upgrades</h2><p className="text-sm text-[#64748B]">Review-only queue. Approval, billing adjustments and POS entitlement changes are not enabled until the policy is ratified.</p>
    </div><button className="min-h-11 border rounded-lg px-4 font-semibold text-sm" disabled={loading || busy} onClick={() => setVersion(v => v+1)}>Refresh requests</button></div>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    {message && <p role="status" className="text-sm">{message}</p>}
    {loading ? <p role="status" className="text-sm">Loading requests…</p> : !rows.length ? <p className="text-sm text-[#64748B]">No pending requests on this page.</p> : rows.map(row => {
      const customer = invoices.find(inv => inv.account_id === row.account_id);
      return <div key={row.id} className="border-t pt-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0"><p className="font-semibold">{customer?.restaurant_name ?? 'Account ' + row.account_id}</p>
            <p className="text-sm text-[#64748B] break-words">{customer?.owner_email ?? row.account_id} · {row.from_plan} → {row.to_plan} · {formatMonthlyPaisa(row.quoted_monthly_paisa)} · {formatDateShort(row.created_at)}</p></div>
          <button className="min-h-11 px-4 border rounded-lg text-sm font-semibold" disabled={busy} onClick={() => {setSelected(row.id);setReason('');}}>Decline request</button>
        </div>
        {selected === row.id && <form onSubmit={decline} className="space-y-3">
          <label className="block text-sm font-semibold">Reason visible to customer<textarea className="block mt-1 w-full border rounded-lg p-3" rows={3} value={reason} onChange={e=>setReason(e.target.value)} required maxLength={500}/></label>
          <div className="flex gap-3 flex-wrap"><button disabled={busy || !reason.trim()} className="min-h-11 px-4 bg-[#C8F546] hover:bg-[#D4FA63] text-[#101820] rounded-lg font-bold text-sm border border-[#C8F546] focus-visible:outline-2 focus-visible:outline-[#059669] focus-visible:outline-offset-2">Confirm decline</button><button type="button" disabled={busy} onClick={()=>setSelected(null)} className="min-h-11 px-4 border rounded-lg text-sm">Cancel</button></div>
        </form>}
      </div>;
    })}
    <div className="flex gap-3 items-center"><button disabled={offset===0 || loading || busy} className="min-h-11 px-3 border rounded-lg text-sm disabled:opacity-50" onClick={()=>{setSelected(null);setOffset(v=>Math.max(0,v-25));}}>Previous</button><span className="text-sm">Page {offset/25+1}</span><button disabled={rows.length<25 || loading || busy} className="min-h-11 px-3 border rounded-lg text-sm disabled:opacity-50" onClick={()=>{setSelected(null);setOffset(v=>v+25);}}>Next</button></div>
  </section>;
}
