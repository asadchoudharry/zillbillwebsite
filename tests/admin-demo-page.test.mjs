import test from 'node:test';
import assert from 'node:assert/strict';
import { demoPagePath, validDemoPage } from '../src/lib/admin-demo-page.ts';

test('query encodes literal search and the full-dataset status and page filters', () => {
  const url = new URL(demoPagePath(25, 700, 'new', ' Cafe %_ & Co '), 'https://app.zillbill.com');
  assert.equal(url.pathname, '/api/v1/admin/demo-requests');
  assert.equal(url.searchParams.get('q'), 'Cafe %_ & Co');
  assert.equal(url.searchParams.get('limit'), '25');
  assert.equal(url.searchParams.get('offset'), '700');
  assert.equal(url.searchParams.get('status'), 'new');
});

test('rejects invalid bounds, filters, oversized and NUL search values', () => {
  for (const args of [[0,0,'',''],[501,0,'',''],[25,-1,'',''],[25,1000001,'',''],[25,0,'invalid',''],[25,0,'','é'.repeat(129)],[25,0,'','a\u0000b']]) {
    assert.throws(() => demoPagePath(...args), /Invalid demo request/);
  }
});

const lead = { id: '1', full_name: 'Owner', business_email: 'a@example.test', phone: '', restaurant_name: 'Cafe',
  business_type: '', country: '', created_at: '2026-12-15T00:00:00Z', status: 'new', locations: 1 };

test('valid page and valid empty result are distinct from malformed and legacy responses', () => {
  assert.equal(validDemoPage({ demo_requests: [lead], count: 1, offset: 0, has_more: true }, 1, 0), true);
  assert.equal(validDemoPage({ demo_requests: [], count: 0, offset: 725, has_more: false }, 25, 725), true);
  for (const data of [
    {}, { demo_requests: [], count: 0 }, { demo_requests: [], count: 0, offset: 0, has_more: true },
    { demo_requests: [lead], count: 2, offset: 0, has_more: false },
    { demo_requests: [lead], count: 1, offset: 1, has_more: false },
    { demo_requests: [{...lead, status: 'unknown'}], count: 1, offset: 0, has_more: false },
    { demo_requests: [null], count: 1, offset: 0, has_more: false },
    { demo_requests: [lead,lead], count: 2, offset: 0, has_more: false },
  ]) assert.equal(validDemoPage(data, 25, 0), false);
});
