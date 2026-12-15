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
