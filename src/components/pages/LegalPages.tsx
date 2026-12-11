import React, { useState, useEffect } from 'react';
import {
  FileText,
  ShieldCheck,
  Cookie,
  ArrowLeft,
  CheckCircle2,
  Lock,
  Globe2,
  Mail,
  SlidersHorizontal
} from 'lucide-react';
import { useApp, ViewType } from '../../context/AppContext';
import { COOKIE_NAMES } from '../../utils/cookies';

type LegalTab = 'terms' | 'privacy' | 'cookies';

const LAST_UPDATED = 'December 4, 2026';

interface LegalLayoutProps {
  activeTab: LegalTab;
  badge: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

const LegalPageLayout: React.FC<LegalLayoutProps> = ({
  activeTab,
  badge,
  title,
  subtitle,
  children,
}) => {
  const { setCurrentView } = useApp();

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    view: ViewType
  ) => {
    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
      e.preventDefault();
      setCurrentView(view);
    }
  };

  const tabs: Array<{ id: LegalTab; href: string; label: string; icon: React.ReactNode }> = [
    {
      id: 'terms',
      href: '/terms',
      label: 'Terms of Service',
      icon: <FileText className="w-4 h-4" />,
    },
    {
      id: 'privacy',
      href: '/privacy',
      label: 'Privacy Policy',
      icon: <ShieldCheck className="w-4 h-4" />,
    },
    {
      id: 'cookies',
      href: '/cookies',
      label: 'Cookie Policy',
      icon: <Cookie className="w-4 h-4" />,
    },
  ];

  return (
    <div className="animate-in fade-in duration-200">
      {/* Hero Section */}
      <section className="bg-forest-950 text-white border-b border-forest-900">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14">
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, 'home')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 hover:text-white transition mb-5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Eco-Sphere</span>
          </a>

          <div className="max-w-3xl space-y-3">
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-emerald-300 bg-white/10 px-3 py-1 rounded-full border border-white/15">
              {badge}
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-white">
              {title}
            </h1>
            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
              {subtitle}
            </p>
            <p className="text-[11px] text-emerald-300/90 font-medium pt-1">
              Last updated: {LAST_UPDATED} • Applies to the Eco-Sphere website
            </p>
          </div>
        </div>
      </section>

      {/* Policy Navigation Tabs */}
      <div className="bg-white border-b border-stone-200 sticky top-[104px] sm:top-[108px] z-30">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav aria-label="Legal policies" className="flex items-center gap-2 overflow-x-auto py-3">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <a
                  key={tab.id}
                  href={tab.href}
                  onClick={(e) => handleLinkClick(e, tab.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition border ${
                    isActive
                      ? 'bg-forest-900 text-white border-forest-900 shadow-sm'
                      : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-emerald-50 hover:text-emerald-900 hover:border-emerald-200'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </a>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-6">
        {children}

        {/* Shared Legal Contact Card */}
        <div className="bg-emerald-50/80 rounded-2xl p-6 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-serif text-lg font-bold text-forest-950 flex items-center gap-2">
              <Mail className="w-4 h-4 text-emerald-700" />
              <span>Questions about our policies?</span>
            </h2>
            <p className="text-xs text-emerald-900/90 leading-relaxed">
              Reach our privacy and compliance team anytime at{' '}
              <strong className="font-semibold">support@ecosphere-market.com</strong> or via our Contact page.
            </p>
          </div>
          <a
            href="/contact"
            onClick={(e) => handleLinkClick(e, 'contact')}
            className="inline-flex items-center justify-center bg-forest-900 hover:bg-forest-800 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition shrink-0"
          >
            Contact Eco-Sphere
          </a>
        </div>
      </section>
    </div>
  );
};

export const TermsOfServicePage: React.FC = () => {
  const { setCurrentView } = useApp();

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    view: ViewType
  ) => {
    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
      e.preventDefault();
      setCurrentView(view);
    }
  };

  return (
    <LegalPageLayout
      activeTab="terms"
      badge="Legal Agreement"
      title="Terms of Service"
      subtitle="These Terms of Service govern your access to and use of the Eco-Sphere website, marketplace catalog, accounts, and sustainable worldwide checkout."
    >
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200 shadow-sm space-y-8 text-sm text-stone-700 leading-relaxed">
        <div className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-forest-950">1. Acceptance of Terms</h2>
          <p>
            By accessing or using the Eco-Sphere website (&ldquo;Eco-Sphere&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;),
            creating an account, or placing an order, you agree to be bound by these Terms of Service as well as our{' '}
            <a
              href="/privacy"
              onClick={(e) => handleLinkClick(e, 'privacy')}
              className="text-emerald-800 font-semibold underline hover:text-emerald-600"
            >
              Privacy Policy
            </a>{' '}
            and{' '}
            <a
              href="/cookies"
              onClick={(e) => handleLinkClick(e, 'cookies')}
              className="text-emerald-800 font-semibold underline hover:text-emerald-600"
            >
              Cookie Policy
            </a>
            . If you do not agree with these terms, please refrain from using the website.
          </p>
        </div>

        <div className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-forest-950">2. Verified Eco-Marketplace Role</h2>
          <p>
            Eco-Sphere operates a curated online marketplace connecting customers worldwide with independently audited sustainable
            brands and artisans. Each listed company undergoes sustainability vetting (such as B-Corp, GOTS, Certified Organic,
            Cradle to Cradle, or zero-waste packaging audits). When you order items from multiple eco-makers in a single checkout,
            your order is split into vendor sub-orders so each brand fulfills and dispatches its products directly in plastic-free packaging.
          </p>
        </div>

        <div className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-forest-950">3. Accounts &amp; Email Verification</h2>
          <ul className="list-disc pl-5 space-y-1.5 text-stone-600">
            <li>You must provide accurate, up-to-date information when registering an Eco-Sphere account.</li>
            <li>Account activation and sign-in security rely on email verification links that expire after a short security window.</li>
            <li>You are responsible for safeguarding your account password and notifying us immediately of any unauthorized access.</li>
            <li>We reserve the right to suspend or terminate accounts that violate these Terms or engage in fraudulent activity.</li>
          </ul>
        </div>

        <div className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-forest-950">4. Pricing, Currencies &amp; Payments</h2>
          <p>
            Product prices on Eco-Sphere may be displayed in your chosen currency (USD, EUR, GBP, CAD, AUD, or JPY) for convenience.
            Final payment processing is handled securely through our payment provider (Stripe). Shipping calculations, carbon-offset
            fees (where applicable), and order totals are shown transparently prior to purchase confirmation.
          </p>
        </div>

        <div className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-forest-950">5. Worldwide Green Shipping &amp; Returns</h2>
          <p>
            Delivery timelines vary by destination country and individual maker dispatch times. International shipments may be subject
            to local customs duties or import taxes in the destination jurisdiction. If an item arrives damaged or does not match its
            verified listing, please contact us within 30 days of delivery via our{' '}
            <a
              href="/contact"
              onClick={(e) => handleLinkClick(e, 'contact')}
              className="text-emerald-800 font-semibold underline hover:text-emerald-600"
            >
              Contact Us
            </a>{' '}
            page so we can coordinate a replacement or refund with the eco-maker.
          </p>
        </div>

        <div className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-forest-950">6. Intellectual Property &amp; Acceptable Use</h2>
          <p>
            All Eco-Sphere branding, site design, editorial sustainability audits, and original content belong to EcoSphere Inc.
            or its partner brands. You agree not to scrape, copy, disrupt, or misuse the website or attempt unauthorized access to
            any part of our platform.
          </p>
        </div>

        <div className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-forest-950">7. Limitation of Liability &amp; Updates</h2>
          <p>
            To the fullest extent permitted by law, EcoSphere Inc. is not liable for indirect, incidental, or consequential damages
            arising from your use of the website. We may update these Terms from time to time; the &ldquo;Last updated&rdquo; date
            at the top reflects the latest revision. Continued use of the website constitutes acceptance of the updated Terms.
          </p>
        </div>
      </div>
    </LegalPageLayout>
  );
};

