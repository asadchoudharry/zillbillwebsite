# Zill Bill delivery report — 2026-12-15

## Tenant mutation confirmation and recovery UI — source delivered, Muse gate pending

Repository: asadchoudharry/zillbillwebsite.
Branch: chatgpt/admin-reader-retirement.
Preserved demo-status mutation parent: 778b0ffe7696304b523e301b243a7534a18cbe8f.
Mutation API/UI implementation: 73c98180b099ae1e066336c508266fe5c6aa4869.
Unconfirmed-result list/drawer refresh: 928c4ac13a4b59ccbc3f8e8f1a544c737ff6e332.
Suspended-filter correction: 9c6e5bbb3f4efad2fbfac802db636d14a906dc8c.
Paired engine branch: asadchoudharry/zillbill-engine@d4edf9c395cfa66b864a93701b6e4a932532f0c2.

### Delivered

- New admin-tenant-mutations helper accepts only a response with confirmed:true, matching slug, and expected tenant access/subscription state.
- Suspend, activate and extend-trial API functions return typed ConfirmedTenantMutation results and reject malformed, missing, false or mismatched confirmations with ApiError 502. Preview mutations return explicit simulated confirmation and now match engine semantics for suspend, activate and period extension.
- AdminTenantsPage checks confirmation before showing success. On an unconfirmed/error outcome it reloads both the tenant list and selected drawer; it never treats an HTTP/network failure as proof of rollback.
- Suspended filter now matches tenant_status='suspended' as well as subscription_status='suspended', reflecting the engine's separation between tenant access and subscription lifecycle.

### Files changed

- package.json
- src/lib/admin-tenant-mutations.ts
- src/lib/api.ts
- src/pages/admin/AdminTenantsPage.tsx
- tests/admin-tenant-mutations.test.mjs

### Verification

- GitHub implementation commits and final branch ref: PASS.
- Node v22.16.0 focused tests: 2 PASS, 0 FAIL, 0 SKIP.
- Strict TypeScript helper check: PASS.
- Exact committed helper/test blobs matched local git hash-object: PASS.
- Full website build/typecheck/lint: NOT RUN.
- React/browser, BFF/proxy and live API acceptance: NOT RUN.
- Production deployment: NOT RUN.

### Limits and next queue

The tests cover the pure response-validation helper; full API/page integration and actual preview/live behavior remain for Muse. A response lost after a server commit remains unconfirmed until list/detail refresh succeeds. No POS repository, Keycloak realm or Operqon configuration changed. Next queue is the paired engine TenantBySlug error-aware lookup described in the engine REPORT. Muse gates, merges and deploys.

---

## Previous delivery history (preserved)

# Zill Bill delivery report — 2026-12-15

## Error-aware master-admin demo lead status mutations — source delivered, Muse gate pending

Branch: chatgpt/demo-status-mutations.
Preserved demo pagination parent: 6b48241c12b18b72a024f2ddc8261963e22e8f26.
Website implementation/tests: 3b9b77ef1fef533d705f33bdfba7460b42599f07.
Paired engine implementation: asadchoudharry/zillbill-engine@dc85fcdc5cd3a9d81fcf61a13d7c4b50935cbe3d; engine regression tests a62d887376a269e1f71a79bc621985c85cffda7e.

### Delivered

- API response type now requires confirmed: true. Client rejects missing/false confirmation, mismatched lead IDs and mismatched returned statuses with HTTP 502-style ApiError rather than showing success.
- Master-admin lead page distinguishes invalid status (400), missing lead (404), storage unavailable (503) and unknown outcomes; reloads the current page after every mutation attempt. Success toast is shown only after the explicit confirmation and exact requested state are received.
- No optimistic local status mutation, no fake preview mutation, no new endpoint or authorization mechanism. Existing lead card, search, status filters, pagination and refresh retained.

### Files changed

- package.json
- src/lib/admin-demo-page.ts
- src/lib/api.ts
- src/pages/admin/AdminDemoRequestsPage.tsx
- tests/demo-status-mutation.test.mjs

