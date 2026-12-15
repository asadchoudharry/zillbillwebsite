export const reminderStatuses = ['queued', 'sending', 'sent', 'failed', 'uncertain', 'suppressed'] as const;

const statusLabels: Record<string, string> = {
  queued: 'Queued / retry due',
  sending: 'Sending',
  sent: 'Relay accepted',
  failed: 'Retry limit reached',
  uncertain: 'Review required',
  suppressed: 'Obsolete — not sent',
};
const outcomeLabels: Record<string, string> = {
  dispatching: 'Sending to relay',
  relay_accepted: 'Relay accepted the message',
  relay_rejected: 'Delivery failed; retry scheduled',
  retry_limit: 'Five attempts exhausted; review relay configuration',
  acceptance_unknown: 'Relay acknowledgement unavailable; do not resend blindly',
  interrupted: 'Worker interrupted; verify delivery before any manual action',
  recipient_missing: 'Recipient unavailable',
  subscription_missing: 'Subscription no longer exists',
  period_changed: 'Billing period changed',
  period_not_due: 'Billing period no longer due',
  invoice_not_due: 'Invoice no longer eligible for a reminder',
  subscription_not_expired: 'Subscription no longer expired',
  unknown_kind: 'Unknown reminder kind',
};
const kindLabels: Record<string, string> = {
  trial_ending: 'Trial ending',
  period_ending: 'Subscription ending',
  renewal_invoice: 'Renewal invoice',
};

function ownLabel(labels: Record<string, string>, key: string, fallback: string): string {
  return Object.prototype.hasOwnProperty.call(labels, key) ? labels[key] : fallback;
}
export function reminderStatusLabel(status: string): string {
  return ownLabel(statusLabels, status, 'Unknown status');
}
export function reminderOutcomeLabel(outcome?: string): string {
  return outcome ? ownLabel(outcomeLabels, outcome, 'Outcome not recognized') : 'No outcome recorded';
}
export function reminderKindLabel(kind: string): string {
  return ownLabel(kindLabels, kind, 'Billing reminder');
}
