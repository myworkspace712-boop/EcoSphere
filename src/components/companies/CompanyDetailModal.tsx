import React from 'react';
import { 
  X, 
  MapPin, 
  ShieldCheck, 
  Leaf, 
  Building2, 
  CheckCircle2, 
  ExternalLink,
  ShoppingBag,
  Award,
  Globe2
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const CompanyDetailModal: React.FC = () => {
  const { 
    selectedCompanyModal, 
    setSelectedCompanyModal,
    products, 
    setCurrentView, 
    setSelectedCompanyFilter,
    setSelectedCategory,
    formatPrice,
    addToCart
  } = useApp();

  if (!selectedCompanyModal) return null;

  const company = selectedCompanyModal;
  const companyProducts = products.filter((p) => p.companyId === company.id);

  const handleShopAllCompanyProducts = () => {
    setSelectedCompanyFilter(company.id);
    setSelectedCategory('All');
    setSelectedCompanyModal(null);
    setCurrentView('store');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative bg-white rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl border border-stone-200 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Close Button */}
        <button
          onClick={() => setSelectedCompanyModal(null)}
          className="absolute top-4 right-4 z-20 bg-white/90 hover:bg-stone-100 text-stone-600 p-2 rounded-full shadow-md transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Cover Banner */}
        <div className="relative h-48 bg-stone-900 overflow-hidden">
          <img
            src={company.coverImage}
            alt={company.name}
            className="w-full h-full object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-forest-950 via-forest-950/40 to-transparent"></div>

          <div className="absolute bottom-4 left-6 right-6 flex items-end justify-between text-white">
            <div>
              <div className="flex items-center gap-2">
                <span className="bg-emerald-600 text-white text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded">
                  Verified Eco Brand
                </span>
                <span className="text-xs text-stone-300">Est. {company.foundedYear}</span>
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold mt-1 text-white">
                {company.name}
              </h2>
              <div className="flex items-center gap-2 text-xs text-emerald-300 mt-1">
                <MapPin className="w-3.5 h-3.5" />
                <span>{company.headquarters}</span>
              </div>
            </div>

            <div className="hidden sm:block text-right">
              <div className="text-[10px] uppercase tracking-wider text-stone-300">Compliance Audit</div>
              <div className="text-xl font-extrabold text-emerald-300">
                {company.auditScore} / 100
              </div>
            </div>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 sm:p-8 space-y-6 max-h-[70vh] overflow-y-auto">
          {/* Tagline & Founders */}
          <div className="bg-emerald-50/70 p-4 rounded-2xl border border-emerald-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div>
              <span className="font-bold text-forest-950 block">Mission:</span>
              <p className="text-stone-700 italic">"{company.tagline}"</p>
            </div>
            <div className="shrink-0 sm:text-right border-t sm:border-t-0 sm:border-l border-emerald-200 pt-2 sm:pt-0 sm:pl-4">
              <span className="text-[10px] text-stone-500 uppercase font-bold block">Founders</span>
              <span className="font-semibold text-stone-800">{company.founders}</span>
            </div>
          </div>

          {/* Detailed Story & Philosophy */}
          <div className="space-y-2">
            <h4 className="font-serif text-base font-bold text-forest-950">
              The Founder’s Story & Zero-Waste Journey
            </h4>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
              {company.story}
            </p>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed pt-1">
              {company.description}
            </p>
          </div>

          {/* Legal Vetting & Certifications */}
          <div className="space-y-3">
            <h4 className="font-serif text-sm font-bold text-forest-950 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              Verified Credentials & Certifications
            </h4>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-stone-50 rounded-xl border border-stone-200">
                <span className="text-[10px] text-stone-500 uppercase font-bold block">Entity Registration</span>
                <span className="font-semibold text-stone-800">{company.usEinNumber}</span>
                <span className="text-[10px] text-emerald-700 block mt-1">✓ Active Good Standing Confirmed</span>
              </div>

              <div className="p-3 bg-stone-50 rounded-xl border border-stone-200">
                <span className="text-[10px] text-stone-500 uppercase font-bold block">Carbon Neutrality</span>
                <span className="font-semibold text-stone-800">Certified since {company.carbonNeutralSince}</span>
                <span className="text-[10px] text-emerald-700 block mt-1">✓ 100% Scope 1, 2, & 3 Offsets</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {company.certifications.map((cert, idx) => (
                <span key={idx} className="bg-emerald-50 text-emerald-900 border border-emerald-200 text-xs font-semibold px-3 py-1 rounded-full flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-emerald-700" />
                  {cert}
                </span>
              ))}
            </div>
          </div>

          {/* Products made by this USA company */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <h4 className="font-serif text-sm font-bold text-forest-950">
                Crafted Products ({companyProducts.length})
              </h4>
              <button
                onClick={handleShopAllCompanyProducts}
                className="text-xs font-bold text-emerald-800 hover:underline"
              >
                View all in catalog →
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {companyProducts.map((p) => (
                <div key={p.id} className="p-3 bg-stone-50 rounded-xl border border-stone-200 flex items-center gap-3">
                  <img src={p.images[0]} alt={p.name} className="w-12 h-12 rounded-lg object-cover" />
                  <div className="flex-1 min-w-0">
                    <h5 className="font-semibold text-xs text-stone-900 truncate">{p.name}</h5>
                    <div className="text-xs font-bold text-emerald-800 mt-0.5">{formatPrice(p.price)}</div>
                  </div>
                  <button
                    onClick={() => addToCart(p, 1)}
                    className="p-1.5 bg-emerald-800 text-white rounded-lg hover:bg-emerald-700 transition"
                    title="Add to cart"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-stone-100 border-t border-stone-200 flex items-center justify-between">
          <div className="text-xs text-stone-500 flex items-center gap-1.5">
            <Globe2 className="w-4 h-4 text-emerald-700" />
            <span>Shipped with 100% Carbon-Neutral logistics worldwide</span>
          </div>
          <button
            onClick={handleShopAllCompanyProducts}
            className="bg-forest-900 hover:bg-forest-800 text-white text-xs font-bold px-4 py-2 rounded-xl transition"
          >
            Explore Brand Catalog
          </button>
        </div>

      </div>
    </div>
  );
};