### Verification

- Remote branch commit and source blobs retrieved: PASS.
- Node v22.16.0: node --experimental-strip-types --test tests/admin-demo-page.test.mjs tests/demo-status-mutation.test.mjs: 5 PASS, 0 FAIL, 0 SKIP.
- Exact committed helper/test blob hashes match local git hash-object: 7047e3bb4bc1cdfc6c858b8a484ce8653af4954e and fa13bbec568d03b68113a9cb6b151e7258e14da9.
- TypeScript 5.8.3 strict helper check: PASS.
- Full website lint/build, React component typecheck, real admin BFF/proxy and browser interaction: NOT RUN.
- Production deployment: NOT RUN.

### Limits and next queue

The UI retains the current-page refresh approach; a successful mutation is confirmed at the moment the engine returns its row, but a concurrent later update can change the state before the refresh. Unknown network outcomes are not treated as rollback or success. Requires paired engine/website rollout because the client now requires confirmed: true. Next independent item: error-aware admin tenant/invoice list retrieval on the engine; the previous report explains the failure mode. No changes to original restaurant POS, Keycloak or Operqon. Muse gates, merges and deploys.

---

## Previous delivery history (preserved)

# Zill Bill delivery report — 2026-12-15

## Master-admin demo-request pagination — source delivered, Muse gate pending

Branch: chatgpt/admin-demo-pagination.
Preserved billing-run-results parent: 6ac2bc00bf9db128fde35445d197e0d7674ac3bd.
Website implementation/tests: f983ec909ed69f94e1feceb74555b3f7fe666505.
Paired engine implementation: asadchoudharry/zillbill-engine@2134fe9d50fa56037c91082fefd8137fc3d8e85a; engine regression commit 9b5e3f8f5f1ab2563df684c7f8c5d936041d621a. Engine KPI snapshot parent ea933f62a197391701ec15f9a6f7aace2fd5916a.

### Delivered
Existing master-admin demo-request page now uses actual server-side status/search filters and 25-row page navigation. Retain brand, lead cards and New/Contacted/Closed actions. Search resets page; request sequence discards older list responses; empty page differs from retrieval failure; status changes reload current records even if the mutation reply is unconfirmed, moving back one page when necessary. Page envelope validates offset/count/has_more, record shapes and unique IDs; old incomplete response is an explicit error. No fake live preview list or status-update success. The overview's expected-monthly caption matches preserved per-tenant trial/active KPI semantics rather than incorrectly stating only provisioned tenants. Numeric/string locations accommodated for compatibility.

### Files
src/lib/admin-demo-page.ts
src/lib/api.ts
src/pages/admin/AdminDemoRequestsPage.tsx
src/pages/admin/AdminOverviewPage.tsx
tests/admin-demo-page.test.mjs
package.json
REPORT.md

### Evidence
- Remote implementation commit/branch ref and parent retrieved: PASS; final ref verified separately.
- Exact committed helper/test hashes matched local git hash-object: f6dafcb7f1fd92a63714f711932cb2452fe46bda and 5bd332cdbacb5a070840931e044c366cbc34aecf.
- Node v22.16.0, node --experimental-strip-types --test tests/admin-demo-page.test.mjs: 3 PASS, 0 FAIL, 0 SKIP. Query encoding, invalid bounds/filters/search lengths and valid vs incomplete/malformed page responses.
- TypeScript 5.8.3, tsc --noEmit --strict --noUnusedLocals --noUnusedParameters --target ES2022 --module ESNext --lib ES2022,DOM src/lib/admin-demo-page.ts: PASS (exit 0).
- Full website lint/build, React interaction, real admin auth/API/proxy, responsive/browser acceptance: NOT RUN. Local github.com DNS unavailable, no complete checkout attempted.
- Deployment: NOT RUN.

