import test from 'node:test';
import assert from 'node:assert/strict';
import { isConfirmedTenantMutation } from '../src/lib/admin-tenant-mutations.ts';

const tenant = { slug: 'cafe', tenant_status: 'provisioned', subscription_status: 'trial' };

test('accepts only explicit confirmation for the requested tenant and expected state', () => {
  assert.equal(isConfirmedTenantMutation({ confirmed: true, tenant }, 'cafe', 'provisioned', 'trial'), true);
  assert.equal(isConfirmedTenantMutation({ confirmed: true, tenant }, 'cafe', 'provisioned'), true);
});

test('rejects missing, false, mismatched and incomplete confirmation envelopes', () => {
  for (const value of [
    { tenant },
    { confirmed: false, tenant },
    { confirmed: true, tenant: { ...tenant, slug: 'other' } },
    { confirmed: true, tenant: { ...tenant, tenant_status: 'suspended' } },
    { confirmed: true, tenant: { ...tenant, subscription_status: 'active' } },
    { confirmed: true, tenant: null },
    null,
    [],
  ]) {
    assert.equal(isConfirmedTenantMutation(value, 'cafe', 'provisioned', 'trial'), false);
  }
});
