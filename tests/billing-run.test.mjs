import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyBillingRunResponse, executeBillingRun, shouldRefreshBillingStats, billingRunPresentation } from '../src/lib/billing-run.ts';

const counts = { expired: 2, renewal_invoices: 1, reminders_queued: 3, tenants_suspended: 2 };
const zero = { expired: 0, renewal_invoices: 0, reminders_queued: 0, tenants_suspended: 0 };
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

test('200 accepts omitted or zero failed count, including a no-change run', () => {
  assert.deepEqual(classifyBillingRunResponse(200, counts), { kind: 'complete', counts: { ...counts, failed: 0 } });
  assert.deepEqual(classifyBillingRunResponse(200, { ...zero, failed: 0 }), { kind: 'complete', counts: { ...zero, failed: 0 } });
});

test('503 preserves every acknowledged count and unconfirmed work count', () => {
  const result = classifyBillingRunResponse(503, { ...counts, failed: 4, error: 'Billing run incomplete' });
  assert.deepEqual(result, { kind: 'incomplete', counts: { ...counts, failed: 4 } });
  assert.equal(billingRunPresentation(result).title, 'Billing cycle partially completed');
  assert.equal(billingRunPresentation(result).tone, 'warning');
});

test('503 with no acknowledged changes is incomplete, never a successful zero run', () => {
  const result = classifyBillingRunResponse(503, { ...zero, failed: 1 });
  assert.equal(result.kind, 'incomplete');
  assert.equal(billingRunPresentation(result).title, 'Billing cycle incomplete');
  assert.match(billingRunPresentation(result).detail, /not proof of rollback/);
});

test('malformed counts and contradictory statuses never establish committed totals', () => {
  for (const [status, body] of [
    [200, {}], [200, null], [200, []], [200, { ...counts, failed: 2 }],
    [200, { ...counts, failed: null }], [200, { ...counts, expired: '2' }],
    [200, { ...counts, expired: -1 }], [200, { ...counts, expired: 1.2 }],
    [200, { ...counts, expired: Number.MAX_SAFE_INTEGER + 1 }],
    [503, { ...counts, failed: 0 }], [503, counts], [503, { failed: 1 }],
    [503, { error: 'gateway unavailable' }], [502, { ...counts, failed: 1 }],
    [201, counts], [500, counts],
  ]) {
    assert.deepEqual(classifyBillingRunResponse(status, body), { kind: 'unknown', httpStatus: status });
  }
});

test('request sends one authenticated same-origin POST and preserves a 503 body', async () => {
  let calls = 0;
  const outcome = await executeBillingRun(async (path, options) => {
    calls++;
    assert.equal(path, '/api/v1/admin/billing/run');
    assert.equal(options.method, 'POST');
    assert.equal(options.credentials, 'same-origin');
    assert.equal(options.cache, 'no-store');
    assert.equal(options.redirect, 'error');
    return json(503, { ...counts, failed: 2 });
  });
  assert.equal(calls, 1);
  assert.deepEqual(outcome, { kind: 'incomplete', counts: { ...counts, failed: 2 } });
});

test('network failure, invalid JSON, and proxy errors remain unknown without retry', async () => {
  let calls = 0;
  assert.deepEqual(await executeBillingRun(async () => { calls++; throw new Error('connection lost'); }), { kind: 'unknown' });
  assert.equal(calls, 1);
  assert.deepEqual(await executeBillingRun(async () => new Response('<html>timeout</html>', { status: 503 })), { kind: 'unknown', httpStatus: 503 });
  assert.deepEqual(await executeBillingRun(async () => json(502, { error: 'upstream timeout' })), { kind: 'unknown', httpStatus: 502 });
  assert.deepEqual(await executeBillingRun(async () => new Response('', { status: 200 })), { kind: 'unknown', httpStatus: 200 });
});

test('authorization rejections do not claim zero committed counts or trigger a stats refresh', async () => {
  for (const status of [401, 403]) {
    const result = await executeBillingRun(async () => json(status, { error: 'access denied' }));
    assert.deepEqual(result, { kind: 'rejected', httpStatus: status });
    assert.equal(shouldRefreshBillingStats(result), false);
    assert.equal(billingRunPresentation(result).tone, 'warning');
  }
});

test('statistics refresh after complete, incomplete and unknown outcomes but not preview', () => {
  for (const result of [
    classifyBillingRunResponse(200, counts),
    classifyBillingRunResponse(503, { ...counts, failed: 1 }),
    { kind: 'unknown' },
  ]) assert.equal(shouldRefreshBillingStats(result), true);
  const preview = { kind: 'not_started', reason: 'preview' };
  assert.equal(shouldRefreshBillingStats(preview), false);
  assert.equal(billingRunPresentation(preview).tone, 'neutral');
  assert.match(billingRunPresentation({ kind: 'unknown' }).detail, /may already have committed/);
});
