# Zill Bill hosted identity — candidate only

Engine dependency: asadchoudharry/zillbill-engine chatgpt/own-login-system, gate-base b0f57f6, first recovery candidate ff492370. Website baseline bc88a8c1.

Scope: existing Zill Bill marketing shell, hosted identity, onboarding, customer/admin dashboard and account settings only. Existing tenant dashboard surface links and original restaurant POS runtime remain unchanged. No fork, no replacement, no changes to pos.rektrs.com or Operqon/Rektrs Keycloak. No Google button or flow.

Gate: NOT READY. Website build/type checks, browser cross-host cookie/role-link checks, SMTP delivery, Turnstile live verification, existing owner and demo regression, actual restaurant runtime and no-redirect proof are not executed in this connector session. Do not deploy either repository before Muse verifies both exact branch heads and accepts the integration together. No deployment in this commit.
