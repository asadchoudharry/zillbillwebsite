import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { AlertCircle, RefreshCw, Search } from 'lucide-react';
import { AdminLayout } from './AdminLayout';
import { useFeedback } from '@/components/ui/FeedbackProvider';
import {
  ApiError,
  getAdminDemoRequests,
  updateAdminDemoRequestStatus,
  type AdminDemoRequest,
  type DemoRequestStatus,
} from '@/lib/api';
import { formatDateTimeShort } from '@/lib/money';
import { demoPagePath, demoStatusFailureMessage } from '@/lib/admin-demo-page';

type LeadFilter = 'all' | DemoRequestStatus;
const pageSize = 25;

export function AdminDemoRequestsPage() {
  const { toast } = useFeedback();
  const [leads, setLeads] = useState<AdminDemoRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [filter, setFilter] = useState<LeadFilter>('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  const requestId = useRef(0);
  const mutationLock = useRef(false);

  const loadLeads = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    setHasMore(false);
    try {
      const res = await getAdminDemoRequests(pageSize, offset, filter === 'all' ? '' : filter, query);
      if (id !== requestId.current) return undefined;
      setLeads(res.demo_requests);
      setHasMore(res.has_more);
      return res;
    } catch (err) {
      if (id === requestId.current) {
        setLeads([]);
        setError(err instanceof Error ? err.message : 'Unable to load demo requests.');
      }
      return undefined;
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [offset, filter, query]);

  useEffect(() => {
    void loadLeads();
    return () => { requestId.current++; };
  }, [loadLeads]);

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (mutationLock.current) return;
    try {
      demoPagePath(pageSize, 0, filter === 'all' ? '' : filter, search);
      setOffset(0);
      const next = search.trim();
      if (next === query && offset === 0) void loadLeads();
      else setQuery(next);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Invalid search.');
    }
  };

  const handleStatusChange = async (lead: AdminDemoRequest, nextStatus: DemoRequestStatus) => {
    if (mutationLock.current || lead.status === nextStatus) return;
    mutationLock.current = true;
    setBusyId(lead.id);
    try {
      const res = await updateAdminDemoRequestStatus(lead.id, nextStatus);
      if (res.confirmed !== true || res.demo_request?.id !== lead.id || res.demo_request.status !== nextStatus) {
        throw new Error('Unexpected status response.');
      }
      toast.success(`${lead.restaurant_name} moved to ${nextStatus}.`);
    } catch (err) {
      toast.error(demoStatusFailureMessage(err instanceof ApiError ? err.status : undefined));
    } finally {
      const refreshed = await loadLeads();
      if (refreshed && refreshed.count === 0 && offset > 0) {
        setOffset(Math.max(0, offset - pageSize));
      }
      mutationLock.current = false;
      setBusyId(null);
    }
  };

  return (
    <AdminLayout
      title="Demo Requests"
      subtitle="Track inbound website leads through New → Contacted → Closed."
      action={
        <button
          type="button"
          onClick={() => void loadLeads()}
          disabled={loading || busyId !== null}
          className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#101820] bg-white hover:bg-[#F7F8F3] border border-[#101820]/15 rounded-lg cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Refresh</span>
        </button>
      }
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <form onSubmit={submitSearch} className="flex flex-wrap items-center gap-2 flex-1 max-w-2xl">
          <div className="relative flex-1 min-w-[180px]">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            value={search}
            disabled={busyId !== null}
            maxLength={256}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search lead name, email, restaurant, or country…"
            aria-label="Search demo requests"
            className="w-full min-h-[44px] pl-10 pr-3.5 py-2 text-sm bg-white border border-[#101820]/15 rounded-lg"
          />
          </div>
          <button type="submit" disabled={busyId !== null} className="min-h-11 rounded-lg border border-[#101820]/15 bg-[#C8F546] px-3 text-sm font-semibold text-[#101820] disabled:opacity-50">Search</button>
        </form>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-white border border-[#101820]/12" aria-label="Lead status filter">
          {(['all', 'new', 'contacted', 'closed'] as LeadFilter[]).map((key) => (
            <button
              key={key}
              type="button"
              disabled={busyId !== null}
              aria-pressed={filter === key}
              onClick={() => { setOffset(0); setFilter(key); }}
              className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer ${
                filter === key ? 'bg-[#101820] text-[#C8F546]' : 'text-[#475569] hover:text-[#101820]'
              }`}
            >
              {key}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-28 rounded-xl bg-white border border-[#101820]/10 animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-xl bg-white border border-red-200 p-8 text-center space-y-3">
          <AlertCircle className="w-6 h-6 text-red-600 mx-auto" aria-hidden="true" />
          <p className="text-sm text-[#475569]">{error}</p>
          <button
            type="button"
            onClick={() => void loadLeads()}
            className="min-h-[44px] px-4 py-2 text-sm font-semibold bg-[#C8F546] text-[#101820] rounded-lg border border-[#101820]/15 cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : leads.length === 0 ? (
        <div className="rounded-xl bg-white border border-[#101820]/10 p-10 text-center space-y-2">
          <div className="text-sm font-semibold text-[#101820]">No demo requests in this view</div>
          <p className="text-xs text-[#64748B]">No matching leads on this page. Change filters or return to an earlier page.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {leads.map((lead) => (
            <article
              key={lead.id}
              className="rounded-xl bg-white border border-[#101820]/10 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#64748B]">
                  <span className="font-mono-tabular">{formatDateTimeShort(lead.created_at)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{lead.business_type}</span>
                  <span aria-hidden="true">·</span>
                  <span>{lead.locations} location(s)</span>
                  <span aria-hidden="true">·</span>
                  <span>{lead.country}</span>
                </div>
                <h2 className="text-base font-bold text-[#101820]">
                  {lead.restaurant_name}{' '}
                  <span className="font-normal text-sm text-[#475569]">— {lead.full_name}</span>
                </h2>
                <div className="text-xs text-[#475569] flex flex-wrap gap-x-4 gap-y-1">
                  <a href={`mailto:${lead.business_email}`} className="text-[#101820] hover:underline">
                    {lead.business_email}
                  </a>
                  {lead.phone && <span className="font-mono-tabular">{lead.phone}</span>}
                </div>
                {lead.message && <p className="text-xs text-[#475569] leading-relaxed pt-1">{lead.message}</p>}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {(['new', 'contacted', 'closed'] as DemoRequestStatus[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    disabled={busyId !== null || loading}
                    aria-pressed={lead.status === st}
                    onClick={() => void handleStatusChange(lead, st)}
                    className={`min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-lg capitalize border transition-colors cursor-pointer ${
                      lead.status === st
                        ? st === 'new'
                          ? 'bg-[#C8F546] text-[#101820] border-[#101820]/20'
                          : st === 'contacted'
                            ? 'bg-[#101820] text-white border-[#101820]'
                            : 'bg-[#059669] text-white border-[#059669]'
                        : 'bg-[#F7F8F3] text-[#475569] border-[#101820]/10 hover:text-[#101820]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[#101820]/10 bg-white px-4 py-3">
        <button type="button" disabled={offset === 0 || loading || busyId !== null} onClick={() => setOffset(v => Math.max(0, v - pageSize))} className="min-h-11 rounded-lg border border-[#101820]/15 px-3 text-sm font-semibold disabled:opacity-50">Previous</button>
        <p role="status" className="text-sm text-[#475569]">Page {Math.floor(offset / pageSize) + 1}{!loading && !error ? ` · ${leads.length} leads on this page` : ''}</p>
        <button type="button" disabled={!hasMore || loading || busyId !== null || offset + pageSize > 1000000} onClick={() => setOffset(v => v + pageSize)} className="min-h-11 rounded-lg border border-[#101820]/15 px-3 text-sm font-semibold disabled:opacity-50">Next</button>
        {query && <span className="text-xs text-[#475569] break-all">Search: {query}</span>}
      </div>
    </AdminLayout>
  );
}
