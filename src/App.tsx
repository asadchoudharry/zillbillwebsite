import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { SiteLayout } from '@/components/SiteLayout';
import { FeedbackProvider } from '@/components/ui/FeedbackProvider';
import { PreviewModeBar } from '@/components/ui/PreviewModeBar';
import { AuthProvider } from '@/context/AuthContext';
import { useHostContext } from '@/lib/host';
import HomePage from '@/pages/HomePage';

/* ── Marketing Website Pages (zillbill.com / www.zillbill.com) ── */
const PlatformPage = lazy(() => import('@/pages/PlatformPage'));
const ProductsOverviewPage = lazy(() => import('@/pages/ProductsOverviewPage'));
const PosProductPage = lazy(() => import('@/pages/products/PosProductPage'));
const ConnectProductPage = lazy(() => import('@/pages/products/ConnectProductPage'));
const PayProductPage = lazy(() => import('@/pages/products/PayProductPage'));
const KitchenProductPage = lazy(() => import('@/pages/products/KitchenProductPage'));
const InsightsProductPage = lazy(() => import('@/pages/products/InsightsProductPage'));
const HowItWorksPage = lazy(() => import('@/pages/HowItWorksPage'));
const ModulesPage = lazy(() => import('@/pages/ModulesPage'));
const PricingPage = lazy(() => import('@/pages/PricingPage'));
const IntegrationsPage = lazy(() => import('@/pages/IntegrationsPage'));
const HardwarePage = lazy(() => import('@/pages/HardwarePage'));
const EnterprisePage = lazy(() => import('@/pages/EnterprisePage'));
const SolutionsOverviewPage = lazy(() => import('@/pages/SolutionsOverviewPage'));
const SolutionDetailPage = lazy(() => import('@/pages/SolutionDetailPage'));
const ResourcesPage = lazy(() => import('@/pages/ResourcesPage'));
const ProductToursPage = lazy(() => import('@/pages/ProductToursPage'));
const LiveSandboxPage = lazy(() => import('@/pages/LiveSandboxPage'));
const HelpCenterPage = lazy(() => import('@/pages/HelpCenterPage'));
const WhatsNewPage = lazy(() => import('@/pages/WhatsNewPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

const AboutPage = lazy(() => import('@/pages/CompanyPages').then((m) => ({ default: m.AboutPage })));
const BookDemoPage = lazy(() => import('@/pages/CompanyPages').then((m) => ({ default: m.BookDemoPage })));
const ContactPage = lazy(() => import('@/pages/CompanyPages').then((m) => ({ default: m.ContactPage })));
const PartnersPage = lazy(() => import('@/pages/CompanyPages').then((m) => ({ default: m.PartnersPage })));
const SupportPage = lazy(() => import('@/pages/CompanyPages').then((m) => ({ default: m.SupportPage })));
const PrivacyPage = lazy(() => import('@/pages/CompanyPages').then((m) => ({ default: m.PrivacyPage })));
const TermsPage = lazy(() => import('@/pages/CompanyPages').then((m) => ({ default: m.TermsPage })));
const WorkspacePortalPage = lazy(() =>
  import('@/pages/CompanyPages').then((m) => ({ default: m.WorkspacePortalPage }))
);

/* ── App Host Pages (app.zillbill.com: Auth Callback, Onboarding, Customer Dashboard, Super Admin) ── */
const AuthCallbackPage = lazy(() =>
  import('@/pages/app/AuthCallbackPage').then((m) => ({ default: m.AuthCallbackPage }))
);
const OnboardingPage = lazy(() =>
  import('@/pages/app/OnboardingPage').then((m) => ({ default: m.OnboardingPage }))
);
const CustomerDashboardPage = lazy(() =>
  import('@/pages/app/CustomerDashboardPage').then((m) => ({ default: m.CustomerDashboardPage }))
);
const AdminOverviewPage = lazy(() =>
  import('@/pages/admin/AdminOverviewPage').then((m) => ({ default: m.AdminOverviewPage }))
);
const AdminTenantsPage = lazy(() =>
  import('@/pages/admin/AdminTenantsPage').then((m) => ({ default: m.AdminTenantsPage }))
);
const AdminInvoicesPage = lazy(() =>
  import('@/pages/admin/AdminInvoicesPage').then((m) => ({ default: m.AdminInvoicesPage }))
);
const AdminDemoRequestsPage = lazy(() =>
  import('@/pages/admin/AdminDemoRequestsPage').then((m) => ({ default: m.AdminDemoRequestsPage }))
);
const AdminPlansPage = lazy(() =>
  import('@/pages/admin/AdminPlansPage').then((m) => ({ default: m.AdminPlansPage }))
);

/* ── Tenant Subdomain Launcher (<slug>.zillbill.com) ── */
const TenantHostRouter = lazy(() =>
  import('@/pages/tenant/TenantHostRouter').then((m) => ({ default: m.TenantHostRouter }))
);

function RouteLoadingFallback() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-8">
      <div className="text-sm text-[#64748B]">Loading Zill Bill…</div>
    </div>
  );
}

