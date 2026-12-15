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
