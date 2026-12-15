export interface BillingRunCounts {
  expired: number;
  renewal_invoices: number;
  reminders_queued: number;
  tenants_suspended: number;
  failed: number;
}

export type BillingRunOutcome =
  | { kind: 'complete'; counts: BillingRunCounts }
  | { kind: 'incomplete'; counts: BillingRunCounts }
  | { kind: 'unknown'; httpStatus?: number }
  | { kind: 'rejected'; httpStatus: 401 | 403 }
  | { kind: 'not_started'; reason: 'preview' };

function validCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

// Only the exact existing engine contract can establish committed counts.
// Never replace absent, invalid or unconfirmed values with zero.
export function classifyBillingRunResponse(status: number, body: unknown): BillingRunOutcome {
  if (status === 401 || status === 403) return { kind: 'rejected', httpStatus: status };
  const unknown: BillingRunOutcome = { kind: 'unknown', httpStatus: status };
  if (status !== 200 && status !== 503) return unknown;
  if (!body || typeof body !== 'object' || Array.isArray(body)) return unknown;
  const { expired, renewal_invoices, reminders_queued, tenants_suspended, failed } = body as Record<string, unknown>;
  if (!validCount(expired) || !validCount(renewal_invoices) ||
      !validCount(reminders_queued) || !validCount(tenants_suspended)) return unknown;

  if (status === 200 && (failed === undefined || failed === 0)) {
    return { kind: 'complete', counts: { expired, renewal_invoices, reminders_queued, tenants_suspended, failed: 0 } };
  }
  if (status === 503 && validCount(failed) && failed > 0) {
    return { kind: 'incomplete', counts: { expired, renewal_invoices, reminders_queued, tenants_suspended, failed } };
  }
  return unknown;
}

// This mutation is never automatically retried. A lost response is not
// evidence of rollback; the server may already have committed account work.
export async function executeBillingRun(fetcher: typeof fetch = fetch): Promise<BillingRunOutcome> {
  let response: Response;
  try {
    response = await fetcher('/api/v1/admin/billing/run', {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      redirect: 'error',
      headers: { Accept: 'application/json' },
    });
  } catch {
    return { kind: 'unknown' };
  }
  if (response.status === 401 || response.status === 403) {
    return classifyBillingRunResponse(response.status, null);
  }
  try {
    const body: unknown = await response.json();
    return classifyBillingRunResponse(response.status, body);
  } catch {
    return { kind: 'unknown', httpStatus: response.status };
  }
}

export function shouldRefreshBillingStats(outcome: BillingRunOutcome): boolean {
  return outcome.kind === 'complete' || outcome.kind === 'incomplete' || outcome.kind === 'unknown';
}

export function billingRunPresentation(outcome: BillingRunOutcome): {
  title: string; detail: string; tone: 'success' | 'warning' | 'neutral';
} {
  switch (outcome.kind) {
    case 'complete':
      return { title: 'Billing cycle completed', detail: 'The engine confirmed these committed changes. Queued reminders are not confirmed email deliveries.', tone: 'success' };
    case 'incomplete': {
      const c = outcome.counts;
      const hasChanges = c.expired > 0 || c.renewal_invoices > 0 || c.reminders_queued > 0 || c.tenants_suspended > 0;
      return {
        title: hasChanges ? 'Billing cycle partially completed' : 'Billing cycle incomplete',
        detail: 'The counts below include only acknowledged commits. Unconfirmed work may have committed; it is not proof of rollback. Review current billing records before running again.',
        tone: 'warning',
      };
    }
    case 'unknown':
      return { title: 'Billing outcome unknown', detail: 'No trustworthy run result was returned. Changes may already have committed. Review current billing records before running again.', tone: 'warning' };
    case 'rejected':
      return { title: 'Billing request rejected', detail: outcome.httpStatus === 401 ? 'Sign in as master admin before running billing.' : 'This account is not authorized to run billing.', tone: 'warning' };
    case 'not_started':
      return { title: 'Billing cycle not started', detail: 'Live billing execution is not available in preview mode.', tone: 'neutral' };
  }
}
