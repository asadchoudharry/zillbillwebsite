# Zill Bill owner account-management UI

Status: CODE IMPLEMENTED; website build/type/browser gate NOT RUN.

The customer dashboard now mounts AccountManagementPanel on app.zillbill.com/dashboard (production/live mode only):

- Editable display name and contact phone; login email is read-only.
- Provider, email-verification and local-password status.
- Active device sessions with current-device marker, last activity and expiry.
- Revoke one other device or sign out all other devices while preserving the current browser.
- Change local Zill Bill password with current-password confirmation and explicit other-session revocation.
- Recent account-scoped security events.
- Existing first-time password setup and email verification banner remains in AppShell.
- Restaurant operational staff/PIN/role administration remains in the original POS; this panel does not create staff or duplicate POS configuration.

API calls use GET/PUT /api/v1/customer/profile, GET/DELETE /api/v1/customer/sessions, POST /api/v1/customer/password/change and GET /api/v1/customer/security-events. No simulated preview success is added.

Verification: NOT RUN for full npm lint, auth tests, production build or browser screenshots. Local container cannot resolve github.com; website repository has no package-lock.json, so npm ci is not currently a valid install command. Muse should use its normal pinned dependency/checkout environment and run npm install/build/type checks, then test desktop/mobile dashboard, profile save, password change, session revoke, reload persistence, and account-security banners.

The existing role links still point to the tenant's own zillbill.com host. No new POS, fork, redirect to pos.rektrs.com or native POS authentication bypass was added. Native POS SSO remains blocked on the original restaurant repository and its native auth contract. No production deployment performed.