### Limits and next queue
Offset pages are separate snapshots, not a stable export; no global total inferred. Requires paired engine rollout (new response metadata). Preview demo admin unavailable intentionally, while public demo intake unchanged. Existing status mutation can still misclassify database errors; next independent source item is error-aware status mutation with explicit error categories and JSON rollback. No change to POS, Keycloak, Operqon or commercial policy. Muse gates/merges/deploys.

---

## Previous delivery (preserved)

# Zill Bill delivery report — 2026-12-15

## Master-admin billing-run partial-commit result handling — source delivered, Muse gate pending

Branch: chatgpt/billing-run-results.
Website parent preserved: 015042366a35ea24dd33945b66279c6c3f9aa860.
Website implementation and tests: f2a91a1c562e4a883c0a5df9619b1290e7eb65d5.
Engine unchanged: asadchoudharry/zillbill-engine@07701dd0351652ff143ce76b6f3db93583aae36e (chatgpt/legacy-billing-diagnostics). Existing transactional billing endpoint contract verified in that source.

### Delivered

- Endpoint-specific, typed response handling for POST /api/v1/admin/billing/run; ordinary requestJson behavior unchanged. Only HTTP 200 with four valid nonnegative safe-integer counters and absent/zero failed, or HTTP 503 with the same counters and positive failed, establishes acknowledged counts.
- Distinguish completed, incomplete (including zero acknowledged changes), unknown, rejected (401/403), and preview not-started outcomes. No invented zero totals on malformed or missing replies. Unknown outcomes do not imply rollback.
- Exactly one same-origin POST per confirmed UI action; no automatic mutation retries, redirect errors treated as unknown. Local ref guard prevents duplicate confirmation or in-flight submission from this mounted page.
- Accessible result panel shows all four acknowledged counters plus unconfirmed work units, with explicit caution that those units may have committed. Result remains visible while overview statistics reload or fail.
- Reload statistics after complete, incomplete and unknown results; read-request sequence guard discards older overlapping KPI results. Auth rejection and preview do not initiate an additional refresh. Only a confirmed successful response triggers success toast.
- Removed fabricated successful billing counts from preview. Preview does not perform live billing execution.
- No engine/schema, payment policy, native POS, tenant credentials, Keycloak or Operqon changes.

### Changed files

package.json
src/lib/api.ts
src/lib/billing-run.ts
src/pages/admin/AdminOverviewPage.tsx
src/pages/admin/BillingRunResultPanel.tsx
tests/billing-run.test.mjs
REPORT.md

### Verification

- Remote implementation commit and feature branch head/parent verified: PASS.
- Local git hash-object matched committed helper 7853e8b80284c90a6adbf538e4394b96a3d61e58 and test 5a85d03d15b3499c8c8072cf8472790c5c9c077b.
- Node v22.16.0: node --experimental-strip-types --test tests/billing-run.test.mjs: 8 PASS, 0 FAIL, 0 SKIP. Actual execution of copied, hash-verified committed helper/test with injected fetch and Response objects. Covers valid 200/503, zero acknowledged changes, invalid counters/contradictory status, request contract, network/JSON/proxy failures, auth rejection, refresh decision and preview.
- TypeScript 5.8.3: tsc --noEmit --strict --noUnusedLocals --noUnusedParameters --target ES2022 --module ESNext --lib ES2022,DOM src/lib/billing-run.ts: PASS, exit 0.
- Full website dependency install, lint/build and React/browser interaction (confirmation lock, result rendering and refresh error/race behavior): NOT RUN. Local github.com DNS lookup returned no address; full checkout not attempted.
- Integrated engine/proxy 200/503/502 and real master-admin authorization: NOT RUN. No live billing operation initiated. Engine unchanged; Go/PostgreSQL gates from prior delivery remain pending.
- Production deployment: NOT RUN.

### Decisions and limits

Treating ambiguous replies as unknown rather than failure/rollback is intentional. Result is retained within the mounted overview page, not a durable billing-run history; the existing endpoint returns no run ID. UI duplicate guard is local, not cross-tab or server-wide locking; the existing engine handles its own concurrency. The existing proxy timeout remains unchanged, so a long billing run may produce an unknown outcome; a later stats refresh is only a snapshot, not proof the run has ended. No mutation retry is automatic. Muse must verify the production-compatible build and actual admin/browser/proxy flow on paired heads.

