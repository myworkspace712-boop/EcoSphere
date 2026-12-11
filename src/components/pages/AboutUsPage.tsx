import React from 'react';
import { ShieldCheck, Leaf, Globe2, HeartHandshake, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const AboutUsPage: React.FC = () => {
  const { setCurrentView, stats } = useApp();

  return (
    <div className="animate-in fade-in duration-200">
      {/* Hero Section */}
      <section className="bg-forest-950 text-white border-b border-forest-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
          <div className="max-w-3xl space-y-4">
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-emerald-300 bg-white/10 px-3 py-1 rounded-full border border-white/15">
              Our Mission &amp; Story
            </span>
            <h1 className="font-serif text-3xl sm:text-5xl font-bold tracking-tight text-white leading-tight">
              Built for Genuine Sustainability, Never Greenwashing.
            </h1>
            <p className="text-sm sm:text-base text-stone-300 leading-relaxed">
              EcoSphere connects conscious shoppers worldwide with rigorously vetted, independent eco-friendly makers. Every company on our marketplace is audited for legal authenticity, plastic-free packaging, non-toxic materials, and ethical labor before a single product is listed.
            </p>
          </div>
        </div>
      </section>

      {/* Impact Metrics Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-7 relative z-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm text-center">
            <div className="font-serif text-2xl sm:text-3xl font-bold text-forest-950">
              {stats.activeUsBrands}+
            </div>
            <div className="text-xs text-stone-500 mt-1 font-medium">Verified Eco Makers</div>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm text-center">
            <div className="font-serif text-2xl sm:text-3xl font-bold text-emerald-800">
              {stats.verifiedProducts}
            </div>
            <div className="text-xs text-stone-500 mt-1 font-medium">Audited Eco Products</div>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm text-center">
            <div className="font-serif text-2xl sm:text-3xl font-bold text-forest-950">
              {stats.countriesShippedTo}+
            </div>
            <div className="text-xs text-stone-500 mt-1 font-medium">Countries Shipped To</div>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm text-center">
            <div className="font-serif text-2xl sm:text-3xl font-bold text-emerald-800">100%</div>
            <div className="text-xs text-stone-500 mt-1 font-medium">Carbon-Neutral Parcels</div>
          </div>
        </div>
      </section>

      {/* Core Pillars */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
        <div className="max-w-2xl space-y-2">
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-forest-950">
            How EcoSphere Works
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
            When you shop on EcoSphere, you buy directly from verified sustainable brands in one unified checkout — with each maker fulfilling its own plastic-free parcel.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="font-serif text-lg font-bold text-forest-950">Strict Independent Auditing</h3>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
              We verify B-Corp, GOTS Organic, Certified Organic, Cradle to Cradle, and 1% For The Planet credentials directly with manufacturers so you never have to second-guess sustainability claims.
            </p>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <Leaf className="w-5 h-5" />
            </div>
            <h3 className="font-serif text-lg font-bold text-forest-950">Zero Virgin Single-Use Plastics</h3>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
              Every item and parcel prioritizes refillable aluminum, organic textiles, compostable plant fibers, recycled kraft paper, and mushroom mycelium packaging.
            </p>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <Globe2 className="w-5 h-5" />
            </div>
            <h3 className="font-serif text-lg font-bold text-forest-950">Carbon-Neutral Worldwide Dispatch</h3>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
              Multi-currency pricing and verified green logistics partners deliver directly to households across North America, Europe, Asia-Pacific, and beyond with 100% offset shipping.
            </p>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <h3 className="font-serif text-lg font-bold text-forest-950">Direct Support for Local Shops</h3>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
              Each order is seamlessly split per store so independent local makers receive and fulfill their own items directly without middlemen or anonymous dropshipping.
            </p>
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="bg-forest-950 text-white rounded-3xl p-8 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6 border border-forest-900">
          <div className="space-y-2 max-w-xl">
            <h3 className="font-serif text-2xl font-bold">Ready to explore verified eco essentials?</h3>
            <p className="text-xs sm:text-sm text-stone-300">
              Browse our audited catalog or get in touch with our team if you are a sustainable brand looking to join EcoSphere.
            </p>
            <div className="flex flex-wrap gap-4 pt-1 text-xs text-emerald-300">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" /> 100% Vetted Brands
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" /> Transparent Supply Chains
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setCurrentView('store')}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm px-5 py-3 rounded-xl transition flex items-center gap-2"
            >
              <span>Browse Products</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setCurrentView('contact')}
              className="bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm px-5 py-3 rounded-xl border border-white/20 transition"
            >
              Contact Us
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
