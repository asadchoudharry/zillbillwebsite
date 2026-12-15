# Zill Bill delivery report — Restu-inspired main-screen visual theme

Repository: asadchoudharry/zillbillwebsite
Branch: chatgpt/restu-theme-main-screens
Base: main @ e98d017c453d79b544e44b1c32b238aca93c7b0a
Implementation commit: 140f90261b4615d0a5dbd4355bf441e89a4d7b1f
Final delivery commit: see the verified feature-branch HEAD below.

## Scope and guardrails

- Presentation-only refresh of the requested hosted auth, customer dashboard/onboarding, and master-admin screens.
- No API calls, route definitions, authentication state, business rules, data contracts, feature flags, or operational workflows were changed.
- Existing Zill Bill SVG logo assets are reused; no wordmark is retyped and no Restu name/logo is introduced.
- Hosted sign-in keeps its existing alternate identity-provider flow but the customer-facing Rektrs brand label is removed; it is presented as generic single sign-on.
- Original restaurant POS repository, POS/KDS code, Rektrs/Operqon Keycloak realm, deployment configuration and production data are untouched.
- No Sendqon pricing or prices have been introduced.

## Screen-by-screen delivery

1. Hosted login / signup / forgot / reset / verify — src/pages/auth/HostedAuthPage.tsx
   - Light split-panel; slate-50 identity panel and white form panel.
   - Original Zill Bill primary SVG logo.
   - Daylight background, slate borders, emerald focus ring, lime primary action and improved elevation.
   - Customer-facing alternate SSO label no longer promotes Rektrs.
2. Customer dashboard and app launcher — src/pages/app/CustomerDashboardPage.tsx, src/pages/app/AppShell.tsx
   - Daylight shell and midnight-ink navigation; active navigation uses lime/ink.
   - White card surfaces with slate-200 borders, subtle shadows and lime hover lift.
   - Existing tenant launcher cards, links and actions remain unchanged.
3. Customer billing — src/pages/app/CustomerBillingPanel.tsx
   - Billing cards, invoice table, filters and form controls inherit the new surface and table treatment.
4. Workspace settings — src/pages/app/WorkspaceSettingsPanel.tsx
   - Settings/account cards inherit the same daylight surfaces and hierarchy.
5. Account security notice — src/pages/app/AccountSecurityNotice.tsx
   - Refined white notice surface and emerald security accent; existing actions unchanged.
6. Onboarding — src/pages/app/OnboardingPage.tsx
   - Plan selection, branch/menu/PIN steps and navigation restyled within the new app shell; existing step and submit behavior unchanged.
7. Master admin — src/pages/admin/AdminLayout.tsx plus AdminOverviewPage.tsx, AdminTenantsPage.tsx, AdminInvoicesPage.tsx, AdminDemoRequestsPage.tsx, AdminPlansPage.tsx, PlanChangeReviewPanel.tsx
   - Shared admin layout scopes the daylight theme across every admin page.
   - Dark sidebar, lime active navigation, white cards, slate-200 tables, emerald status accent, daylight inputs and mobile bottom navigation.
   - Existing actions, confirmations, filters, API requests and permissions remain unchanged.

## Files changed

- src/pages/auth/HostedAuthPage.tsx
- src/pages/app/AppShell.tsx
- src/pages/app/CustomerDashboardPage.tsx
- src/pages/app/CustomerBillingPanel.tsx
- src/pages/app/WorkspaceSettingsPanel.tsx
- src/pages/app/AccountSecurityNotice.tsx
- src/pages/app/OnboardingPage.tsx
- src/pages/admin/AdminLayout.tsx
- src/pages/admin/PlanChangeReviewPanel.tsx
- src/styles/globals.css
- REPORT.md

Admin page feature logic and data/API wiring remain unchanged. The shared AdminLayout content scope styles every master-admin page; PlanChangeReviewPanel receives a matching lime primary action.

## Verification

- Feature branch created from the stated main head: PASS.
- Implementation commits pushed to feature branch: PASS.
- Full website build / TypeScript: NOT RUN.
- Auth route / login / signup / reset / verify flow: NOT RUN.
- Customer dashboard and onboarding browser checks: NOT RUN.
- Master-admin screen checks: NOT RUN.
- Mobile 320 / 375 / 390 / 768 px visual checks: NOT RUN.
- Keyboard focus, screen-reader and contrast audit: NOT RUN.
- Production deployment: NOT RUN — Muse gate owns review and deployment.

## Remaining visual acceptance

Muse should inspect hosted auth modes, dashboard/billing/settings, all onboarding steps, all five master-admin pages and plan-change review at desktop and 320/375/390 px. The customer billing panel and master-admin screens are covered through shared layout CSS but still require browser evidence. No screen is represented as visually verified until that capture is complete.

Final feature-branch HEAD: to be verified after this report update.

## Phase 2 — separate lane

POS / KDS / Waiter / Manager restyling remains out of scope for this branch and must be carried out only in the original restaurant POS repository in a separate approved lane.
