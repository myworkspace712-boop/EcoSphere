import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Lock,
  LogOut,
  Eye,
  EyeOff,
  ShieldCheck,
  Building2,
  PackagePlus,
  Trash2,
  Copy,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Info,
  X,
  Search,
  Sparkles,
  Mail,
  Percent,
  DollarSign,
  Tag,
  Image as ImageIcon,
  Layers
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { apiUrl } from '../../lib/api';
import { AdminProductRecord, ProductCategory } from '../../types';
import { AdminDashboard } from './AdminDashboard';

const ADMIN_SECRET_STORAGE_KEY = 'ecosphere_admin_secret';

const PRODUCT_CATEGORIES: ProductCategory[] = [
  'Home & Kitchen',
  'Personal Care & Wellness',
  'Apparel & Footwear',
  'Zero Waste Essentials',
  'Eco Cleaning',
  'Outdoor & Everyday'
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function generateBrandIdSlug(brandName: string): string {
  const cleaned = brandName
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s_-]/g, '')
    .replace(/[\s-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');

  return cleaned ? `brand_${cleaned}` : '';
}

interface BannerState {
  type: 'success' | 'error' | 'info';
  title: string;
  message: string;
}

export const AdminOnboardingPage: React.FC = () => {
  const { currentUser, refreshProducts, showToast } = useApp();

  // Session-persisted admin secret (never sourced from VITE_* env vars)
  const [adminSecret, setAdminSecret] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem(ADMIN_SECRET_STORAGE_KEY);
    } catch {
      return null;
    }
  });

  // Lock screen state
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [lockError, setLockError] = useState<string | null>(null);

  // Optional view toggle for legacy admin operations when signed in as admin user
  const [showLegacyDashboard, setShowLegacyDashboard] = useState(false);

  // Catalog state
  const [adminProducts, setAdminProducts] = useState<AdminProductRecord[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [tableSearch, setTableSearch] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Inline banner feedback
  const [banner, setBanner] = useState<BannerState | null>(null);

  // Form state: Brand Details
  const [brandName, setBrandName] = useState('');
  const [brandId, setBrandId] = useState('');
  const [brandIdManuallyEdited, setBrandIdManuallyEdited] = useState(false);
  const [brandEmail, setBrandEmail] = useState('');
  const [commissionPercent, setCommissionPercent] = useState('15');

  // Form state: Product Details
  const [title, setTitle] = useState('');
  const [priceUsd, setPriceUsd] = useState('');
  const [category, setCategory] = useState<string>('Home & Kitchen');
  const [sku, setSku] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const formCardRef = useRef<HTMLDivElement | null>(null);
  const productTitleInputRef = useRef<HTMLInputElement | null>(null);

  const handleLockOut = (reason?: string) => {
    try {
      sessionStorage.removeItem(ADMIN_SECRET_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    setAdminSecret(null);
    setAdminProducts([]);
    setPasswordInput('');
    setConfirmDeleteId(null);
    setShowLegacyDashboard(false);
    setBanner(null);
    if (reason) {
      setLockError(reason);
    } else {
      setLockError(null);
      showToast('Admin Locked', 'Admin session cleared from this browser tab.', 'info');
    }
  };

  const fetchAdminProducts = async (secretToUse: string) => {
    setIsLoadingProducts(true);
    try {
      const res = await fetch(apiUrl('/api/admin/products'), {
        method: 'GET',
        headers: {
          'x-admin-secret': secretToUse
        }
      });

      if (res.status === 401) {
        handleLockOut('Your admin session expired or the secret is no longer valid. Please unlock again.');
        return;
      }

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = data?.error || 'Failed to load catalog products.';
        setBanner({ type: 'error', title: 'Unable to Load Catalog', message: msg });
        showToast('Catalog Load Failed', msg, 'warning');
        return;
      }

      setAdminProducts(Array.isArray(data) ? data : []);
    } catch (err: any) {
      const msg = err?.message || 'Network error while fetching admin catalog.';
      setBanner({ type: 'error', title: 'Connection Error', message: msg });
      showToast('Connection Error', msg, 'warning');
    } finally {
      setIsLoadingProducts(false);
    }
  };

  useEffect(() => {
    if (adminSecret) {
      void fetchAdminProducts(adminSecret);
    }
  }, [adminSecret]);

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = passwordInput.trim();
    if (!trimmed) {
      setLockError('Please enter your admin password.');
      return;
    }

    setIsVerifying(true);
    setLockError(null);

    try {
      const res = await fetch(apiUrl('/api/admin/verify'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-secret': trimmed
        }
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setLockError(data?.error || 'Invalid admin password. Please try again.');
        return;
      }

      try {
        sessionStorage.setItem(ADMIN_SECRET_STORAGE_KEY, trimmed);
      } catch {
        // ignore sessionStorage write failures in restricted environments
      }
      setAdminSecret(trimmed);
      setPasswordInput('');
      setBanner({
        type: 'success',
        title: 'Admin Dashboard Unlocked',
        message: 'You can now onboard partner brands, publish products to MongoDB, and manage the catalog.'
      });
      showToast('Admin Unlocked', 'Partner brand & product onboarding dashboard ready.', 'success');
    } catch (err: any) {
      setLockError(err?.message || 'Could not reach the backend server to verify credentials.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleBrandNameChange = (value: string) => {
    setBrandName(value);
    if (!brandIdManuallyEdited) {
      setBrandId(generateBrandIdSlug(value));
    }
  };

  const handleBrandIdChange = (value: string) => {
    setBrandId(value);
    setBrandIdManuallyEdited(value.trim().length > 0);
  };

  const handleResetForm = () => {
    setBrandName('');
    setBrandId('');
    setBrandIdManuallyEdited(false);
    setBrandEmail('');
    setCommissionPercent('15');
    setTitle('');
    setPriceUsd('');
    setCategory('Home & Kitchen');
    setSku('');
    setImageUrl('');
    setDescription('');
  };

  const handleReuseBrand = (product: AdminProductRecord) => {
    const reusedBrandName = product.brandName || product.companyName || '';
    const reusedBrandId = product.brandId || product.companyId || generateBrandIdSlug(reusedBrandName);
    const reusedEmail = product.brandEmail || '';
    const reusedCommission =
      typeof product.commissionPercent === 'number' && Number.isFinite(product.commissionPercent)
        ? String(product.commissionPercent)
        : '15';

    setBrandName(reusedBrandName);
    setBrandId(reusedBrandId);
    setBrandIdManuallyEdited(Boolean(reusedBrandId));
    setBrandEmail(reusedEmail);
    setCommissionPercent(reusedCommission);

    setBanner({
      type: 'info',
      title: `Reusing Brand: ${reusedBrandName}`,
      message: reusedEmail
        ? `Pre-filled brand details for ${reusedBrandName} (${reusedEmail}, ${reusedCommission}% commission). Enter the next product details below.`
        : `Pre-filled ${reusedBrandName}. Please enter a partner fulfillment email before saving.`
    });
    showToast('Brand Pre-filled', `Ready to add another product for ${reusedBrandName}.`, 'info');

    formCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => {
      productTitleInputRef.current?.focus();
    }, 250);
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminSecret) return;

    const cleanBrandName = brandName.trim();
    const cleanBrandId = (brandId.trim() || generateBrandIdSlug(cleanBrandName)).trim();
    const cleanBrandEmail = brandEmail.trim();
    const cleanTitle = title.trim();
    const parsedPrice = Number(priceUsd);
    const parsedCommission = commissionPercent.trim() === '' ? 15 : Number(commissionPercent);

    if (!cleanBrandName) {
      setBanner({ type: 'error', title: 'Validation Error', message: 'Brand Name is required.' });
      return;
    }
    if (!cleanBrandId) {
      setBanner({ type: 'error', title: 'Validation Error', message: 'Brand ID is required.' });
      return;
    }
    if (!cleanBrandEmail || !EMAIL_REGEX.test(cleanBrandEmail)) {
      setBanner({
        type: 'error',
        title: 'Validation Error',
        message: 'Please enter a valid Brand Fulfillment Email address.'
      });
      return;
    }
    if (!Number.isFinite(parsedCommission) || parsedCommission < 0 || parsedCommission > 100) {
      setBanner({
        type: 'error',
        title: 'Validation Error',
        message: 'Commission % must be a number between 0 and 100.'
      });
      return;
    }
    if (!cleanTitle) {
      setBanner({ type: 'error', title: 'Validation Error', message: 'Product Title is required.' });
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setBanner({
        type: 'error',
        title: 'Validation Error',
        message: 'Price in USD must be greater than $0.00.'
      });
      return;
    }

    setIsSubmitting(true);
    setBanner(null);

    try {
      const res = await fetch(apiUrl('/api/admin/products'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-secret': adminSecret
        },
        body: JSON.stringify({
          brandName: cleanBrandName,
          brandId: cleanBrandId,
          brandEmail: cleanBrandEmail,
          commissionPercent: parsedCommission,
          title: cleanTitle,
          priceUsd: parsedPrice,
          category: category.trim() || 'Home & Kitchen',
          sku: sku.trim() || undefined,
          imageUrl: imageUrl.trim() || undefined,
          description: description.trim() || undefined
        })
      });

      if (res.status === 401) {
        handleLockOut('Admin authorization failed. Please enter your admin secret again.');
        return;
      }

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const errMsg = data?.error || 'Could not save product to MongoDB.';
        setBanner({ type: 'error', title: 'Save Failed', message: errMsg });
        showToast('Save Failed', errMsg, 'warning');
        return;
      }

      const createdProduct = data as AdminProductRecord;
      setAdminProducts((prev) => [createdProduct, ...prev]);
      await refreshProducts();

      // Clear product fields while keeping workflow snappy
      setTitle('');
      setPriceUsd('');
      setSku('');
      setImageUrl('');
      setDescription('');

      const successMsg = `"${createdProduct.title}" ($${Number(createdProduct.priceUsd).toFixed(2)}) for ${createdProduct.brandName} has been published to the catalog.`;
      setBanner({
        type: 'success',
        title: 'Product Added Successfully',
        message: successMsg
      });
      showToast('Product Added', successMsg, 'success');
    } catch (err: any) {
      const errMsg = err?.message || 'Network error while saving product.';
      setBanner({ type: 'error', title: 'Network Error', message: errMsg });
      showToast('Network Error', errMsg, 'warning');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteProduct = async (product: AdminProductRecord) => {
    if (!adminSecret) return;
    const targetId = product._id || product.id;

    setDeletingId(targetId);
    setBanner(null);

    try {
      const res = await fetch(apiUrl(`/api/admin/products/${encodeURIComponent(targetId)}`), {
        method: 'DELETE',
        headers: {
          'x-admin-secret': adminSecret
        }
      });

      if (res.status === 401) {
        handleLockOut('Admin authorization failed. Please unlock again.');
        return;
      }

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const errMsg = data?.error || 'Could not delete product.';
        setBanner({ type: 'error', title: 'Delete Failed', message: errMsg });
        showToast('Delete Failed', errMsg, 'warning');
        return;
      }

      setAdminProducts((prev) =>
        prev.filter((item) => item._id !== targetId && item.id !== targetId)
      );
      setConfirmDeleteId(null);
      await refreshProducts();

      const msg = `"${product.title || product.name}" was removed from the catalog.`;
      setBanner({ type: 'success', title: 'Product Deleted', message: msg });
      showToast('Product Deleted', msg, 'info');
    } catch (err: any) {
      const errMsg = err?.message || 'Network error while deleting product.';
      setBanner({ type: 'error', title: 'Network Error', message: errMsg });
      showToast('Network Error', errMsg, 'warning');
    } finally {
      setDeletingId(null);
    }
  };

  const filteredProducts = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    if (!q) return adminProducts;
    return adminProducts.filter((p) => {
      const pTitle = (p.title || p.name || '').toLowerCase();
      const pBrand = (p.brandName || p.companyName || '').toLowerCase();
      const pBrandId = (p.brandId || p.companyId || '').toLowerCase();
      const pEmail = (p.brandEmail || '').toLowerCase();
      const pSku = (p.sku || '').toLowerCase();
      const pCategory = (p.category || '').toLowerCase();
      return (
        pTitle.includes(q) ||
        pBrand.includes(q) ||
        pBrandId.includes(q) ||
        pEmail.includes(q) ||
        pSku.includes(q) ||
        pCategory.includes(q)
      );
    });
  }, [adminProducts, tableSearch]);

  // ==================== LOCK SCREEN ====================
  if (!adminSecret) {
    return (
      <section className="max-w-md mx-auto px-4 py-16 sm:py-24 animate-in fade-in duration-300">
        <div className="bg-white rounded-3xl border border-stone-200 shadow-xl p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-forest-900 text-emerald-300 mx-auto flex items-center justify-center shadow-md">
              <Lock className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                <ShieldCheck className="w-3.5 h-3.5" />
                Protected Admin Route
              </span>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-forest-950">
                Admin Onboarding Access
              </h1>
              <p className="text-xs text-stone-600 leading-relaxed">
                Enter your server admin secret to add partner brands, publish products, and manage catalog items.
              </p>
            </div>
          </div>

          {lockError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span className="leading-relaxed">{lockError}</span>
            </div>
          )}

          <form onSubmit={handleUnlockSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="admin-secret-input"
                className="block text-xs font-bold text-stone-700"
              >
                Admin Password
              </label>
              <div className="relative">
                <input
                  id="admin-secret-input"
                  type={showPassword ? 'text' : 'password'}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Enter ADMIN_SECRET..."
                  autoComplete="current-password"
                  autoFocus
                  disabled={isVerifying}
                  className="w-full px-4 py-3 pr-11 rounded-xl border border-stone-300 bg-stone-50 focus:bg-white focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20 outline-none text-sm transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 p-1"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isVerifying}
              className="w-full py-3 px-4 rounded-xl bg-forest-900 hover:bg-forest-800 disabled:opacity-60 text-white font-bold text-sm transition shadow-md flex items-center justify-center gap-2"
            >
              {isVerifying ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Verifying...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4 text-emerald-300" />
                  <span>Unlock Admin Dashboard</span>
                </>
              )}
            </button>
          </form>

          <p className="text-[11px] text-center text-stone-500">
            Session stays unlocked in this browser tab only and clears automatically when closed or locked.
          </p>
        </div>
      </section>
    );
  }

  // ==================== UNLOCKED DASHBOARD ====================
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-in fade-in duration-300">
      {/* Top Admin Header */}
      <div className="bg-forest-950 text-white rounded-3xl p-6 sm:p-8 shadow-lg border border-forest-900 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300 bg-white/10 px-3 py-1 rounded-full border border-white/15">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Eco-Sphere Admin Console</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight">
            Partner Brand &amp; Product Onboarding
          </h1>
          <p className="text-xs sm:text-sm text-stone-300 max-w-2xl">
            Add verified partner brands and products directly to MongoDB. Brand fulfillment emails and commission rates remain private to this admin dashboard.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {currentUser?.role === 'admin' && (
            <button
              type="button"
              onClick={() => setShowLegacyDashboard((prev) => !prev)}
              className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15 text-xs font-semibold transition flex items-center gap-1.5"
            >
              <Layers className="w-3.5 h-3.5 text-emerald-300" />
              <span>{showLegacyDashboard ? 'Catalog Onboarding' : 'Operations Panel'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => adminSecret && fetchAdminProducts(adminSecret)}
            disabled={isLoadingProducts}
            className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-50 text-white border border-white/15 text-xs font-semibold transition flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingProducts ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => handleLockOut()}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition shadow-sm flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Lock / Log Out</span>
          </button>
        </div>
      </div>

      {showLegacyDashboard && currentUser?.role === 'admin' ? (
        <AdminDashboard />
      ) : (
        <>
          {/* Inline Status Banner */}
          {banner && (
            <div
              role="status"
              className={`rounded-2xl border p-4 flex items-start justify-between gap-3 shadow-sm ${
                banner.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  : banner.type === 'error'
                  ? 'bg-rose-50 border-rose-200 text-rose-950'
                  : 'bg-sky-50 border-sky-200 text-sky-950'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {banner.type === 'success' && (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                )}
                {banner.type === 'error' && (
                  <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                )}
                {banner.type === 'info' && (
                  <Info className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
                )}
                <div className="text-xs sm:text-sm">
                  <p className="font-bold">{banner.title}</p>
                  <p className="opacity-90 mt-0.5">{banner.message}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBanner(null)}
                className="p-1 rounded-lg opacity-70 hover:opacity-100 transition"
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Add Brand & Product Form */}
          <div
            ref={formCardRef}
            className="bg-white rounded-3xl border border-stone-200 shadow-sm overflow-hidden"
          >
            <div className="px-6 py-5 border-b border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-stone-50/70">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
                  <PackagePlus className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-serif text-lg sm:text-xl font-bold text-forest-950">
                    Add Partner Brand &amp; Product
                  </h2>
                  <p className="text-xs text-stone-500">
                    Fill in partner brand metadata and product listing details to publish immediately.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleResetForm}
                className="text-xs font-semibold text-stone-500 hover:text-stone-800 self-start sm:self-auto px-3 py-1.5 rounded-lg hover:bg-stone-200/60 transition"
              >
                Clear Form
              </button>
            </div>

            <form onSubmit={handleCreateProduct} className="p-6 space-y-6">
              {/* Brand Details Section */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 border-b border-stone-100 pb-2">
                  <Building2 className="w-4 h-4 text-emerald-700" />
                  <h3 className="text-sm font-bold text-forest-950 uppercase tracking-wide">
                    Brand Details
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Brand Name */}
                  <div className="space-y-1.5">
                    <label htmlFor="brandName" className="block text-xs font-bold text-stone-700">
                      Brand Name <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="brandName"
                      type="text"
                      required
                      value={brandName}
                      onChange={(e) => handleBrandNameChange(e.target.value)}
                      placeholder="e.g., EcoKitchen"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-stone-50 focus:bg-white focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15 outline-none text-sm transition"
                    />
                  </div>

                  {/* Brand ID */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label htmlFor="brandId" className="block text-xs font-bold text-stone-700">
                        Brand ID <span className="text-rose-600">*</span>
                      </label>
                      {brandIdManuallyEdited && brandName.trim() && (
                        <button
                          type="button"
                          onClick={() => {
                            setBrandIdManuallyEdited(false);
                            setBrandId(generateBrandIdSlug(brandName));
                          }}
                          className="text-[10px] font-semibold text-emerald-700 hover:underline"
                        >
                          Auto-slug
                        </button>
                      )}
                    </div>
                    <input
                      id="brandId"
                      type="text"
                      required
                      value={brandId}
                      onChange={(e) => handleBrandIdChange(e.target.value)}
                      placeholder="brand_ecokitchen"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-stone-50 focus:bg-white focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15 outline-none text-sm font-mono transition"
                    />
                  </div>

                  {/* Brand Fulfillment Email */}
                  <div className="space-y-1.5">
                    <label htmlFor="brandEmail" className="block text-xs font-bold text-stone-700">
                      Brand Fulfillment Email <span className="text-rose-600">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="brandEmail"
                        type="email"
                        required
                        value={brandEmail}
                        onChange={(e) => setBrandEmail(e.target.value)}
                        placeholder="orders@ecokitchen.com"
                        className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-stone-300 bg-stone-50 focus:bg-white focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15 outline-none text-sm transition"
                      />
                    </div>
                    <p className="text-[10px] text-stone-500">
                      Private — excluded from public <code>/api/products</code>.
                    </p>
                  </div>

                  {/* Commission % */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="commissionPercent"
                      className="block text-xs font-bold text-stone-700"
                    >
                      Commission % <span className="text-rose-600">*</span>
                    </label>
                    <div className="relative">
                      <input
                        id="commissionPercent"
                        type="number"
                        min={0}
                        max={100}
                        step="0.5"
                        required
                        value={commissionPercent}
                        onChange={(e) => setCommissionPercent(e.target.value)}
                        placeholder="15"
                        className="w-full pl-3.5 pr-9 py-2.5 rounded-xl border border-stone-300 bg-stone-50 focus:bg-white focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15 outline-none text-sm transition"
                      />
                      <Percent className="w-4 h-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2" />
                    </div>
                    <p className="text-[10px] text-stone-500">0–100% (default 15%).</p>
                  </div>
                </div>
              </div>

              {/* Product Details Section */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 border-b border-stone-100 pb-2">
                  <Tag className="w-4 h-4 text-emerald-700" />
                  <h3 className="text-sm font-bold text-forest-950 uppercase tracking-wide">
                    Product Details
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Product Title */}
                  <div className="space-y-1.5 md:col-span-2">
                    <label htmlFor="productTitle" className="block text-xs font-bold text-stone-700">
                      Product Title <span className="text-rose-600">*</span>
                    </label>
                    <input
                      ref={productTitleInputRef}
                      id="productTitle"
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g., Organic Bamboo Kitchen Brush Set"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-stone-50 focus:bg-white focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15 outline-none text-sm transition"
                    />
                  </div>

                  {/* Price in USD */}
                  <div className="space-y-1.5">
                    <label htmlFor="priceUsd" className="block text-xs font-bold text-stone-700">
                      Price in USD <span className="text-rose-600">*</span>
                    </label>
                    <div className="relative">
                      <DollarSign className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="priceUsd"
                        type="number"
                        min="0.01"
                        step="0.01"
                        required
                        value={priceUsd}
                        onChange={(e) => setPriceUsd(e.target.value)}
                        placeholder="24.99"
                        className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-stone-300 bg-stone-50 focus:bg-white focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15 outline-none text-sm transition"
                      />
                    </div>
                  </div>

                  {/* Category */}
                  <div className="space-y-1.5">
                    <label htmlFor="category" className="block text-xs font-bold text-stone-700">
                      Category
                    </label>
                    <select
                      id="category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-stone-50 focus:bg-white focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15 outline-none text-sm transition"
                    >
                      {PRODUCT_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* SKU (Optional) */}
                  <div className="space-y-1.5">
                    <label htmlFor="sku" className="block text-xs font-bold text-stone-700">
                      SKU <span className="text-stone-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      id="sku"
                      type="text"
                      value={sku}
                      onChange={(e) => setSku(e.target.value)}
                      placeholder="EK-BRUSH-001"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-stone-50 focus:bg-white focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15 outline-none text-sm font-mono transition"
                    />
                  </div>

                  {/* Image URL */}
                  <div className="space-y-1.5 md:col-span-3">
                    <label htmlFor="imageUrl" className="block text-xs font-bold text-stone-700">
                      Image URL
                    </label>
                    <div className="flex items-center gap-3">
                      <div className="relative flex-1">
                        <ImageIcon className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          id="imageUrl"
                          type="url"
                          value={imageUrl}
                          onChange={(e) => setImageUrl(e.target.value)}
                          placeholder="https://images.unsplash.com/..."
                          className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-stone-300 bg-stone-50 focus:bg-white focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15 outline-none text-sm transition"
                        />
                      </div>
                      {imageUrl.trim() && (
                        <img
                          src={imageUrl.trim()}
                          alt="Product preview"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).style.display = 'none';
                          }}
                          className="w-10 h-10 rounded-xl object-cover border border-stone-200 shrink-0 bg-stone-100"
                        />
                      )}
                    </div>
                  </div>

                  {/* Description */}
                  <div className="space-y-1.5 md:col-span-2 lg:col-span-4">
                    <label htmlFor="description" className="block text-xs font-bold text-stone-700">
                      Description
                    </label>
                    <textarea
                      id="description"
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Describe materials, sustainability certifications, and key product details..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-stone-50 focus:bg-white focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15 outline-none text-sm transition resize-y"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-end gap-3 border-t border-stone-100">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-800 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-sm transition shadow-md"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Saving to MongoDB...</span>
                    </>
                  ) : (
                    <>
                      <PackagePlus className="w-4 h-4" />
                      <span>Save Product to Catalog</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Existing Catalog Table */}
          <div className="bg-white rounded-3xl border border-stone-200 shadow-sm overflow-hidden">
            <div className="px-6 py-5 border-b border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-stone-50/70">
              <div>
                <h2 className="font-serif text-lg sm:text-xl font-bold text-forest-950">
                  Existing Catalog ({adminProducts.length})
                </h2>
                <p className="text-xs text-stone-500">
                  Use <strong>Reuse Brand</strong> to add multiple products for the same partner, or <strong>Delete</strong> to remove demo or outdated items.
                </p>
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={tableSearch}
                  onChange={(e) => setTableSearch(e.target.value)}
                  placeholder="Search title, brand, email, SKU..."
                  className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-stone-300 bg-white focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15 outline-none text-xs transition"
                />
              </div>
            </div>

            {isLoadingProducts ? (
              <div className="p-12 text-center text-stone-500 flex flex-col items-center gap-2">
                <RefreshCw className="w-6 h-6 animate-spin text-emerald-700" />
                <p className="text-xs font-medium">Loading catalog from MongoDB...</p>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="p-12 text-center text-stone-500 space-y-2">
                <p className="text-sm font-semibold text-stone-700">
                  {tableSearch.trim() ? 'No matching products found.' : 'No products in the catalog yet.'}
                </p>
                <p className="text-xs">
                  {tableSearch.trim()
                    ? 'Try clearing your search filter.'
                    : 'Use the onboarding form above to publish your first partner product.'}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-stone-200 bg-stone-50/80 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                      <th className="py-3.5 px-5">Product Title</th>
                      <th className="py-3.5 px-4">Brand Name</th>
                      <th className="py-3.5 px-4">Brand Email</th>
                      <th className="py-3.5 px-4">Commission %</th>
                      <th className="py-3.5 px-4">Price</th>
                      <th className="py-3.5 px-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 text-xs">
                    {filteredProducts.map((product) => {
                      const rowId = product._id || product.id;
                      const isDeleting = deletingId === rowId;
                      const isConfirming = confirmDeleteId === rowId;
                      const thumb = product.imageUrl || product.images?.[0];

                      return (
                        <tr
                          key={rowId}
                          className="hover:bg-stone-50/80 transition-colors align-middle"
                        >
                          {/* Product Title */}
                          <td className="py-3.5 px-5">
                            <div className="flex items-center gap-3 min-w-[220px]">
                              {thumb ? (
                                <img
                                  src={thumb}
                                  alt={product.title || product.name}
                                  className="w-10 h-10 rounded-xl object-cover border border-stone-200 shrink-0 bg-stone-100"
                                  loading="lazy"
                                />
                              ) : (
                                <div className="w-10 h-10 rounded-xl bg-stone-100 border border-stone-200 shrink-0 flex items-center justify-center text-stone-400">
                                  <ImageIcon className="w-4 h-4" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="font-bold text-stone-900 truncate max-w-[260px]">
                                  {product.title || product.name}
                                </p>
                                <div className="flex items-center gap-2 mt-0.5 text-[11px] text-stone-500">
                                  <span>{product.category}</span>
                                  {product.sku && (
                                    <span className="font-mono bg-stone-100 text-stone-600 px-1.5 py-0.5 rounded text-[10px]">
                                      SKU: {product.sku}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Brand Name */}
                          <td className="py-3.5 px-4">
                            <p className="font-semibold text-forest-950">
                              {product.brandName || product.companyName}
                            </p>
                            <p className="text-[11px] font-mono text-stone-500 mt-0.5">
                              {product.brandId || product.companyId}
                            </p>
                          </td>

                          {/* Brand Email */}
                          <td className="py-3.5 px-4">
                            {product.brandEmail ? (
                              <span className="text-stone-700 font-medium">
                                {product.brandEmail}
                              </span>
                            ) : (
                              <span className="text-stone-400 italic">Not set (demo item)</span>
                            )}
                          </td>

                          {/* Commission % */}
                          <td className="py-3.5 px-4">
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-900 border border-emerald-200 font-bold text-[11px]">
                              {Number(product.commissionPercent ?? 15)}%
                            </span>
                          </td>

                          {/* Price */}
                          <td className="py-3.5 px-4 font-bold text-forest-950 whitespace-nowrap">
                            ${Number(product.priceUsd ?? product.price ?? 0).toFixed(2)}
                          </td>

                          {/* Actions */}
                          <td className="py-3.5 px-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => handleReuseBrand(product)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 font-semibold text-xs transition"
                                title="Pre-fill this brand's details into the form above"
                              >
                                <Copy className="w-3.5 h-3.5" />
                                <span>Reuse Brand</span>
                              </button>

                              {isConfirming ? (
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    disabled={isDeleting}
                                    onClick={() => handleDeleteProduct(product)}
                                    className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold text-xs transition"
                                  >
                                    {isDeleting ? 'Deleting...' : 'Confirm'}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isDeleting}
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="px-2 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 font-semibold text-xs transition"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  disabled={isDeleting}
                                  onClick={() => setConfirmDeleteId(rowId)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold text-xs transition"
                                  title="Delete this product from MongoDB"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Delete</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