function HostRouter() {
  const host = useHostContext();

  if (host.kind === 'app') {
    return (
      <Suspense fallback={<RouteLoadingFallback />}>
        <Routes>
          <Route path="/" element={<AuthCallbackPage />} />
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route path="/dashboard" element={<CustomerDashboardPage />} />
          <Route path="/admin" element={<AdminOverviewPage />} />
          <Route path="/admin/tenants" element={<AdminTenantsPage />} />
          <Route path="/admin/invoices" element={<AdminInvoicesPage />} />
          <Route path="/admin/demo-requests" element={<AdminDemoRequestsPage />} />
          <Route path="/admin/plans" element={<AdminPlansPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    );
  }

  if (host.kind === 'tenant') {
    return (
      <Suspense fallback={<RouteLoadingFallback />}>
        <TenantHostRouter slug={host.tenantSlug || 'rektrs'} />
      </Suspense>
    );
  }

  return (
    <SiteLayout>
      <Suspense fallback={<RouteLoadingFallback />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/platform" element={<PlatformPage />} />
          <Route path="/products" element={<ProductsOverviewPage />} />
          <Route path="/products/pos" element={<PosProductPage />} />
          <Route path="/products/connect" element={<ConnectProductPage />} />
          <Route path="/products/pay" element={<PayProductPage />} />
          <Route path="/products/kitchen" element={<KitchenProductPage />} />
          <Route path="/products/insights" element={<InsightsProductPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/modules" element={<ModulesPage />} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/integrations" element={<IntegrationsPage />} />
          <Route path="/hardware" element={<HardwarePage />} />
          <Route path="/enterprise" element={<EnterprisePage />} />
          <Route path="/solutions" element={<SolutionsOverviewPage />} />
          <Route path="/solutions/:slug" element={<SolutionDetailPage />} />
          <Route path="/resources" element={<ResourcesPage />} />
          <Route path="/product-tours" element={<ProductToursPage />} />
          <Route path="/live-sandbox" element={<LiveSandboxPage />} />
          <Route path="/help" element={<HelpCenterPage />} />
          <Route path="/whats-new" element={<WhatsNewPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/book-demo" element={<BookDemoPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/partners" element={<PartnersPage />} />
          <Route path="/support" element={<SupportPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/login" element={<WorkspacePortalPage mode="login" />} />
          <Route path="/get-started" element={<WorkspacePortalPage mode="get-started" />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </SiteLayout>
  );
}

export default function App() {
  return (
    <FeedbackProvider>
      <AuthProvider>
        <BrowserRouter>
          <PreviewModeBar />
          <HostRouter />
        </BrowserRouter>
      </AuthProvider>
    </FeedbackProvider>
  );
}
