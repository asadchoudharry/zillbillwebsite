import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, Play, RefreshCw } from 'lucide-react';
import { AdminLayout } from './AdminLayout';
import { useFeedback } from '@/components/ui/FeedbackProvider';
import {
  getAdminStats,
  runAdminBillingCycle,
  type AdminStatsResponse,
} from '@/lib/api';
import { formatPaisa } from '@/lib/money';
import { billingRunPresentation, shouldRefreshBillingStats, type BillingRunOutcome } from '@/lib/billing-run';
import { BillingRunResultPanel } from './BillingRunResultPanel';

export function AdminOverviewPage() {
  const { toast, confirm } = useFeedback();
  const [stats, setStats] = useState<AdminStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [runningBilling, setRunningBilling] = useState(false);
  const [lastRun, setLastRun] = useState<{ outcome: BillingRunOutcome; receivedAt: string } | null>(null);
  const runLock = useRef(false);
  const statsRequest = useRef(0);

  const loadStats = useCallback(async () => {
    const request = ++statsRequest.current;
    setLoading(true);
    setError(null);
    try {
      const data = await getAdminStats();
      if (request === statsRequest.current) setStats(data);
    } catch (err) {
      if (request === statsRequest.current) {
        setError(err instanceof Error ? err.message : 'Unable to load admin KPIs.');
      }
    } finally {
      if (request === statsRequest.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  const handleRunBillingCycle = async () => {
    // Protect both the confirmation dialog and the in-flight mutation.
    if (runLock.current) return;
    runLock.current = true;
    try {
      const ok = await confirm({
        title: 'Run billing cycle now?',
        description:
          'This evaluates due subscriptions, suspends expired tenants, creates renewal invoices without duplicates, and queues billing reminders. Individual account changes may commit even if the overall run is incomplete.',
        confirmLabel: 'Run Billing Cycle',
        variant: 'primary',
      });
      if (!ok) return;

      setRunningBilling(true);
      setLastRun(null);
      let outcome: BillingRunOutcome;
      try {
        outcome = await runAdminBillingCycle();
      } catch {
        outcome = { kind: 'unknown' };
      }
      setLastRun({ outcome, receivedAt: new Date().toISOString() });
      const presentation = billingRunPresentation(outcome);
      if (outcome.kind === 'complete') {
        toast.success(presentation.title);
      } else if (outcome.kind === 'not_started') {
        toast.info(presentation.title);
      } else {
        toast.error(presentation.title);
      }
      // A partial commit or a lost response can both change current KPIs.
      // Keep the result visible independently of the refresh outcome.
      if (shouldRefreshBillingStats(outcome)) await loadStats();
    } finally {
      setRunningBilling(false);
      runLock.current = false;
    }
  };

  return (
    <AdminLayout
      title="Overview"
      subtitle="Platform-wide tenant subscriptions, billing balances, and inbound demo leads."
      action={
        <button
          type="button"
          onClick={() => void handleRunBillingCycle()}
          disabled={runningBilling}
          className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#101820] bg-[#C8F546] hover:bg-[#D4FA63] rounded-lg border border-[#101820]/15 disabled:opacity-60 cursor-pointer whitespace-nowrap"
        >
          <Play className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{runningBilling ? 'Running Cycle…' : 'Run Billing Cycle'}</span>
        </button>
      }
    >
      {lastRun && <BillingRunResultPanel outcome={lastRun.outcome} receivedAt={lastRun.receivedAt} />}
      {runningBilling && !lastRun && <p role="status" className="text-sm text-[#475569]">Billing cycle in progress. Do not submit another run while waiting for the result.</p>}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Loading overview metrics">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-28 rounded-xl bg-white border border-[#101820]/10 animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-xl bg-white border border-red-200 p-8 text-center space-y-4">
          <AlertCircle className="w-6 h-6 text-red-600 mx-auto" aria-hidden="true" />
          <p className="text-sm text-[#475569]">{lastRun && shouldRefreshBillingStats(lastRun.outcome) ? 'Current statistics could not be refreshed. The billing result above is still available.' : error}</p>
          <button
            type="button"
            onClick={() => void loadStats()}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold bg-[#C8F546] text-[#101820] rounded-lg border border-[#101820]/15 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      ) : stats ? (
        <div className="space-y-6">
          {/* Primary KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl bg-white border border-[#101820]/10 p-5 space-y-1.5">
              <div className="text-xs font-medium text-[#64748B]">Total Tenants</div>
              <div className="font-mono-tabular text-3xl font-bold text-[#101820]">{stats.tenants_total}</div>
              <div className="text-xs text-[#475569] font-mono-tabular">
                {stats.trial} trial · {stats.active} active · {stats.expired} expired · {stats.suspended} suspended
              </div>
            </div>

            <div className="rounded-xl bg-white border border-[#101820]/10 p-5 space-y-1.5">
              <div className="text-xs font-medium text-[#64748B]">Expected Monthly Recurring</div>
              <div className="font-mono-tabular text-3xl font-bold text-[#101820]">
                {formatPaisa(stats.expected_monthly_paisa)}
              </div>
              <div className="text-xs text-[#475569]">Active and trial subscriptions (per tenant)</div>
            </div>

            <div className="rounded-xl bg-white border border-[#101820]/10 p-5 space-y-1.5">
              <div className="text-xs font-medium text-[#64748B]">Unpaid Invoices</div>
              <div className="font-mono-tabular text-3xl font-bold text-amber-700">
                {formatPaisa(stats.unpaid_paisa)}
              </div>
              <div className="text-xs font-mono-tabular text-[#475569]">
                {stats.unpaid_invoices} invoice{stats.unpaid_invoices === 1 ? '' : 's'} awaiting verification
              </div>
            </div>

            <div className="rounded-xl bg-white border border-[#101820]/10 p-5 space-y-1.5">
              <div className="text-xs font-medium text-[#64748B]">Collected Revenue</div>
              <div className="font-mono-tabular text-3xl font-bold text-[#059669]">
                {formatPaisa(stats.paid_paisa)}
              </div>
              <div className="text-xs font-mono-tabular text-[#475569]">
                {stats.demo_requests_pending} pending / {stats.demo_requests_total} total demo requests
              </div>
            </div>
          </div>

          {/* Quick Operations Jump Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link
              to="/admin/tenants"
              className="rounded-xl bg-white border border-[#101820]/10 hover:border-[#101820]/30 p-5 flex items-center justify-between gap-4 transition-colors"
            >
              <div>
                <div className="text-sm font-bold text-[#101820]">Manage Tenants</div>
                <p className="text-xs text-[#64748B] mt-1">
                  Inspect workspaces, extend trials, suspend, or activate branches.
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-[#64748B] shrink-0" aria-hidden="true" />
            </Link>

            <Link
              to="/admin/invoices"
              className="rounded-xl bg-white border border-[#101820]/10 hover:border-[#101820]/30 p-5 flex items-center justify-between gap-4 transition-colors"
            >
              <div>
                <div className="text-sm font-bold text-[#101820]">Reconcile Invoices</div>
                <p className="text-xs text-[#64748B] mt-1">
                  Verify bank transfers and mark unpaid invoices paid idempotently.
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-[#64748B] shrink-0" aria-hidden="true" />
            </Link>

            <Link
              to="/admin/demo-requests"
              className="rounded-xl bg-white border border-[#101820]/10 hover:border-[#101820]/30 p-5 flex items-center justify-between gap-4 transition-colors"
            >
              <div>
                <div className="text-sm font-bold text-[#101820]">Demo Requests Pipeline</div>
                <p className="text-xs text-[#64748B] mt-1">
                  {stats.demo_requests_pending} new lead{stats.demo_requests_pending === 1 ? '' : 's'} ready to move from New to Contacted.
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-[#64748B] shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </div>
      ) : null}
    </AdminLayout>
  );
}