### Next queue

Next independent source slice: snapshot-consistent master-admin KPI retrieval with explicit error propagation. Engine AdminStats currently reads tenant views, AdminList and demo counters separately; pending demos are counted only within DemoRequestList(500), and the endpoint always returns HTTP 200. Replace capped and silently empty metrics with consistent, error-aware read-only aggregates, preserve existing metric semantics unless a policy decision is needed, and add JSON/PostgreSQL parity and error regression tests. POS SSO, verified email migration, and automatic plan activation/proration remain contract-dependent. Muse gates, merges and deploys.

---

## Previous delivery (preserved)

# Zill Bill delivery report — 2026-12-15

## Legacy billing consistency diagnostics — source delivered, Muse gate pending

Branch: chatgpt/legacy-billing-diagnostics.
Preserved reminder-delivery website parent: d2cfc33066a2ce92ac57482b9981b551bb8ee657.
Website implementation: ba555451944a1bab670d2c9d29f7f75c99f1114a.
Paired engine: asadchoudharry/zillbill-engine@2ecc16e53eeb53c3b6d4e822d70ef5a8a26b369d; regression commit d472a36142fa77284ff55b27134758ce516210f8.

### Implemented

The existing master-admin invoices screen mounts BillingDiagnosticsPanel. An explicit Run check action requests the read-only endpoint; filters and pagination show current expired subscription findings, recorded invoice references and counts, with review guidance for all eight issue codes. Refresh/error/loading/empty states do not claim a clean ledger or simulate data. No resend, charge, repair, entitlement mutation or operational POS change. Existing invoice and reminder controls remain intact.

Files:
src/lib/api.ts
src/lib/billing-diagnostics.ts
src/pages/admin/AdminInvoicesPage.tsx
src/pages/admin/BillingDiagnosticsPanel.tsx
tests/billing-diagnostics.test.mjs
package.json
REPORT.md

### Verification

- GitHub implementation and branch ref retrieved: PASS.
- Exact committed helper blob b0db0b14c107541fbe0f53ae71210a1b85de117a and test blob f3d124b5f59598561635d5279da0c272d2591d11 matched local git hash-object.
- Node v22.16.0, node --experimental-strip-types --test tests/billing-diagnostics.test.mjs: 3 PASS, 0 FAIL, 0 SKIP.
- TypeScript 5.8.3, tsc --noEmit --strict --target ES2022 --module ESNext src/lib/billing-diagnostics.ts: PASS (exit 0).
- Full website build/lint, authenticated API/proxy and actual responsive/browser interaction: NOT RUN. Local checkout blocker remains Muse's gate; github.com DNS lookup returned no address, full checkout not attempted.
- Production deployment: NOT RUN.

### Limitations and next queue

The check is restricted to currently recorded expired periods; finding counts refer to the page, not a total across all billing. Separate pages use separate snapshots. Review guidance is informational, never an automatic correction instruction. Next independent source item: preserve structured partial-commit billing-run results and display them accurately on the master-admin overview screen, refreshing committed stats even when work is unconfirmed. Native POS SSO and commercial/identity migration contracts remain unchanged.

---

## Previous delivery (preserved)

# Zill Bill delivery report — 2026-12-15

## Billing reminder delivery visibility — source delivered, Muse gate pending

Branch: chatgpt/billing-reminder-delivery.
Preserved invoice-statements parent: bdbf7eb38237aa7297e9462967606dd8538d3aa6.
Website implementation: d42b63f804f97638386cee16e0dc401a2dc2dbe5.
Paired engine implementation: asadchoudharry/zillbill-engine@49186cd83a80e886b28bc950c7858ec439fc5536; engine regression commit fd47196f03d3b81c0d7830543ffda19e5e5aba69.

