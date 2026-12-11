import React, { useState, useEffect } from 'react';
import { Cookie, SlidersHorizontal, X, ShieldCheck, Check } from 'lucide-react';
import { useApp, ViewType } from '../../context/AppContext';

export const CookieConsentBanner: React.FC = () => {
  const {
    currentView,
    setCurrentView,
    cookieConsent,
    isCookieSettingsOpen,
    setIsCookieSettingsOpen,
    acceptAllCookies,
    acceptEssentialCookies,
    saveCustomCookiePreferences,
  } = useApp();

  const [functionalEnabled, setFunctionalEnabled] = useState<boolean>(
    cookieConsent ? cookieConsent.functional : true
  );
  const [analyticsEnabled, setAnalyticsEnabled] = useState<boolean>(
    cookieConsent ? cookieConsent.analytics : false
  );

  useEffect(() => {
    if (isCookieSettingsOpen) {
      setFunctionalEnabled(cookieConsent ? cookieConsent.functional : true);
      setAnalyticsEnabled(cookieConsent ? cookieConsent.analytics : false);
    }
  }, [isCookieSettingsOpen, cookieConsent]);

  useEffect(() => {
    if (!isCookieSettingsOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsCookieSettingsOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCookieSettingsOpen, setIsCookieSettingsOpen]);

  // Apply cookie banner/modal only to the public-facing website (not the admin dashboard)
  if (currentView === 'admin') return null;

  const handlePolicyLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    view: ViewType,
    closeModal = false
  ) => {
    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
      e.preventDefault();
      if (closeModal) setIsCookieSettingsOpen(false);
      setCurrentView(view);
    }
  };

  return (
    <>
      {/* Floating Cookie Consent Banner */}
      {!cookieConsent && !isCookieSettingsOpen && (
        <div
          role="region"
          aria-label="Cookie consent"
          className="fixed bottom-4 left-4 right-4 z-40 max-w-4xl mx-auto animate-in slide-in-from-bottom-5 duration-300"
        >
          <div className="bg-forest-950/95 backdrop-blur-md text-stone-200 rounded-2xl border border-forest-800 shadow-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="p-2.5 rounded-xl bg-forest-900 text-emerald-400 border border-forest-700/70 shrink-0 mt-0.5">
                <Cookie className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-serif text-sm sm:text-base font-bold text-white">
                  Cookies &amp; Privacy on Eco-Sphere
                </h3>
                <p className="text-xs text-stone-300 leading-relaxed max-w-2xl">
                  We use cookies to keep the website working reliably, remember your currency and shipping destination, and understand site performance. Read our{' '}
                  <a
                    href="/terms"
                    onClick={(e) => handlePolicyLinkClick(e, 'terms')}
                    className="text-emerald-300 hover:text-emerald-200 font-semibold underline underline-offset-2 transition"
                  >
                    Terms of Service
                  </a>
                  ,{' '}
                  <a
                    href="/privacy"
                    onClick={(e) => handlePolicyLinkClick(e, 'privacy')}
                    className="text-emerald-300 hover:text-emerald-200 font-semibold underline underline-offset-2 transition"
                  >
                    Privacy Policy
                  </a>
                  , and{' '}
                  <a
                    href="/cookies"
                    onClick={(e) => handlePolicyLinkClick(e, 'cookies')}
                    className="text-emerald-300 hover:text-emerald-200 font-semibold underline underline-offset-2 transition"
                  >
                    Cookie Policy
                  </a>
                  .
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0 lg:justify-end">
              <button
                type="button"
                onClick={() => setIsCookieSettingsOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-stone-200 bg-forest-900 hover:bg-forest-800 border border-forest-700 transition"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-400" />
                <span>Customize</span>
              </button>
              <button
                type="button"
                onClick={acceptEssentialCookies}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/15 transition"
              >
                Essential Only
              </button>
              <button
                type="button"
                onClick={acceptAllCookies}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 shadow-sm transition"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Accept All</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Customize Cookie Preferences Modal */}
      {isCookieSettingsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cookie-preferences-title"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
        >
          <div
            className="absolute inset-0"
            onClick={() => setIsCookieSettingsOpen(false)}
            aria-hidden="true"
          />
          <div className="relative bg-white rounded-3xl max-w-lg w-full border border-stone-200 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="bg-forest-950 text-white px-6 py-5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-forest-900 text-emerald-400 border border-forest-800">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 id="cookie-preferences-title" className="font-serif text-lg font-bold">
                    Cookie Preferences
                  </h2>
                  <p className="text-[11px] text-emerald-200/90">
                    Choose which cookies the Eco-Sphere website may store
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCookieSettingsOpen(false)}
                aria-label="Close cookie preferences"
                className="p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-white/10 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <p className="text-xs text-stone-600 leading-relaxed">
                Manage your cookie settings below. For full details, visit our{' '}
                <a
                  href="/terms"
                  onClick={(e) => handlePolicyLinkClick(e, 'terms', true)}
                  className="text-emerald-800 font-semibold underline hover:text-emerald-600"
                >
                  Terms of Service
                </a>
                ,{' '}
                <a
                  href="/privacy"
                  onClick={(e) => handlePolicyLinkClick(e, 'privacy', true)}
                  className="text-emerald-800 font-semibold underline hover:text-emerald-600"
                >
                  Privacy Policy
                </a>
                , and{' '}
                <a
                  href="/cookies"
                  onClick={(e) => handlePolicyLinkClick(e, 'cookies', true)}
                  className="text-emerald-800 font-semibold underline hover:text-emerald-600"
                >
                  Cookie Policy
                </a>
                .
              </p>

              {/* Strictly Necessary */}
              <div className="flex items-start justify-between gap-4 p-4 rounded-2xl bg-stone-50 border border-stone-200">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-forest-950">Strictly Necessary</span>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900">
                      Always On
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-600 leading-relaxed">
                    Essential for core site functionality and storing your cookie consent decision.
                  </p>
                </div>
                <div className="shrink-0 pt-0.5">
                  <span className="inline-flex h-6 w-11 items-center justify-end rounded-full bg-emerald-700 px-1 opacity-75 cursor-not-allowed">
                    <span className="h-4 w-4 rounded-full bg-white shadow" />
                  </span>
                </div>
              </div>

              {/* Functional */}
              <div className="flex items-start justify-between gap-4 p-4 rounded-2xl bg-white border border-stone-200">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-forest-950">Functional Preferences</div>
                  <p className="text-[11px] text-stone-600 leading-relaxed">
                    Remembers your chosen display currency and worldwide shipping destination country.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={functionalEnabled}
                  aria-label="Toggle functional cookies"
                  onClick={() => setFunctionalEnabled((prev) => !prev)}
                  className={`shrink-0 mt-0.5 inline-flex h-6 w-11 items-center rounded-full p-1 transition ${
                    functionalEnabled ? 'bg-emerald-700 justify-end' : 'bg-stone-300 justify-start'
                  }`}
                >
                  <span className="h-4 w-4 rounded-full bg-white shadow" />
                </button>
              </div>

              {/* Analytics */}
              <div className="flex items-start justify-between gap-4 p-4 rounded-2xl bg-white border border-stone-200">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-forest-950">Analytics &amp; Performance</div>
                  <p className="text-[11px] text-stone-600 leading-relaxed">
                    Anonymous session insights that help us improve sustainable brand discovery.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={analyticsEnabled}
                  aria-label="Toggle analytics cookies"
                  onClick={() => setAnalyticsEnabled((prev) => !prev)}
                  className={`shrink-0 mt-0.5 inline-flex h-6 w-11 items-center rounded-full p-1 transition ${
                    analyticsEnabled ? 'bg-emerald-700 justify-end' : 'bg-stone-300 justify-start'
                  }`}
                >
                  <span className="h-4 w-4 rounded-full bg-white shadow" />
                </button>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-stone-50 border-t border-stone-200 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={acceptEssentialCookies}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-stone-700 hover:text-stone-900 bg-white hover:bg-stone-100 border border-stone-200 transition"
              >
                Essential Only
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    saveCustomCookiePreferences({
                      functional: functionalEnabled,
                      analytics: analyticsEnabled,
                    })
                  }
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-forest-900 hover:bg-forest-800 transition shadow-sm"
                >
                  Save Preferences
                </button>
                <button
                  type="button"
                  onClick={acceptAllCookies}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 transition shadow-sm"
                >
                  Accept All
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
