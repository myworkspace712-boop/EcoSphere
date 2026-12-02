import React, { useMemo } from 'react';
import { 
  SlidersHorizontal, 
  Search, 
  RotateCcw, 
  Sparkles, 
  Filter,
  ArrowUp,
  ArrowDown
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ProductCard } from './ProductCard';
import { ProductCategory } from '../../types';

const CATEGORIES: ('All' | ProductCategory)[] = [
  'All',
  'Eco Cleaning',
  'Home & Kitchen',
  'Personal Care & Wellness',
  'Zero Waste Essentials',
  'Outdoor & Everyday',
  'Apparel & Footwear'
];

export const ProductGrid: React.FC = () => {
  const { 
    products, 
    selectedCategory, 
    setSelectedCategory,
    selectedCompanyFilter,
    setSelectedCompanyFilter,
    searchQuery,
    setSearchQuery,
    sortBy,
    setSortBy
  } = useApp();

  const sortDirection: 'asc' | 'desc' = sortBy === 'price-high' ? 'desc' : 'asc';

  // Filter and sort products
  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      // Search matching
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = product.name.toLowerCase().includes(q);
        const matchesDesc = product.description.toLowerCase().includes(q);
        const matchesBrand = product.companyName.toLowerCase().includes(q);
        const matchesCat = product.category.toLowerCase().includes(q);
        const matchesMaterial = product.materials.some((m) => m.toLowerCase().includes(q));
        if (!matchesName && !matchesDesc && !matchesBrand && !matchesCat && !matchesMaterial) {
          return false;
        }
      }

      // Category matching
      if (selectedCategory !== 'All' && product.category !== selectedCategory) {
        return false;
      }

      // Company matching
      if (selectedCompanyFilter !== 'All' && product.companyId !== selectedCompanyFilter) {
        return false;
      }

      return true;
    }).sort((a, b) => {
      return sortDirection === 'desc'
        ? b.name.localeCompare(a.name)
        : a.name.localeCompare(b.name);
    });
  }, [products, searchQuery, selectedCategory, selectedCompanyFilter, sortDirection]);

  const hasActiveFilters = selectedCategory !== 'All' || selectedCompanyFilter !== 'All' || searchQuery !== '';

  const resetFilters = () => {
    setSelectedCategory('All');
    setSelectedCompanyFilter('All');
    setSearchQuery('');
  };

  return (
    <section id="catalog" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 scroll-mt-20">
      
      {/* Category Pills Header */}
      <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6 scrollbar-none">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
              selectedCategory === cat
                ? 'bg-forest-900 text-white shadow-sm'
                : 'bg-white hover:bg-stone-100 text-stone-700 border border-stone-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Filter and Sorting Toolbar */}
      <div className="bg-white rounded-2xl p-4 border border-stone-200/90 shadow-sm mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-stone-500">
            Showing <strong className="text-stone-800">{filteredProducts.length}</strong> eco products
          </span>

          {/* Reset button if filtered */}
          {hasActiveFilters && (
            <button
              onClick={resetFilters}
              className="flex items-center gap-1 text-xs text-stone-500 hover:text-emerald-800 transition px-2 py-1 rounded"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* Sorting Control */}
        <div className="flex items-center justify-between md:justify-end gap-3 text-xs">
          <div className="flex items-center gap-1.5 bg-stone-50 p-1 rounded-xl border border-stone-200">
            <span className="flex items-center gap-1.5 pl-2 pr-1 font-semibold text-stone-700">
              <SlidersHorizontal className="w-3.5 h-3.5 text-stone-500" />
              <span>Sort:</span>
            </span>
            <button
              type="button"
              onClick={() => setSortBy(sortDirection === 'asc' ? 'price-high' : 'price-low')}
              title={sortDirection === 'asc' ? 'Switch to Z to A' : 'Switch to A to Z'}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-forest-900 text-white shadow-sm hover:bg-forest-800 transition"
            >
              {sortDirection === 'asc' ? (
                <>
                  <ArrowUp className="w-3.5 h-3.5" />
                  <span>A to Z</span>
                </>
              ) : (
                <>
                  <ArrowDown className="w-3.5 h-3.5" />
                  <span>Z to A</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Products Grid */}
      {filteredProducts.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-white rounded-2xl border border-stone-200 p-8">
          <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-800 mx-auto flex items-center justify-center mb-3">
            <Search className="w-6 h-6" />
          </div>
          <h3 className="font-serif text-lg font-bold text-stone-800">No matching eco products found</h3>
          <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto">
            Try adjusting your search criteria or clearing filters.
          </p>
          <button
            onClick={resetFilters}
            className="mt-4 bg-emerald-800 text-white text-xs font-bold px-4 py-2 rounded-xl hover:bg-emerald-700 transition"
          >
            Clear All Filters
          </button>
        </div>
      )}
    </section>
  );
};
