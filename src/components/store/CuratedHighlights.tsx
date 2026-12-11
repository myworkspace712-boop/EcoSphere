import React from 'react';
import { ShieldCheck, Globe, Leaf, Recycle, Sparkles, Building2, Check } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const CuratedHighlights: React.FC = () => {
  const { setCurrentView } = useApp();

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <span className="text-xs uppercase font-extrabold tracking-widest text-emerald-800 bg-emerald-100/70 px-3 py-1 rounded-full border border-emerald-300">
          The EcoSphere Standard
        </span>
        <h2 className="font-serif text-2xl sm:text-3xl font-bold text-forest-950 mt-3">
          Verified Eco Companies
        </h2>
        <p className="text-xs sm:text-sm text-stone-600 mt-2">
          By holding every brand to sustainability certifications and zero-waste auditing, we eliminate greenwashing for worldwide shoppers.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Card 1: Vetted Eco Entities */}
        <div className="bg-white rounded-2xl p-6 border border-stone-200/80 shadow-sm hover:shadow-md transition space-y-4 relative overflow-hidden group">
          <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
            <Building2 className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <h3 className="font-serif text-lg font-bold text-forest-950">1. Strict Eco Vetting</h3>
            </div>
            <p className="text-xs text-stone-600 leading-relaxed">
              Every company is an authenticated eco entity with verified registration, production checks, and living wage labor guarantees. No anonymous dropshipping.
            </p>
          </div>
          <ul className="text-xs text-stone-600 space-y-1.5 pt-2 border-t border-stone-100">
            <li className="flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Certified B-Corp & 1% for Planet</span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Transparent supply chains</span>
            </li>
          </ul>
        </div>

        {/* Card 2: 100% Eco-Only Products */}
        <div className="bg-white rounded-2xl p-6 border border-stone-200/80 shadow-sm hover:shadow-md transition space-y-4 relative overflow-hidden group">
          <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
            <Recycle className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <h3 className="font-serif text-lg font-bold text-forest-950">2. Pure Eco-Friendly</h3>
            </div>
            <p className="text-xs text-stone-600 leading-relaxed">
              Every product listed must eliminate single-use plastics or repurpose existing waste, utilize botanical ingredients, and be backyard or commercially compostable.
            </p>
          </div>
          <ul className="text-xs text-stone-600 space-y-1.5 pt-2 border-t border-stone-100">
            <li className="flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Cradle-to-Cradle & Certified Organic</span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Mushroom & plantable seed packaging</span>
            </li>
          </ul>
        </div>

        {/* Card 3: Worldwide Delivery With Carbon Offset */}
        <div className="bg-white rounded-2xl p-6 border border-stone-200/80 shadow-sm hover:shadow-md transition space-y-4 relative overflow-hidden group">
          <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center">
            <Globe className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <h3 className="font-serif text-lg font-bold text-forest-950">3. Worldwide Delivery</h3>
            </div>
            <p className="text-xs text-stone-600 leading-relaxed">
              We ship these premier sustainable creations to conscious households worldwide via verified carbon-neutral carriers with full parcel tracking.
            </p>
          </div>
          <ul className="text-xs text-stone-600 space-y-1.5 pt-2 border-t border-stone-100">
            <li className="flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Automated currency conversion</span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>100% carbon-neutral parcel tracking</span>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
};
