import test from 'node:test';
import assert from 'node:assert/strict';
import { billingDiagnosticIssueCodes, billingDiagnosticDescription } from '../src/lib/billing-diagnostics.ts';

test('all eight finding types have distinct readable labels and review guidance', () => {
  assert.equal(billingDiagnosticIssueCodes.length, 8);
  assert.equal(new Set(billingDiagnosticIssueCodes).size, 8);
  const labels = billingDiagnosticIssueCodes.map(code => billingDiagnosticDescription(code));
  assert.equal(new Set(labels.map(item => item.label)).size, 8);
  for (const item of labels) {
    assert.notEqual(item.label, 'Unrecognized finding');
    assert.ok(item.review.length > 20);
  }
});

test('missing and paid-renewal findings do not instruct operators to charge or resend automatically', () => {
  assert.match(billingDiagnosticDescription('missing_renewal_invoice').review, /before creating any charge/);
  assert.match(billingDiagnosticDescription('missing_renewal_reminder').review, /do not resend blindly/);
  assert.match(billingDiagnosticDescription('paid_renewal_on_expired_subscription').review, /before making any adjustment/);
  assert.match(billingDiagnosticDescription('multiple_subscriptions').review, /which subscription controls access/);
});

test('unknown codes do not inherit object prototype values', () => {
  for (const code of ['unknown', 'toString', '__proto__', 'constructor']) {
    assert.equal(billingDiagnosticDescription(code).label, 'Unrecognized finding');
  }
});
