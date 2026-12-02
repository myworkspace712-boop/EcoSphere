import React, { useState } from 'react';
import { 
  X, 
  ShieldCheck, 
  Star, 
  Leaf, 
  Recycle, 
  Plane, 
  ShoppingBag, 
  CheckCircle2, 
  Package, 
  Building2,
  Globe2
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const ProductDetailModal: React.FC = () => {
  const { 
    selectedProductModal, 
    setSelectedProductModal,
    setSelectedCompanyModal,
    companies,
    formatPrice,
    addToCart,
    selectedDestination
  } = useApp();

  const [quantity, setQuantity] = useState(1);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  if (!selectedProductModal) return null;

  const product = selectedProductModal;
  const company = companies.find((c) => c.id === product.companyId);

  const handleAddToCart = () => {
    addToCart(product, quantity);
    setSelectedProductModal(null);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative bg-white rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl border border-stone-200 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Close Button */}
        <button
          onClick={() => setSelectedProductModal(null)}
          className="absolute top-4 right-4 z-20 bg-white/90 hover:bg-stone-100 text-stone-600 p-2 rounded-full shadow-md transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* Left Column: Images & Badges */}
          <div className="p-6 bg-stone-50 border-r border-stone-200 flex flex-col justify-between space-y-4">
            <div className="relative aspect-square rounded-2xl overflow-hidden bg-white border border-stone-200 shadow-inner">
              <img
                src={product.images[activeImageIndex] || product.images[0]}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            </div>

            {/* Thumbnail switcher if multiple images */}
            {product.images.length > 1 && (
              <div className="flex gap-2 justify-center">
                {product.images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImageIndex(idx)}
                    className={`w-14 h-14 rounded-xl overflow-hidden border-2 transition ${
                      activeImageIndex === idx ? 'border-emerald-600 scale-105' : 'border-stone-200 opacity-70'
                    }`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            {/* US Brand Attribution Card */}
            {company && (
              <div className="bg-white p-3.5 rounded-xl border border-stone-200 text-xs flex items-center justify-between">
                <div>
                  <div className="text-[10px] uppercase font-bold text-stone-400">Manufactured By</div>
                  <div className="font-bold text-stone-900 flex items-center gap-1 text-sm">
                    {company.name}
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="text-[11px] text-stone-500">{company.headquarters}</div>
                </div>
                <button
                  onClick={() => {
                    setSelectedProductModal(null);
                    setSelectedCompanyModal(company);
                  }}
                  className="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-emerald-200 transition"
                >
                  View Profile
                </button>
              </div>
            )}
          </div>

          {/* Right Column: Information & Purchase */}
          <div className="p-6 md:p-8 flex flex-col justify-between space-y-5 max-h-[85vh] overflow-y-auto">
            <div className="space-y-4">
              {/* Category & Ratings */}
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200">
                  {product.category}
                </span>
                <div className="flex items-center gap-1 text-xs">
                  <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                  <span className="font-bold text-stone-800">{product.rating}</span>
                  <span className="text-stone-400">({product.reviewCount} reviews)</span>
                </div>
              </div>

              {/* Title & Price */}
              <div>
                <h2 className="font-serif text-2xl font-bold text-forest-950">
                  {product.name}
                </h2>
                <div className="text-2xl font-bold text-emerald-800 mt-1">
                  {formatPrice(product.price)}
                </div>
              </div>

              {/* Description */}
              <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                {product.description}
              </p>

              {/* Eco Impact Box */}
              <div className="bg-emerald-50/80 p-3.5 rounded-2xl border border-emerald-200/80 space-y-2">
                <div className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                  <Leaf className="w-4 h-4 text-emerald-700" />
                  Verified Environmental Impact Per Unit
                </div>
                <div className="grid grid-cols-2 gap-2 text-center text-xs">
                  <div className="bg-white/80 p-2 rounded-xl">
                    <span className="font-bold text-forest-950 block">{product.plasticSavedLbs} lbs</span>
                    <span className="text-[10px] text-stone-500">Plastic Diverted</span>
                  </div>
                  <div className="bg-white/80 p-2 rounded-xl">
                    <span className="font-bold text-forest-950 block">{product.co2OffsetKg} kg</span>
                    <span className="text-[10px] text-stone-500">CO₂ Avoided</span>
                  </div>
                </div>
              </div>

              {/* Materials & Packaging */}
              <div className="space-y-2 text-xs">
                <div>
                  <span className="font-bold text-stone-800 block mb-1">Materials Composition:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {product.materials.map((m, i) => (
                      <span key={i} className="bg-stone-100 text-stone-700 px-2 py-0.5 rounded-md border border-stone-200">
                        {m}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-2">
                  <span className="font-bold text-stone-800 block mb-1">Packaging Standard:</span>
                  <span className="inline-flex items-center gap-1 text-emerald-900 bg-emerald-100/60 px-2.5 py-1 rounded-lg border border-emerald-200 font-medium">
                    <Package className="w-3.5 h-3.5 text-emerald-700" />
                    {product.packagingType}
                  </span>
                </div>
              </div>

              {/* Worldwide Shipping Quote */}
              <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 text-xs text-stone-600 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Plane className="w-4 h-4 text-emerald-700" />
                  <div>
                    <span>Shipping to <strong>{selectedDestination.name}</strong></span>
                    <span className="text-[10px] text-stone-400 block">{selectedDestination.estimatedDeliveryDays} via {selectedDestination.carbonNeutralCarrier}</span>
                  </div>
                </div>
                <span className="text-emerald-800 font-bold">100% Carbon Offset</span>
              </div>
            </div>

            {/* Add to Cart Actions */}
            <div className="pt-4 border-t border-stone-200 space-y-3">
              <div className="flex items-center gap-3">
                {/* Quantity selector */}
                <div className="flex items-center border border-stone-300 rounded-xl overflow-hidden bg-stone-50">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="px-3 py-2 text-sm font-bold text-stone-600 hover:bg-stone-200"
                  >
                    -
                  </button>
                  <span className="px-4 text-xs font-bold text-stone-800">{quantity}</span>
                  <button
                    onClick={() => setQuantity(quantity + 1)}
                    className="px-3 py-2 text-sm font-bold text-stone-600 hover:bg-stone-200"
                  >
                    +
                  </button>
                </div>

                {/* Add Button */}
                <button
                  onClick={handleAddToCart}
                  className="flex-1 bg-forest-900 hover:bg-forest-800 text-white font-bold text-xs sm:text-sm py-3 px-4 rounded-xl shadow-lg transition flex items-center justify-center gap-2"
                >
                  <ShoppingBag className="w-4 h-4 text-emerald-300" />
                  <span>Add to Cart • {formatPrice(product.price * quantity)}</span>
                </button>
              </div>

              <div className="text-center text-[11px] text-stone-400">
                🌱 Every purchase automatically supports verified plastic cleanup and sustainable makers.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