Master-admin invoices page mounts ReminderDeliveryPanel. It uses the actual paginated, filterable GET /api/v1/admin/reminder-delivery endpoint; shows configuration presence, status, safe outcome, attempt count and timing; distinguishes acceptance from inbox delivery; handles loading/error/empty states and avoids fake preview data. Existing brand colors and invoice actions retained. Read-only screen with no manual resend button or payment/plan mutation.

Files: src/lib/api.ts, src/lib/reminder-delivery.ts, src/pages/admin/AdminInvoicesPage.tsx, src/pages/admin/ReminderDeliveryPanel.tsx, tests/reminder-delivery.test.mjs, package.json, REPORT.md.

### Evidence

- Remote feature commit/source files pushed: PASS, subject to final ref verification after report commit.
- Exact committed helper/test copied locally; git hash-object matches 67411e19d2cfa6e72149d1c365eec7123f8d037d and de4b502a766f0352454f16d7a017dd28525fc05e.
- Node v22.16.0, node --experimental-strip-types --test tests/reminder-delivery.test.mjs: 3 PASS, 0 FAIL, 0 SKIP.
- tsc --noEmit --strict --target ES2022 --module ESNext src/lib/reminder-delivery.ts: PASS (exit 0).
- Full website lint/build, actual admin authentication/API/proxy, mobile/browser screenshots: NOT RUN. Local checkout blocker remains assigned to Muse; getent hosts github.com returned no address, no full checkout attempted in this slice.
- SMTP and production deployment: NOT RUN.

### Boundaries and next queue

Read-only operation; no original POS modification, new POS, commercial policy changes, login-email migration, or realm changes. Manual resend deliberately omitted because an unknown acceptance must first be reconciled. Next independent item in engine: transactional billing expiry/suspension/invoice/reminder creation. Muse must gate paired branches and avoid mixed-version reminder workers.

---

## Previous delivery (preserved)

# Zill Bill delivery report — 2026-12-15

## Customer invoice statements — source delivered, Muse gate pending

Branch: chatgpt/customer-invoice-statements.
Implementation commit: 309ffa07743e8b5d0975910af66cf912dd242bdf.
Paired engine implementation: asadchoudharry/zillbill-engine@c4d65416e21dcd0e7053c4334c43d64a791a67ab.
Parent account-management delivery preserved: b4aba2cbd536b3a6d4c31a01df69df97aa3ea702.

Customer billing rows expose a keyboard-accessible View statement action opening a same-origin authenticated document in a new tab. Customers can print or save as PDF using their browser. The proxy maintains no-store/noindex/no-referrer and restrictive CSP on statement responses without changing ordinary JSON API routes. The engine is the only source of the invoice record. No simulated preview billing, tax invoice, bank receipt or payment activation is added.

Files: src/pages/app/CustomerBillingPanel.tsx, src/lib/invoice-statement.ts, tests/invoice-statement.test.mjs, server.ts, package.json. This report commit adds only this report.

## Evidence

- Remote branch ref and implementation parent/changed files verified: PASS.
- Exact committed helper and test blobs copied locally and verified via git hash-object: ffab8e87716527787850690872abe23466f3c42c and edc176d1765747573cc38f5f012a9bf32e111259.
- Node v22.16.0, node --experimental-strip-types --test tests/invoice-statement.test.mjs: 3 PASS, 0 FAIL, 0 SKIP.
- Standalone tsc --noEmit --strict --target ES2022 --module ESNext src/lib/invoice-statement.ts: PASS (exit 0).
- Full website type check/build, live same-origin proxy/engine authorization, desktop/mobile browser and print verification: NOT RUN. Prior checkout/dependency blocker remains Muse's gate; no full checkout attempted in this slice.
- Production deployment: NOT RUN. Muse gates and deploys the paired branches.

## Queue and boundaries

Native POS SSO remains blocked on the original POS repository/auth contract. Upgrade activation/proration and verified email-change identity migration remain unresolved. No prior delivery repeated. Next independent candidate: billing reminder delivery reliability and operator status visibility. Test only against authorized disposable data and do not treat focused helper results as an integrated production PASS.