export const PrivacyPolicyPage: React.FC = () => {
  const { setCurrentView, setIsCookieSettingsOpen } = useApp();

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    view: ViewType
  ) => {
    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
      e.preventDefault();
      setCurrentView(view);
    }
  };

  return (
    <LegalPageLayout
      activeTab="privacy"
      badge="Data Protection"
      title="Privacy Policy"
      subtitle="How Eco-Sphere collects, uses, protects, and gives you control over your personal information when you browse and shop on our website."
    >
      {/* Quick Highlights Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm space-y-1.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
            <Lock className="w-4 h-4" />
          </div>
          <h2 className="font-serif text-base font-bold text-forest-950">No Data Selling</h2>
          <p className="text-xs text-stone-600 leading-relaxed">
            We never sell or rent your personal data to third-party advertisers or data brokers.
          </p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm space-y-1.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <h2 className="font-serif text-base font-bold text-forest-950">Secure Payments</h2>
          <p className="text-xs text-stone-600 leading-relaxed">
            Card payments are encrypted and processed directly by Stripe; we never store raw card numbers.
          </p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm space-y-1.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
            <Globe2 className="w-4 h-4" />
          </div>
          <h2 className="font-serif text-base font-bold text-forest-950">Your Privacy Rights</h2>
          <p className="text-xs text-stone-600 leading-relaxed">
            You can manage cookies, update your account, or request data deletion at any time.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200 shadow-sm space-y-8 text-sm text-stone-700 leading-relaxed">
        <div className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-forest-950">1. Information We Collect</h2>
          <p>When you use the Eco-Sphere website, we collect only the information needed to deliver a reliable, sustainable shopping experience:</p>
          <ul className="list-disc pl-5 space-y-1.5 text-stone-600">
            <li>
              <strong>Account Information:</strong> Your name, email address, country, and encrypted authentication credentials when you sign up or sign in.
            </li>
            <li>
              <strong>Order &amp; Shipping Information:</strong> Delivery address, destination country, selected eco-packaging option, and order/sub-order history.
            </li>
            <li>
              <strong>Support &amp; Newsletter Communications:</strong> Messages you send through our Contact form or your email address if you subscribe to eco-maker updates.
            </li>
            <li>
              <strong>Cookies &amp; Browser Preferences:</strong> Strictly necessary consent cookies and, with your permission, functional preference cookies (currency and destination country) and anonymous site analytics. Learn more in our{' '}
              <a
                href="/cookies"
                onClick={(e) => handleLinkClick(e, 'cookies')}
                className="text-emerald-800 font-semibold underline hover:text-emerald-600"
              >
                Cookie Policy
              </a>
              .
            </li>
          </ul>
        </div>

        <div className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-forest-950">2. How We Use Your Information</h2>
          <ul className="list-disc pl-5 space-y-1.5 text-stone-600">
            <li>Authenticate your account, send email verification links, and process password resets.</li>
            <li>Process orders, coordinate direct plastic-free fulfillment with verified eco-makers, and calculate carbon-neutral shipping.</li>
            <li>Remember your preferred currency, destination country, and bag items across visits (based on your cookie choices).</li>
            <li>Respond to customer support requests and prevent fraud or unauthorized marketplace activity.</li>
          </ul>
        </div>

        <div className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-forest-950">3. How We Share Information</h2>
          <p>
            We share only the minimum data required with trusted partners to complete your order:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-stone-600">
            <li><strong>Verified Eco-Makers:</strong> Receive your shipping details solely to fulfill their specific sub-order.</li>
            <li><strong>Payment Processing:</strong> Stripe processes payment transactions securely under PCI-DSS standards.</li>
            <li><strong>Green Logistics Carriers:</strong> Shipping carriers receive delivery details to transport and carbon-offset your parcel.</li>
          </ul>
        </div>

        <div className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-forest-950">4. Cookies &amp; Tracking Controls</h2>
          <p>
            You are always in control of non-essential website cookies. You can review every cookie we use in our{' '}
            <a
              href="/cookies"
              onClick={(e) => handleLinkClick(e, 'cookies')}
              className="text-emerald-800 font-semibold underline hover:text-emerald-600"
            >
              Cookie Policy
            </a>{' '}
            or update your choices immediately:
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setIsCookieSettingsOpen(true)}
              className="inline-flex items-center gap-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 font-semibold text-xs px-4 py-2.5 rounded-xl transition"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Manage Cookie Preferences</span>
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-forest-950">5. Data Retention &amp; Your Rights (GDPR / CCPA)</h2>
          <p>
            We retain account and order records only as long as necessary to provide our services and meet legal or tax obligations.
            Depending on your region, you have the right to access, correct, export, or request deletion of your personal data, and
            to withdraw consent for non-essential cookies at any time. Contact{' '}
            <strong className="font-semibold text-forest-950">support@ecosphere-market.com</strong> to exercise any privacy right.
          </p>
        </div>

        <div className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-forest-950">6. Related Policies</h2>
          <p>
            Please also review our{' '}
            <a
              href="/terms"
              onClick={(e) => handleLinkClick(e, 'terms')}
              className="text-emerald-800 font-semibold underline hover:text-emerald-600"
            >
              Terms of Service
            </a>{' '}
            and{' '}
            <a
              href="/cookies"
              onClick={(e) => handleLinkClick(e, 'cookies')}
              className="text-emerald-800 font-semibold underline hover:text-emerald-600"
            >
              Cookie Policy
            </a>
            .
          </p>
        </div>
      </div>
    </LegalPageLayout>
  );
};

export const CookiePolicyPage: React.FC = () => {
  const {
    cookieConsent,
    acceptAllCookies,
    acceptEssentialCookies,
    saveCustomCookiePreferences,
    setCurrentView,
  } = useApp();

  const [functionalEnabled, setFunctionalEnabled] = useState<boolean>(
    cookieConsent ? cookieConsent.functional : true
  );
  const [analyticsEnabled, setAnalyticsEnabled] = useState<boolean>(
    cookieConsent ? cookieConsent.analytics : false
  );

  useEffect(() => {
    if (cookieConsent) {
      setFunctionalEnabled(cookieConsent.functional);
      setAnalyticsEnabled(cookieConsent.analytics);
    }
  }, [cookieConsent]);

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    view: ViewType
  ) => {
    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
      e.preventDefault();
      setCurrentView(view);
    }
  };

  const cookiesList = [
    {
      name: COOKIE_NAMES.CONSENT,
      category: 'Strictly Necessary',
      purpose: 'Stores your cookie consent choices so the banner remembers your decision.',
      duration: '180 days',
    },
    {
      name: COOKIE_NAMES.CURRENCY,
      category: 'Functional',
      purpose: 'Remembers your selected display currency (e.g., USD, EUR, GBP) between visits.',
      duration: '180 days',
    },
    {
      name: COOKIE_NAMES.DESTINATION,
      category: 'Functional',
      purpose: 'Remembers your chosen worldwide shipping destination country for carbon-neutral delivery estimates.',
      duration: '180 days',
    },
    {
      name: COOKIE_NAMES.ANALYTICS_SESSION,
      category: 'Analytics',
      purpose: 'Anonymous storefront session marker used to understand site performance without personally identifying you.',
      duration: '30 days',
    },
  ];

  return (
    <LegalPageLayout
      activeTab="cookies"
      badge="Cookie Transparency"
      title="Cookie Policy"
      subtitle="Understand how the Eco-Sphere website uses browser cookies and manage your preferences at any time."
    >
      {/* Interactive Cookie Preference Manager */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-emerald-200 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-4">
          <div>
            <h2 className="font-serif text-xl font-bold text-forest-950 flex items-center gap-2">
              <Cookie className="w-5 h-5 text-emerald-700" />
              <span>Your Cookie Preferences</span>
            </h2>
            <p className="text-xs text-stone-500 mt-1">
              {cookieConsent
                ? `Last saved on ${new Date(cookieConsent.updatedAt).toLocaleString()}.`
                : 'You have not saved a cookie preference yet. Choose your settings below.'}
            </p>
          </div>
          {cookieConsent && (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 self-start sm:self-center">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Preferences Active
            </span>
          )}
        </div>

        <div className="space-y-3">
          {/* Essential */}
          <div className="flex items-start justify-between gap-4 p-4 rounded-2xl bg-stone-50 border border-stone-200">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-forest-950">Strictly Necessary Cookies</span>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900">
                  Always Active
                </span>
              </div>
              <p className="text-xs text-stone-600 leading-relaxed">
                Required for core website operation, security, and remembering your cookie consent selection. These cannot be turned off.
              </p>
            </div>
            <div className="shrink-0 pt-1">
              <span className="inline-flex h-6 w-11 items-center justify-end rounded-full bg-emerald-700 px-1 opacity-75 cursor-not-allowed">
                <span className="h-4 w-4 rounded-full bg-white shadow" />
              </span>
            </div>
          </div>

          {/* Functional */}
          <div className="flex items-start justify-between gap-4 p-4 rounded-2xl bg-white border border-stone-200">
            <div className="space-y-1">
              <div className="text-sm font-bold text-forest-950">Functional &amp; Preference Cookies</div>
              <p className="text-xs text-stone-600 leading-relaxed">
                Remember your selected currency and worldwide shipping destination across visits so prices and delivery estimates stay tailored to you.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={functionalEnabled}
              aria-label="Toggle functional cookies"
              onClick={() => setFunctionalEnabled((prev) => !prev)}
              className={`shrink-0 mt-1 inline-flex h-6 w-11 items-center rounded-full p-1 transition ${
                functionalEnabled ? 'bg-emerald-700 justify-end' : 'bg-stone-300 justify-start'
              }`}
            >
              <span className="h-4 w-4 rounded-full bg-white shadow" />
            </button>
          </div>

          {/* Analytics */}
          <div className="flex items-start justify-between gap-4 p-4 rounded-2xl bg-white border border-stone-200">
            <div className="space-y-1">
              <div className="text-sm font-bold text-forest-950">Analytics &amp; Site Performance Cookies</div>
              <p className="text-xs text-stone-600 leading-relaxed">
                Help us measure anonymous storefront traffic and improve sustainable brand discovery without tracking you across other websites.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={analyticsEnabled}
              aria-label="Toggle analytics cookies"
              onClick={() => setAnalyticsEnabled((prev) => !prev)}
              className={`shrink-0 mt-1 inline-flex h-6 w-11 items-center rounded-full p-1 transition ${
                analyticsEnabled ? 'bg-emerald-700 justify-end' : 'bg-stone-300 justify-start'
              }`}
            >
              <span className="h-4 w-4 rounded-full bg-white shadow" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={() =>
              saveCustomCookiePreferences({
                functional: functionalEnabled,
                analytics: analyticsEnabled,
              })
            }
            className="bg-forest-900 hover:bg-forest-800 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition shadow-sm"
          >
            Save My Preferences
          </button>
          <button
            type="button"
            onClick={acceptAllCookies}
            className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition"
          >
            Accept All Cookies
          </button>
          <button
            type="button"
            onClick={acceptEssentialCookies}
            className="bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold px-5 py-2.5 rounded-xl transition border border-stone-200"
          >
            Essential Only
          </button>
        </div>
      </div>

      {/* Cookie Details & Table */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200 shadow-sm space-y-6 text-sm text-stone-700 leading-relaxed">
        <div className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-forest-950">1. What Are Cookies?</h2>
          <p>
            Cookies are small text files stored in your browser when you visit a website. They help websites remember your
            preferences, keep core features functioning smoothly, and understand how pages perform.
          </p>
        </div>

        <div className="space-y-3">
          <h2 className="font-serif text-xl font-bold text-forest-950">2. Cookies Used on the Eco-Sphere Website</h2>
          <div className="overflow-x-auto rounded-2xl border border-stone-200">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-stone-50 border-b border-stone-200 text-stone-600 uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4 font-bold">Cookie Name</th>
                  <th className="py-3 px-4 font-bold">Category</th>
                  <th className="py-3 px-4 font-bold">Purpose</th>
                  <th className="py-3 px-4 font-bold">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {cookiesList.map((item) => (
                  <tr key={item.name} className="hover:bg-stone-50/70">
                    <td className="py-3 px-4 font-mono text-[11px] font-semibold text-forest-950 whitespace-nowrap">
                      {item.name}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {item.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-stone-600">{item.purpose}</td>
                    <td className="py-3 px-4 text-stone-500 whitespace-nowrap">{item.duration}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-forest-950">3. Browser-Level Cookie Controls</h2>
          <p>
            In addition to our preference controls above, most web browsers let you view, delete, or block cookies through their
            privacy settings. Please note that disabling strictly necessary cookies or browser storage may prevent certain website
            features (such as remembering your cookie consent or shopping bag) from working as expected.
          </p>
        </div>

        <div className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-forest-950">4. Related Policies</h2>
          <p>
            For more information on how we protect your personal information and the rules governing the Eco-Sphere website, please read our{' '}
            <a
              href="/privacy"
              onClick={(e) => handleLinkClick(e, 'privacy')}
              className="text-emerald-800 font-semibold underline hover:text-emerald-600"
            >
              Privacy Policy
            </a>{' '}
            and{' '}
            <a
              href="/terms"
              onClick={(e) => handleLinkClick(e, 'terms')}
              className="text-emerald-800 font-semibold underline hover:text-emerald-600"
            >
              Terms of Service
            </a>
            .
          </p>
        </div>
      </div>
    </LegalPageLayout>
  );
};
