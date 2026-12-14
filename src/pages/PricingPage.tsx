import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, Check } from 'lucide-react';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { FAQAccordion } from '@/components/FAQAccordion';
import {
  ALL_MODULES,
  ENTERPRISE_MODULES,
  INTEGRATION_PLUGINS,
  MODULE_NAME_MAP,
  OPERATIONAL_MODULES,
  PRICING_TIERS,
} from '@/data/modules';

const PRICING_FAQS = [
  {
    question: 'How is Zill Bill pricing tailored to our restaurant?',
    answer:
      'Pricing is structured transparently around your active branch count, kitchen screens or stations, and the specific Operqon modules you enable. Request a quote to receive a clear commercial proposal matched to your exact setup.',
  },
  {
    question: 'Can we start with Core POS and add modules later without switching plans?',
    answer:
      'Yes. Zill Bill is built around a modular Core + À La Carte architecture. You can begin with counter POS and activate operational suites (like Kitchen Display, Dine-In Floor, or Recipe Inventory) or integrations inside Operqon whenever your venue is ready.',
  },
  {
    question: 'How does licensing work across multiple branches or kitchen screens?',
    answer:
      'Modules follow clear, predictable unit rules—flat monthly per branch for floor or recipe suites, per screen for KDS or digital menu boards, per till or branch for fiscal connectors, and per active employee tier for payroll.',
  },
  {
    question: 'Do we pay extra for third-party gateway or WhatsApp usage?',
    answer:
      'External integrations like JazzCash, Easypaisa, PRA, and Sendqon WhatsApp connect directly to your own merchant or messaging accounts, so your provider usage fees stay transparently between you and your provider.',
  },
];

