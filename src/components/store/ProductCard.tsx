import React from 'react';
import { 
  Star, 
  ShoppingBag, 
  ShieldCheck, 
  Eye,
  Check
} from 'lucide-react';
import { Product } from '../../types';
import { useApp } from '../../context/AppContext';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { 
    currentView,
    formatPrice, 
    addToCart, 
    setSelectedProductModal,
    setSelectedCompanyModal,
    companies 
  } = useApp();

  const company = companies.find((c) => c.id === product.companyId);
  const isHomePage = currentView === 'home';

  return (
    <div className="bg-white rounded-2xl border border-stone-200/90 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col group relative">
      {/* Product Image & Badges */}
      <div className="relative aspect-[4/3] bg-stone-100 overflow-hidden">
        <img
          src={product.images[0]}
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />

        {/* Best Seller Badge (hidden on homepage) */}
        {product.bestSeller && !isHomePage && (
          <div className="absolute top-2.5 left-2.5 flex flex-col gap-1.5 z-10">
            <span className="bg-amber-600/90 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full shadow-sm">
              Best Seller
            </span>
          </div>
        )}

        {/* Quick View Button Overlay */}
        <button
          onClick={() => setSelectedProductModal(product)}
          className="absolute bottom-2.5 right-2.5 bg-white/90 hover:bg-white text-stone-800 p-2 rounded-xl shadow-md opacity-0 group-hover:opacity-100 transition-all transform translate-y-1 group-hover:translate-y-0"
          title="Quick preview details"
        >
          <Eye className="w-4 h-4 text-forest-900" />
        </button>
      </div>

      {/* Content Section */}
      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
        <div className="space-y-1.5">
          {/* US Company Name & Verification */}
          <div className="flex items-center justify-between text-xs">
            <button
              onClick={() => company && setSelectedCompanyModal(company)}
              className="font-semibold text-emerald-800 hover:text-emerald-950 hover:underline flex items-center gap-1 transition"
            >
              <span>{product.companyName}</span>
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            </button>
            <span className="text-[10px] uppercase font-bold text-stone-400">
              {product.category}
            </span>
          </div>

          {/* Product Name */}
          <h3 
            onClick={() => setSelectedProductModal(product)}
            className="font-serif text-base font-bold text-stone-900 group-hover:text-emerald-900 transition cursor-pointer line-clamp-1"
            title={product.name}
          >
            {product.name}
          </h3>
        </div>

        {/* Price & Action */}
        <div className="pt-2 border-t border-stone-100 flex items-center justify-between gap-2">
          <div>
            <div className="font-bold text-base text-forest-950">
              {formatPrice(product.price)}
            </div>
            <div className="flex items-center gap-1 text-[11px] text-stone-500">
              <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
              <span className="font-semibold text-stone-700">{product.rating}</span>
              <span>({product.reviewCount})</span>
            </div>
          </div>

          <button
            onClick={() => addToCart(product, 1)}
            className="bg-emerald-800 hover:bg-emerald-700 text-white p-2.5 rounded-xl font-bold text-xs transition flex items-center gap-1.5 shadow-sm active:scale-95"
            title="Add to cart"
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="hidden sm:inline">Add</span>
          </button>
        </div>
      </div>
    </div>
  );
};
