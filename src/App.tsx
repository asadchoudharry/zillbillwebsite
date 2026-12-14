import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { SiteLayout } from '@/components/SiteLayout';
import HomePage from '@/pages/HomePage';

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

function RouteLoadingFallback() {
  return (
    <div className="zb-container py-24 flex items-center justify-center">
      <div className="text-sm text-[#64748B]">Loading page...</div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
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
    </BrowserRouter>
  );
}
