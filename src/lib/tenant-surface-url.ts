// An operational link must remain on the current restaurant's HTTPS host.
const surfacePaths = new Set(['/', '/pos', '/pos/', '/kitchen', '/kds/', '/waiter', '/pay', '/owner', '/admin/']);

export function tenantSurfaceURL(raw: string | undefined, slug: string | undefined): string | null {
  if (!raw || !slug || !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(slug)) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' || parsed.hostname !== slug + '.zillbill.com' || parsed.port || parsed.username || parsed.password || parsed.search || parsed.hash || !surfacePaths.has(parsed.pathname)) return null;
    return parsed.href;
  } catch {
    return null;
  }
}
