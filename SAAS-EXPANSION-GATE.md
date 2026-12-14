# Zill Bill SaaS dashboard expansion (NOT READY)

Base website own-login head 4382a118fe1825691b02e6164676ca1e8353f8fd. Paired engine candidate 05e7adae94a4c9027977ece0ac1454588daf897b, branch chatgpt/saas-dashboard-expansion.

Added real customer invoice history with paging and paid/unpaid/void filters, confirmed paid invoice history (not gateway transactions), higher-plan request tracking and withdrawal, master review/decline section, workspace settings/account security summary and same-tenant link checks. New features call engine endpoints, do not fake success in preview. Existing setup values clearly distinguished from live POS. Existing role links preserved; no new POS or alternative database.

BLOCKED: native POS SSO and tenant provisioning/membership mapping require original production repository and supported identity contract. Original repo not identified from authorized GitHub list; restu is explicitly excluded because it replaces POS. No POS changes, no new POS login bypass, no deployment. Operational configuration, staff role/PIN and branch mutations remain with existing POS. Actual upgrade activation/proration/payment entitlement policy remains unratified; no automatic charges or activation. Owner profile editing and active-device management are specified but not implemented in this slice.

Gate: frontend npm build/type/browser NOT RUN (local GitHub DNS unavailable). Test source added for tenant link validation. Muse must verify both final branch heads, all owner auth gate regressions, original POS tenant binding/role tests and account/demo preservation. Do not deploy incomplete integration.
