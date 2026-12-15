export interface TenantMutationShape {
  slug: string;
  tenant_status: string;
  subscription_status: string;
}

export interface ConfirmedTenantMutation<T extends TenantMutationShape> {
  tenant: T;
  confirmed: true;
}

export function isConfirmedTenantMutation<T extends TenantMutationShape>(
  value: unknown,
  slug: string,
  expectedTenantStatus: string,
  expectedSubscriptionStatus?: string,
): value is ConfirmedTenantMutation<T> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const envelope = value as Record<string, unknown>;
  if (envelope.confirmed !== true || !envelope.tenant ||
      typeof envelope.tenant !== 'object' || Array.isArray(envelope.tenant)) return false;
  const tenant = envelope.tenant as Record<string, unknown>;
  return tenant.slug === slug &&
    tenant.tenant_status === expectedTenantStatus &&
    (expectedSubscriptionStatus === undefined || tenant.subscription_status === expectedSubscriptionStatus);
}
