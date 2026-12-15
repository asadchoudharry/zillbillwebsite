import test from 'node:test';
import assert from 'node:assert/strict';
import { reminderStatuses, reminderStatusLabel, reminderOutcomeLabel, reminderKindLabel } from '../src/lib/reminder-delivery.ts';

test('distinguishes acceptance, exhaustion, uncertainty and suppression', () => {
  assert.equal(reminderStatuses.length, 6);
  assert.equal(reminderStatusLabel('sent'), 'Relay accepted');
  assert.equal(reminderStatusLabel('failed'), 'Retry limit reached');
  assert.equal(reminderStatusLabel('uncertain'), 'Review required');
  assert.equal(reminderStatusLabel('suppressed'), 'Obsolete — not sent');
});

test('never labels interrupted or ambiguous acceptance as safe to resend', () => {
  assert.match(reminderOutcomeLabel('interrupted'), /verify delivery/);
  assert.match(reminderOutcomeLabel('acceptance_unknown'), /do not resend blindly/);
  assert.match(reminderOutcomeLabel('relay_rejected'), /retry scheduled/);
});

test('unknown values and legacy rows receive honest fallback labels', () => {
  assert.equal(reminderStatusLabel('toString'), 'Unknown status');
  assert.equal(reminderOutcomeLabel('__proto__'), 'Outcome not recognized');
  assert.equal(reminderOutcomeLabel(), 'No outcome recorded');
  assert.equal(reminderKindLabel('unknown'), 'Billing reminder');
});
