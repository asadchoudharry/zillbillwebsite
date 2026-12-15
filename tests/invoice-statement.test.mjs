import test from 'node:test';
import assert from 'node:assert/strict';
import { invoiceStatementPath, isInvoiceStatementPath, INVOICE_STATEMENT_CSP } from '../src/lib/invoice-statement.ts';

test('builds an authenticated same-origin statement path from an invoice reference', () => {
  const id = '0123456789abcdef0123456789abcdef';
  const url = invoiceStatementPath(id);
  assert.equal(url, '/api/v1/customer/invoices/' + id + '/statement');
  assert.equal(isInvoiceStatementPath(url), true);
  assert.equal(isInvoiceStatementPath(url + '/'), true);
});

test('rejects empty, malformed and overlong invoice references', () => {
  for (const id of ['', 'invoice/other', 'a?x=b', 'a#x', 'https://example.test', 'a b', '.', '..', 'a'.repeat(129)]) {
    assert.equal(invoiceStatementPath(id), null);
  }
});

test('document policy is scoped to statements, not billing or auth JSON', () => {
  for (const path of ['/api/v1/customer/invoices', '/api/v1/customer/invoices?limit=25', '/api/v1/auth/me', '/api/v1/customer/invoices/statement', '/api/v1/customer/invoices/a/statement/other']) {
    assert.equal(isInvoiceStatementPath(path), false);
  }
  assert.ok(INVOICE_STATEMENT_CSP.includes("default-src 'none'"));
  assert.ok(INVOICE_STATEMENT_CSP.includes("frame-ancestors 'none'"));
  assert.ok(INVOICE_STATEMENT_CSP.includes("form-action 'none'"));
});