export default function PricingPage() {
  const [selectedTier, setSelectedTier] = useState<string>('Growth');
  const [selectedCodes, setSelectedCodes] = useState<string[]>(['M-01', 'M-02', 'P-01']);

  const toggleModule = (code: string) => {
    setSelectedCodes((prev) =>
      prev.includes(code) ? prev.filter((item) => item !== code) : [...prev, code]
    );
  };

  const dependencyNotices = useMemo(() => {
    const notices: string[] = [];
    if ((selectedCodes.includes('E-01') || selectedCodes.includes('M-14')) && !selectedCodes.includes('P-07')) {
      notices.push('Customer Feedback Interceptor and WhatsApp AI Order Bot require Sendqon WhatsApp & SMS.');
    }
    if (
      (selectedCodes.includes('M-09') || selectedCodes.includes('M-11')) &&
      !selectedCodes.some((c) => ['P-04', 'P-05', 'P-06'].includes(c))
    ) {
      notices.push('QR Self-Checkout and Branded Direct Storefront pair best with a payment connector (JazzCash, Easypaisa, or Raast/PayFast).');
    }
    if (selectedCodes.includes('M-03') && !selectedCodes.includes('M-02')) {
      notices.push('Advanced Check Splitting pairs best with Dine-In Floor, Tables & Reservations.');
    }
    return notices;
  }, [selectedCodes]);

  const selectedNames = selectedCodes.map((c) => MODULE_NAME_MAP[c] || c);

  const quoteHref = `/book-demo?type=pricing&tier=${encodeURIComponent(selectedTier)}&modules=${encodeURIComponent(
    selectedNames.join(',')
  )}`;

  const selectableGroups = [
    { title: 'Operational Modules', items: OPERATIONAL_MODULES },
    { title: 'Fiscal, Payment & Messaging Integrations', items: INTEGRATION_PLUGINS },
    { title: 'Enterprise & Multi-Branch Extensions', items: ENTERPRISE_MODULES },
  ];

  return (
    <div>
      {/* Hero */}
      <section className="pt-10 pb-12 lg:pt-14 lg:pb-16 zb-hero-backdrop">
        <div className="zb-container">
          <Breadcrumbs currentPath="/pricing" />
          <div className="max-w-3xl space-y-5">
            <p className="text-xs font-medium text-[#64748B]">Modular Packaging · Request Tailored Pricing</p>
            <h1 className="text-page-display text-[#101820]">
              Pay only for the operating surfaces your restaurant actually uses.
            </h1>
            <p className="text-base sm:text-lg text-[#475569] leading-relaxed">
              Choose a pre-configured bundle (Starter, Growth, Scale), build an À La Carte modular stack on Zill Bill Core, or scope an Enterprise multi-branch agreement tailored to your branches and stations.
            </p>
          </div>
        </div>
      </section>

      {/* Five Package Tiers */}
      <section className="pb-16 lg:pb-24 bg-[#F7F8F3]">
        <div className="zb-container grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {PRICING_TIERS.map((tier) => {
            const isHighlighted = Boolean(tier.highlighted);
            return (
              <article
                key={tier.id}
                className={`zb-card-lift rounded-2xl p-7 flex flex-col justify-between gap-6 border ${
                  isHighlighted
                    ? 'dark-surface bg-[#101820] text-white border-[#101820]'
                    : 'bg-white text-[#101820] border-[#101820]/12'
                }`}
              >
                <div className="space-y-4">
                  <div>
                    <p className={`text-xs font-medium ${isHighlighted ? 'text-[#C8F546]' : 'text-[#64748B]'}`}>
                      {tier.subtitle}
                    </p>
                    <h2 className={`text-2xl font-bold mt-1 ${isHighlighted ? 'text-white' : 'text-[#101820]'}`}>
                      {tier.name}
                    </h2>
                    <p className={`text-sm mt-2 leading-relaxed ${isHighlighted ? 'text-slate-300' : 'text-[#475569]'}`}>
                      {tier.targetAudience}
                    </p>
                  </div>

                  <div className={`py-4 border-y ${isHighlighted ? 'border-white/12' : 'border-[#101820]/10'}`}>
                    <div className="text-lg font-bold">Request Pricing</div>
                    <p className={`text-xs mt-1 ${isHighlighted ? 'text-slate-400' : 'text-[#64748B]'}`}>
                      {tier.commercialNote}
                    </p>
                  </div>

                  <ul className="space-y-2.5 text-sm">
                    {tier.includedSummary.map((line) => (
                      <li key={line} className="flex items-start gap-2.5">
                        <Check
                          className={`w-4 h-4 shrink-0 mt-0.5 ${isHighlighted ? 'text-[#C8F546]' : 'text-[#059669]'}`}
                          aria-hidden="true"
                        />
                        <span className={isHighlighted ? 'text-slate-200' : 'text-[#101820]'}>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2.5">
                  <Link
                    to={
                      tier.id === 'alacarte'
                        ? '#module-selector'
                        : `/book-demo?type=pricing&tier=${encodeURIComponent(tier.name)}`
                    }
                    onClick={() => setSelectedTier(tier.name)}
                    className={`w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold rounded-lg transition-colors ${
                      isHighlighted
                        ? 'bg-[#C8F546] text-[#101820] hover:bg-[#D4FA63]'
                        : 'bg-[#101820] text-white hover:bg-[#1e2c3a]'
                    }`}
                  >
                    <span>{tier.ctaLabel}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Interactive Operqon Module Selector */}
      <section id="module-selector" className="zb-section bg-white border-t border-[#101820]/8">
        <div className="zb-container grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-8 space-y-10">
            <div className="space-y-3">
              <p className="text-xs font-medium text-[#64748B]">Interactive Quote Configurator</p>
              <h2 className="text-section-display text-[#101820]">
                Select the exact modules you want included in your pricing quote.
              </h2>
              <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                Core POS, Shifts, Blind Close-Z, and Double-Entry Accounting are always included. Toggle any optional operational modules, regional integrations, or enterprise extensions below.
              </p>
            </div>

            {selectableGroups.map((group) => (
              <div key={group.title} className="space-y-4">
                <h3 className="text-lg font-bold text-[#101820]">{group.title}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {group.items.map((mod) => {
                    const checked = selectedCodes.includes(mod.code);
                    return (
                      <button
                        key={mod.code}
                        type="button"
                        aria-pressed={checked}
                        onClick={() => toggleModule(mod.code)}
                        className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                          checked
                            ? 'bg-[#101820] text-white border-[#101820]'
                            : 'bg-[#F7F8F3] text-[#101820] border-[#101820]/10 hover:border-[#101820]/30'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="text-sm font-semibold">{mod.name}</div>
                          <span
                            className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border ${
                              checked
                                ? 'bg-[#C8F546] text-[#101820] border-[#C8F546]'
                                : 'bg-white text-transparent border-[#101820]/20'
                            }`}
                            aria-hidden="true"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </span>
                        </div>
                        <div className={`text-xs mt-1.5 ${checked ? 'text-slate-300' : 'text-[#64748B]'}`}>
                          {mod.billingUnit}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Sticky Quote Summary Panel */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 rounded-2xl bg-[#F7F8F3] border border-[#101820]/12 p-6 space-y-5">
            <div>
              <p className="text-xs font-medium text-[#64748B]">Your Commercial Scope</p>
              <h3 className="text-xl font-bold text-[#101820] mt-1">Custom Quote Summary</h3>
            </div>

            <div>
              <label htmlFor="tier-select" className="block text-xs font-medium text-[#101820] mb-1.5">
                Preferred base package
              </label>
              <select
                id="tier-select"
                value={selectedTier}
                onChange={(e) => setSelectedTier(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#101820]/18 rounded-lg"
              >
                {PRICING_TIERS.map((t) => (
                  <option key={t.id} value={t.name}>
                    {t.name} — {t.subtitle}
                  </option>
                ))}
              </select>
            </div>

            <div className="pt-3 border-t border-[#101820]/10 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-[#101820]">
                <span>Selected add-on modules</span>
                <span className="font-mono-tabular">{selectedCodes.length}</span>
              </div>
              {selectedCodes.length === 0 ? (
                <p className="text-xs text-[#64748B]">Core POS base configuration only.</p>
              ) : (
                <ul className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                  {selectedCodes.map((code) => {
                    const mod = ALL_MODULES.find((m) => m.code === code);
                    return (
                      <li key={code} className="flex items-center justify-between gap-2 text-xs text-[#101820]">
                        <span className="truncate font-medium">{mod?.name}</span>
                        <button
                          type="button"
                          onClick={() => toggleModule(code)}
                          className="text-[#64748B] hover:text-[#101820] shrink-0 cursor-pointer"
                        >
                          Remove
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {dependencyNotices.length > 0 && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 space-y-1.5 text-xs">
                <div className="flex items-center gap-1.5 font-semibold">
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Recommended Pairing</span>
                </div>
                {dependencyNotices.map((note) => (
                  <p key={note} className="leading-relaxed">
                    {note}
                  </p>
                ))}
              </div>
            )}

            <Link
              to={quoteHref}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 text-sm font-semibold text-[#101820] bg-[#C8F546] hover:bg-[#D4FA63] rounded-lg border border-[#101820]/15 transition-colors"
            >
              <span>Request Pricing for This Stack</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>

            <p className="text-[11px] text-[#64748B] leading-relaxed">
              Your selected package and modules carry directly into our commercial inquiry form—no duplicate typing required.
            </p>
          </aside>
        </div>
      </section>

      {/* Pricing FAQs */}
      <section className="zb-section bg-[#F7F8F3] border-t border-[#101820]/8">
        <div className="zb-container grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-4 space-y-3">
            <p className="text-xs font-medium text-[#64748B]">Commercial Questions</p>
            <h2 className="text-section-display text-[#101820]">Licensing & rollout clarity.</h2>
          </div>
          <div className="lg:col-span-8">
            <FAQAccordion items={PRICING_FAQS} />
          </div>
        </div>
      </section>
    </div>
  );
}
