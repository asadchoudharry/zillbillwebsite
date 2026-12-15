import test from 'node:test';
import assert from 'node:assert/strict';
import { validDemoStatusMutation, demoStatusFailureMessage } from '../src/lib/admin-demo-page.ts';

test('requires an explicit confirmed response for the same lead and requested status', () => {
  const lead = { id: 'lead-1', status: 'contacted' };
  assert.equal(validDemoStatusMutation({ confirmed: true, demo_request: lead }, 'lead-1', 'contacted'), true);
  for (const result of [
    { demo_request: lead },
    { confirmed: false, demo_request: lead },
    { confirmed: true, demo_request: { ...lead, id: 'other' } },
    { confirmed: true, demo_request: { ...lead, status: 'new' } },
    { confirmed: true, demo_request: null },
    null,
    [],
  ]) assert.equal(validDemoStatusMutation(result, 'lead-1', 'contacted'), false);
});

test('shows distinct guidance for invalid, missing, unavailable and unconfirmed outcomes', () => {
  assert.match(demoStatusFailureMessage(400), /Status was not changed/);
  assert.match(demoStatusFailureMessage(404), /no longer exists/);
  assert.match(demoStatusFailureMessage(503), /could not be confirmed/);
  assert.match(demoStatusFailureMessage(502), /could not be confirmed/);
  assert.match(demoStatusFailureMessage(), /could not be confirmed/);
});
