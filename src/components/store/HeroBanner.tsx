import React from 'react';
import { ArrowRight } from 'lucide-react';

export const HeroBanner: React.FC = () => {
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
          {/* Headline */}
          <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.12]">
            The World’s Purest <br />
            <span className="italic font-normal text-emerald-300">Eco-Innovators,</span> <br />
            Shipped Sustainably.
          </h1>

          {/* Sub-paragraph */}
          <p className="text-sm sm:text-base text-stone-200 leading-relaxed max-w-xl font-normal">
            Sustainable living, shipped worldwide. Explore a curated marketplace of <strong className="text-white">verified eco-friendly brands</strong> committed to non-toxic ingredients, zero single-use plastics, and carbon-neutral delivery.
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
        </div>
      </div>
    </div>
  );
};
