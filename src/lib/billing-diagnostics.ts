export const billingDiagnosticIssueCodes = [
  'multiple_subscriptions',
  'missing_tenant',
  'tenant_not_suspended',
  'missing_renewal_invoice',
  'duplicate_renewal_invoice',
  'missing_renewal_reminder',
  'incorrect_reminder_link',
  'paid_renewal_on_expired_subscription',
] as const;

export type BillingDiagnosticIssue = typeof billingDiagnosticIssueCodes[number];

const descriptions: Record<BillingDiagnosticIssue, { label: string; review: string }> = {
  multiple_subscriptions: { label: 'Multiple subscriptions', review: 'Review which subscription controls access before assessing this period.' },
  missing_tenant: { label: 'Tenant record missing', review: 'Compare the subscription with existing tenant provisioning records.' },
  tenant_not_suspended: { label: 'Expired subscription / tenant not suspended', review: 'Review tenant status and subscription history; do not change access from this report.' },
  missing_renewal_invoice: { label: 'Renewal invoice missing', review: 'Check invoices for this exact expired period before creating any charge.' },
  duplicate_renewal_invoice: { label: 'Multiple renewal invoices', review: 'Compare existing invoice records and settlement history before any correction.' },
  missing_renewal_reminder: { label: 'Expected reminder missing', review: 'Review reminder history for this unpaid renewal; do not resend blindly.' },
  incorrect_reminder_link: { label: 'Reminder link inconsistent', review: 'Compare the reminder with the actual renewal invoice for this account and period.' },
  paid_renewal_on_expired_subscription: { label: 'Paid renewal / subscription expired', review: 'Review payment history and entitlement changes before making any adjustment.' },
};

export function billingDiagnosticDescription(code: string): { label: string; review: string } {
  return Object.prototype.hasOwnProperty.call(descriptions, code)
    ? descriptions[code as BillingDiagnosticIssue]
    : { label: 'Unrecognized finding', review: 'Refresh the report or ask support to review this record.' };
}
