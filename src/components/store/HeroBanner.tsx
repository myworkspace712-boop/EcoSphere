import React from 'react';
import { 
  ArrowRight, 
  CheckCircle2
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const HeroBanner: React.FC = () => {
  const { selectedDestination } = useApp();

  return (
    <div className="relative overflow-hidden bg-forest-950 pt-8 pb-14 border-b border-stone-200">
      {/* Hero Background Plant Image */}
      <img
        src="/plant.jpg"
        alt="EcoSphere Sustainable Plant"
        className="absolute inset-0 w-full h-full object-cover object-center"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-forest-950/85 via-forest-950/70 to-forest-950/55"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Main Hero Value Proposition */}
        <div className="max-w-2xl space-y-6 text-left">
          {/* Tagline Badge */}
          <div className="inline-flex items-center gap-2 bg-white/15 text-emerald-100 px-3.5 py-1.5 rounded-full border border-white/20 backdrop-blur-sm text-xs font-semibold shadow-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>100% Verified Eco Companies • Worldwide Carbon-Neutral Delivery</span>
          </div>

          {/* Headline */}
          <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.12]">
            The World’s Purest <br />
            <span className="italic font-normal text-emerald-300">Eco-Innovators,</span> <br />
            Shipped Sustainably.
          </h1>

          {/* Sub-paragraph */}
          <p className="text-sm sm:text-base text-stone-200 leading-relaxed max-w-xl font-normal">
            A curated global marketplace featuring <strong className="text-white">only verified eco companies</strong> dedicated strictly to genuine eco-friendly living. Zero single-use plastics, certified non-toxic ingredients, and 100% carbon-neutral worldwide shipping to <span className="underline decoration-emerald-400 font-semibold text-emerald-200">{selectedDestination.name}</span>.
          </p>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center justify-start gap-3.5 pt-2">
            <a
              href="#catalog"
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm px-6 py-3.5 rounded-xl transition shadow-lg shadow-forest-950/25 flex items-center gap-2 group"
            >
              <span>Explore Eco Catalog</span>
              <ArrowRight className="w-4 h-4 text-emerald-100 group-hover:translate-x-1 transition" />
            </a>
          </div>

          {/* Trust Badges */}
          <div className="pt-4 flex flex-wrap items-center justify-start gap-4 text-xs text-stone-200 font-medium">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Zero Virgin Plastics
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              100% Entity Verified
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Carbon-Offset Parcels
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
