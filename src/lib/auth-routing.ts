// Only these app paths may be preserved during a hosted login.
// Tenant operation links stay in the dashboard's existing API contract.
const APP_RETURN_PATHS = new Set(['/dashboard','/onboarding','/admin','/admin/tenants','/admin/invoices','/admin/demo-requests','/admin/plans']);
export function appReturnPath(raw?: string | null): string | undefined {
  return raw && APP_RETURN_PATHS.has(raw) ? raw : undefined;
}
export function readRecoveryToken(hash: string, search: string): string {
  const value = new URLSearchParams(hash.replace(/^#/, '')).get('token') || new URLSearchParams(search).get('token') || '';
  return /^[A-Za-z0-9_-]{43}$/.test(value) ? value : '';
}
export function strongPassword(value: string): boolean {
  return value.length >= 10 && value.length <= 256 && /\p{Lu}/u.test(value) && /\p{Ll}/u.test(value) && /\p{Nd}/u.test(value);
}
