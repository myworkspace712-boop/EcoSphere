import React from 'react';
import { useApp } from '../../context/AppContext';
import { ProductGrid } from './ProductGrid';

export const ProductsPage: React.FC = () => {
  const { products } = useApp();

  return (
    <div className="animate-in fade-in duration-200">
      {/* Dedicated Products Page Header */}
      <section className="bg-forest-950 text-white border-b border-forest-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <span className="inline-flex items-center text-[11px] font-bold uppercase tracking-wider text-emerald-300 bg-white/10 px-3 py-1 rounded-full border border-white/15">
                <span>Full EcoSphere Catalog</span>
              </span>
              <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-white">
                Verified Eco Products
              </h1>
              <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
                Browse our complete collection of plastic-free, non-toxic, and sustainably crafted essentials from verified eco-friendly makers.
              </p>
            </div>
            <div className="text-xs font-semibold text-emerald-200 bg-forest-900/80 border border-forest-800 px-4 py-2 rounded-xl self-start sm:self-end shrink-0">
              {products.length} Verified Products Available
            </div>
          </div>
        </div>
      </section>

      <ProductGrid />
    </div>
  );
};
