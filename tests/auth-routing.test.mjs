import test from 'node:test';
import assert from 'node:assert/strict';
import { appReturnPath, readRecoveryToken, strongPassword } from '../src/lib/auth-routing.ts';
test('hosted login returns only to existing app paths, never external POS or marketing', () => {
  assert.equal(appReturnPath('/dashboard'), '/dashboard');
  assert.equal(appReturnPath('/admin/tenants'), '/admin/tenants');
  for (const value of ['https://pos.rektrs.com', '//example.test', '/pricing', '/dashboard?next=x', '/\\example.test', '/admin/unknown']) assert.equal(appReturnPath(value), undefined);
});
test('recovery token reads fragment or old query without accepting malformed values', () => {
  const token = 'a'.repeat(43);
  assert.equal(readRecoveryToken('#token=' + token, ''), token);
  assert.equal(readRecoveryToken('', '?token=' + token), token);
  assert.equal(readRecoveryToken('#token=short', ''), '');
});
test('password rules match hosted engine', () => {
  assert.equal(strongPassword('Str0ngPassw0rd'), true);
  assert.equal(strongPassword('longlowercase123'), false);
  assert.equal(strongPassword('Aa1'), false);
});
