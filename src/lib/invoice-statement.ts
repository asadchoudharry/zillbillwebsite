// Statements are served on the same origin and authorized by the engine.
// Never accept a complete URL or arbitrary path in place of an invoice reference.
export function invoiceStatementPath(id: string): string | null {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) return null;
  return '/api/v1/customer/invoices/' + encodeURIComponent(id) + '/statement';
}

// Match document requests separately from invoice list JSON requests.
export function isInvoiceStatementPath(path: string): boolean {
  return /^\/api\/v1\/customer\/invoices\/[^/]+\/statement\/?$/.test(path);
}

export const INVOICE_STATEMENT_CSP = "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
