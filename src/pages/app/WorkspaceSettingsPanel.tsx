import { useAuth } from '@/context/AuthContext';
import type { DashboardResponse } from '@/lib/api';
import { tenantSurfaceURL } from '@/lib/tenant-surface-url';
import { getMarketingOrigin } from '@/lib/host';

export function WorkspaceSettingsPanel({ data }: { data: DashboardResponse }) {
  const { session } = useAuth();
  const admin = tenantSurfaceURL(data.surfaces?.find(s => s.id === 'owner')?.url, data.tenant?.slug);
  return <section aria-label="Restaurant settings and account" className="zb-settings-panel grid gap-4 lg:grid-cols-2">
    <div className="rounded-xl border border-[#101820]/12 bg-white p-5 sm:p-6 space-y-4">
      <h2 className="text-lg font-bold">Restaurant settings</h2>
      <p className="text-sm text-[#475569]">Manage live branch, floor, menu and staff configuration in the original restaurant administration system.</p>
      <dl className="space-y-2 text-sm">
        <div className="flex justify-between gap-3"><dt className="text-[#64748B]">Restaurant</dt><dd className="font-semibold text-right">{data.account?.restaurant_name ?? '—'}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-[#64748B]">Plan branch allowance</dt><dd className="font-semibold">{data.plan?.branches ?? '—'}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-[#64748B]">Onboarding branch</dt><dd>{data.tenant?.branch_name ?? '—'}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-[#64748B]">Starter tables / menu items</dt><dd>{data.tenant?.tables_count ?? 0} / {data.tenant?.menu_items?.length ?? 0}</dd></div>
      </dl>
      <p className="text-xs text-[#64748B]">Onboarding values are setup records, not a live POS configuration or staff credential list.</p>
      {admin && <a className="inline-flex min-h-11 items-center px-4 rounded-lg bg-[#C8F546] font-semibold text-sm" href={admin}>Open restaurant admin</a>}
      {!admin && <p role="status" className="text-sm">Restaurant admin link is unavailable.</p>}
    </div>
    <div className="rounded-xl border border-[#101820]/12 bg-white p-5 sm:p-6 space-y-4">
      <h2 className="text-lg font-bold">Account & security</h2>
      <dl className="space-y-2 text-sm">
        <div><dt className="text-[#64748B]">Account holder</dt><dd className="font-semibold break-words">{session.name || data.account?.owner_name || '—'}</dd></div>
        <div><dt className="text-[#64748B]">Login email</dt><dd className="font-semibold break-all">{session.email ?? '—'}</dd></div>
        <div><dt className="text-[#64748B]">Email verification</dt><dd>{session.email_verified === true ? 'Verified' : session.email_verified === false ? 'Pending' : 'Not available'}</dd></div>
        <div><dt className="text-[#64748B]">Zill Bill password</dt><dd>{session.has_password === true ? 'Set' : session.has_password === false ? 'Not set' : 'Not available'}</dd></div>
      </dl>
      <div className="flex flex-wrap gap-3 text-sm font-semibold">
        {session.has_password === true && <a className="underline" href={getMarketingOrigin() + '/forgot-password'}>Reset password</a>}
        <a className="underline" href={getMarketingOrigin() + '/support'}>Contact support</a>
      </div>
      <p className="text-xs text-[#64748B]">Verification and password setup actions appear in the account security notice when required. Staff permissions and individual PINs are managed separately by the restaurant system.</p>
    </div>
  </section>;
}
