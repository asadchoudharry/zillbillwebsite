import test from 'node:test';
import assert from 'node:assert/strict';
import { tenantSurfaceURL } from '../src/lib/tenant-surface-url.ts';

test('existing role links stay on the owning tenant host', () => {
  for (const path of ['/', '/pos', '/kitchen', '/waiter', '/pay', '/owner', '/admin/']) {
    const url = 'https://demo-restaurant.zillbill.com' + path;
    assert.equal(tenantSurfaceURL(url, 'demo-restaurant'), url);
  }
});

test('foreign tenant, external POS, non-HTTPS and invalid paths are not emitted', () => {
  for (const url of [
    'https://pos.rektrs.com/admin/',
    'https://other.zillbill.com/owner',
    'http://demo-restaurant.zillbill.com/owner',
    'https://demo-restaurant.zillbill.com.evil.test/owner',
    'https://demo-restaurant.zillbill.com:8443/owner',
    'https://user@demo-restaurant.zillbill.com/owner',
    'https://demo-restaurant.zillbill.com/unknown',
    'https://demo-restaurant.zillbill.com/owner?next=external',
    'https://demo-restaurant.zillbill.com/owner#fragment',
  ]) assert.equal(tenantSurfaceURL(url, 'demo-restaurant'), null);
  assert.equal(tenantSurfaceURL(undefined, 'demo-restaurant'), null);
  assert.equal(tenantSurfaceURL('https://demo-restaurant.zillbill.com/owner', undefined), null);
});
