# Zill Bill — production website master brief

Build the complete official multi-page restaurant SaaS marketing website, not a prototype or proposal. Use the approved brand kit, 43 supplied product mockups, PRD v3.1, and Orion One reference (https://www.behance.net/gallery/259555843/Orion-One-Landing-Page-for-Five-POS-Products). Read the detailed source prompt in this repository as complementary guidance. The website is separate from the restaurant backend. Inspect its actual contracts, routes, repository rules, feature evidence, authentication and deployment conventions; select a compatible stack autonomously. Do not modify that backend without separate authorization.

## Visual direction
Premium product-led editorial design: large realistic device visuals, restrained surfaces, generous whitespace, strong typography and purposeful motion. Use original Zill Bill logo SVGs and brand tokens. Midnight Ink #101820, Electric Lime #C8F546, Soft Ivory #F7F8F3, Slate Grey #64748B; preserve operational UI palettes inside screenshots. Avoid generic card grids, arbitrary gradients, fake dashboards, heavy glass effects and repetitive layouts. Build centralized semantic tokens, responsive components and consistent typography.

## Navigation and routes
Header: Products, Solutions, How It Works, Pricing, Resources; Log in and Book a Demo. Products mega menu with five product identities and visual preview; Solutions grouped by industry and role; compact Resources dropdown; accessible mobile drawer; complete footer. Use real links and existing auth routes. Maintain a centralized route registry.
Pages: home, platform, products overview, POS, Connect, Pay, Kitchen, Insights, solutions overview, restaurants, cafes, quick service, fine dining, cloud kitchens, bakeries, food courts, chains, catering, how-it-works, modules, integrations, hardware, pricing, enterprise, product tours, help, blog, updates, about, contact, partners, careers, support, privacy, terms, demo, supported application entry points and error states. Unapproved content stays unpublished. Do not fabricate pricing, testimonials, partners or compliance certifications.

## Homepage
1. Sticky header.
2. Centered headline Every Order. One System. with angled POS hero, Book a Demo and Explore the Platform.
3. Restaurant operational challenges.
4. Five-product ecosystem (two large and three supporting showcases).
5. Connected order workflow: customer, POS, kitchen, fulfillment, payment, reporting.
6–10. Individual POS, Connect, Pay, Kitchen and Insights editorial device showcases.
11. Thin Core and modular Operqon marketplace.
12. Industry solutions.
13. Supported offline continuity.
14. Service exceptions: sold out, delayed order, offline, split bill.
15. Verified integrations.
16. FAQ.
17. Dark conversion panel with real demo workflow and global footer.

## Product and internal page design
Each product page: distinctive hero, relevant flat-screen details, workflow, operational benefits, applicable features, related products, FAQ and demo CTA. POS: menu, shifts, tenders, udhaar, offline and hardware. Connect: floor, waiter, reservations, QR, direct ordering and dispatch. Pay: checkout, splits, receipts, reconciliation and verified plugins. Kitchen: stations, tickets, prep timing, modifiers, expo. Insights: sales, stock, finance, workforce, branches and owner mobile. Industry pages must use distinct audience-specific copy and workflows. Platform and How It Works explain connected surfaces with consistent demo data. Module catalog maps core and M-01–14, P-01–09, E-01–08 to supported capabilities and dependencies. Pricing uses only approved commercial configuration; otherwise request pricing. Enterprise focuses on verified chain operations. Resources and company pages use legitimate content, not invented articles or vacancies.

## Assets
Import assets/brand and assets/product-mockups from the supplied package; inspect manifest. Use angled POS hero, POS device, mobile composition, checkout, KDS monitor, Insights laptop and phone, five-product ecosystem, marketplace and waiter flow. Use flat screens for feature details. Optimize responsive WebP, preserve aspect ratios and transparency, provide alt text and avoid layout shifts. Conceptual mockups are not evidence of released features. Label them and only publish approved claims. Replace with verified screenshots when available.

## Engineering
Select stack from repository evidence; no imposed framework. Keep marketing and authenticated application isolated. Reuse auth, onboarding, pricing, lead and support services only where contracts exist. No invented endpoints or simulated submission success. Accessible menus, forms, validation, loading and error states. Protect data, secrets and tenant boundaries. Semantic HTML, metadata, canonical URLs, sitemap, robots, structured data, breadcrumbs and real HTTP statuses. Do not index private or draft pages. Prepare EN/Urdu/Arabic localization architecture; no unreviewed translations. Target WCAG 2.2 AA and field LCP <=2.5s, INP <=200ms, CLS <=0.1; distinguish lab measurements from field data.

## Verification and delivery
Build shared shell, flagship homepage, five products, internal pages, integrations, responsive/SEO/accessibility hardening, browser QA and visual refinement. Validate widths 320,375,390,430,768,1024,1280,1440,1920. Capture actual screenshots of full homepage, all menus, product heroes, key internal pages, forms and mobile. Test routes, assets, broken links, keyboard/focus, responsive overflow, forms, API outcomes, builds, lint, types and regressions. Record PASS/FAIL/NOT RUN and exact blockers. Deliver code, route map, tokens/components, asset map, feature availability, integration evidence, screenshots, performance, deployment instructions and commit references. No unauthorized deployment. Do not stop at planning.
