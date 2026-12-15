export type DemoPageStatus = '' | 'new' | 'contacted' | 'closed';

export function demoPagePath(limit: number, offset: number, status: DemoPageStatus, search: string): string {
  const q = search.trim();
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 500 ||
      !Number.isSafeInteger(offset) || offset < 0 || offset > 1000000 ||
      !['', 'new', 'contacted', 'closed'].includes(status) ||
      new TextEncoder().encode(q).length > 256 || q.includes('\u0000')) {
    throw new Error('Invalid demo request filter or pagination.');
  }
  const params = new URLSearchParams({ limit: String(limit), offset: String(offset), status, q });
  return '/api/v1/admin/demo-requests?' + params.toString();
}

// A missing has_more field means the paired engine contract is unavailable,
// not that all leads have been loaded. Do not present a malformed page as empty.
export function validDemoPage(data: unknown, limit: number, offset: number): boolean {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
  const page = data as Record<string, unknown>;
  if (!Array.isArray(page.demo_requests) || page.count !== page.demo_requests.length ||
      page.offset !== offset || typeof page.has_more !== 'boolean' ||
      page.demo_requests.length > limit ||
      (page.has_more && page.demo_requests.length !== limit)) return false;
  const ids = new Set<string>();
  for (const row of page.demo_requests) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) return false;
    const lead = row as Record<string, unknown>;
    const fields = ['id', 'full_name', 'business_email', 'phone', 'restaurant_name', 'business_type', 'country', 'created_at'];
    if (!fields.every(key => typeof lead[key] === 'string') ||
        typeof lead.id !== 'string' || !lead.id || ids.has(lead.id) ||
        typeof lead.status !== 'string' || !['new', 'contacted', 'closed'].includes(lead.status) ||
        (lead.message !== undefined && typeof lead.message !== 'string') ||
        !(typeof lead.locations === 'string' || (typeof lead.locations === 'number' && Number.isSafeInteger(lead.locations)))) return false;
    ids.add(lead.id);
  }
  return true;
}
