import React, { useMemo } from 'react';
import { 
  SlidersHorizontal, 
  Search, 
  RotateCcw, 
  ArrowUp,
  ArrowDown,
  ArrowRight
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ProductCard } from './ProductCard';
import { ProductCategory } from '../../types';

const PRODUCT_CATEGORIES: ProductCategory[] = [
  'Eco Cleaning',
  'Home & Kitchen',
  'Personal Care & Wellness',
  'Zero Waste Essentials',
  'Outdoor & Everyday',
  'Apparel & Footwear'
];

const ALL_CATEGORIES: ('All' | ProductCategory)[] = ['All', ...PRODUCT_CATEGORIES];

const HOME_HIGHLIGHT_LIMIT = 4;

interface ProductGridProps {
  isHomePreview?: boolean;
}

export const ProductGrid: React.FC<ProductGridProps> = ({ isHomePreview = false }) => {
  const { 
    products, 
    selectedCategory, 
    setSelectedCategory,
    selectedCompanyFilter,
    setSelectedCompanyFilter,
    searchQuery,
    setSearchQuery,
    sortBy,
    setSortBy,
    setCurrentView
  } = useApp();

  const sortDirection: 'asc' | 'desc' = sortBy === 'price-high' ? 'desc' : 'asc';
  const visibleCategories = isHomePreview ? PRODUCT_CATEGORIES : ALL_CATEGORIES;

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

  // On the homepage, highlight only a few standout products
  const displayedProducts = useMemo(() => {
    if (!isHomePreview) {
      return filteredProducts;
    }

    const prioritized = [...filteredProducts].sort((a, b) => {
      const aScore = (a.featured ? 2 : 0) + (a.bestSeller ? 1 : 0);
      const bScore = (b.featured ? 2 : 0) + (b.bestSeller ? 1 : 0);
      if (bScore !== aScore) return bScore - aScore;
      return b.rating - a.rating;
    });

    // When no specific category is chosen on homepage, pick diverse highlights across categories first
    if (selectedCategory === 'All' && !searchQuery.trim()) {
      const picked: typeof prioritized = [];
      const seenCategories = new Set<string>();
      for (const product of prioritized) {
        if (picked.length >= HOME_HIGHLIGHT_LIMIT) break;
        if (!seenCategories.has(product.category)) {
          seenCategories.add(product.category);
          picked.push(product);
        }
      }
      for (const product of prioritized) {
        if (picked.length >= HOME_HIGHLIGHT_LIMIT) break;
        if (!picked.some((p) => p.id === product.id)) {
          picked.push(product);
        }
      }
      return picked;
    }

    return prioritized.slice(0, HOME_HIGHLIGHT_LIMIT);
  }, [filteredProducts, isHomePreview, selectedCategory, searchQuery]);

  const hasActiveFilters = selectedCategory !== 'All' || selectedCompanyFilter !== 'All' || searchQuery !== '';

  const resetFilters = () => {
    setSelectedCategory('All');
    setSelectedCompanyFilter('All');
    setSearchQuery('');
  };

  const handleCategoryClick = (cat: 'All' | ProductCategory) => {
    if (isHomePreview && selectedCategory === cat) {
      setSelectedCategory('All');
      return;
    }
    setSelectedCategory(cat);
  };

  const handleOpenProductsPage = () => {
    setCurrentView('store');
  };

  return (
    <section id="catalog" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 scroll-mt-20">
      {isHomePreview && (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-forest-950">
              Featured Eco Products
            </h2>
          </div>
          <button
            type="button"
            onClick={handleOpenProductsPage}
            className="inline-flex items-center gap-2 self-start sm:self-auto bg-forest-900 hover:bg-forest-800 text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl transition shadow-sm"
          >
            <span>View All Products</span>
            <ArrowRight className="w-4 h-4 text-emerald-300" />
          </button>
        </div>
      )}

      {/* Product Search Bar (shown on both Featured Eco Products & Products page) */}
      <div className="mb-5">
        <div className="relative w-full max-w-xl">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search verified products, zero-waste items, brands..."
            className="w-full bg-white text-xs sm:text-sm pl-10 pr-9 py-2.5 rounded-xl border border-stone-200 shadow-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none transition"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 text-sm font-semibold"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {/* Category Pills Header */}
      <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6 scrollbar-none">
        {visibleCategories.map((cat) => (
          <button
            key={cat}
            onClick={() => handleCategoryClick(cat)}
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

      {/* Filter and Sorting Toolbar (shown on dedicated Products page) */}
      {!isHomePreview && (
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
      )}

      {/* Products Grid */}
      {displayedProducts.length > 0 ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {displayedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {isHomePreview && (
            <div className="mt-8 text-center">
              <button
                type="button"
                onClick={handleOpenProductsPage}
                className="inline-flex items-center gap-2 bg-white hover:bg-emerald-50 text-forest-950 hover:text-emerald-900 border border-stone-300 hover:border-emerald-400 text-xs sm:text-sm font-bold px-6 py-3 rounded-xl transition shadow-sm"
              >
                <span>
                  {searchQuery.trim()
                    ? `Browse All ${filteredProducts.length} Matching Products`
                    : selectedCategory !== 'All'
                    ? `Browse All ${filteredProducts.length} in ${selectedCategory}`
                    : `Browse All ${products.length} Eco Products`}
                </span>
                <ArrowRight className="w-4 h-4 text-emerald-700" />
              </button>
            </div>
          )}
        </>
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
