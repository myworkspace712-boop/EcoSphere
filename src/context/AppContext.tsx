import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { 
  Company, 
  Product, 
  CartItem, 
  SupportedCurrency, 
  WorldwideDestination, 
  Order, 
  VendorSubOrder,
  AuditRecord, 
  AdminStats,
  User
} from '../types';
import { 
  INITIAL_COMPANIES, 
  INITIAL_PRODUCTS, 
  INITIAL_ORDERS, 
  INITIAL_AUDIT_LOGS, 
  CURRENCIES, 
  WORLDWIDE_DESTINATIONS 
} from '../data/mockData';
import {
  COOKIE_NAMES,
  CookiePreferences,
  getCookie,
  getCookieConsent,
  saveCookieConsent,
  syncFunctionalPreferenceCookies
} from '../utils/cookies';
import { apiUrl } from '../lib/api';

export type ViewType =
  | 'home'
  | 'store'
  | 'about'
  | 'contact'
  | 'terms'
  | 'privacy'
  | 'cookies'
  | 'admin'
  | 'account'
  | 'forgot-password'
  | 'reset-password';
export type AdminTabType = 'overview' | 'companies' | 'products' | 'orders' | 'audits' | 'compliance';

interface ToastInfo {
  id: string;
  title: string;
  message: string;
  type: 'success' | 'info' | 'warning';
}

interface AppContextType {
  // Navigation & View
  currentView: ViewType;
  setCurrentView: (view: ViewType) => void;
  activeAdminTab: AdminTabType;
  setActiveAdminTab: (tab: AdminTabType) => void;

  // User & Auth
  currentUser: User | null;
  login: (email: string, password: string) => Promise<{
    success: boolean;
    requiresVerification?: boolean;
    unverified?: boolean;
    error?: string;
    verificationToken?: string;
    verificationLink?: string;
    email?: string;
    details?: any;
    emailDelivery?: {
      success: boolean;
      previewUrl?: string | false;
      messageId?: string;
      isRealSmtp: boolean;
      error?: string;
    };
  }>;
  register: (name: string, email: string, password: string, country: string) => Promise<{ 
    success: boolean; 
    userCreated?: boolean;
    unverified?: boolean;
    error?: string;
    verificationToken?: string; 
    verificationLink?: string; 
    email?: string;
    details?: any;
    emailDelivery?: {
      success: boolean;
      previewUrl?: string | false;
      messageId?: string;
      isRealSmtp: boolean;
      error?: string;
    };
  }>;
  verifyEmailToken: (token: string) => Promise<boolean>;
  emailVerificationState: {
    status: 'idle' | 'verifying' | 'success' | 'error';
    message?: string;
    email?: string;
    token?: string;
    expired?: boolean;
  };
  clearEmailVerificationState: () => void;
  resendVerificationLink: (email?: string) => Promise<{
    link?: string;
    emailDelivery?: {
      success: boolean;
      previewUrl?: string | false;
      messageId?: string;
      isRealSmtp: boolean;
      error?: string;
    };
  } | null>;
  logout: () => void;
  deleteUserFromDb: (idOrEmail: string) => Promise<boolean>;
  resetAllUsersFromDb: () => Promise<boolean>;

  // Currency & Internationalization
  selectedCurrency: SupportedCurrency;
  setSelectedCurrency: (currency: SupportedCurrency) => void;
  formatPrice: (usdAmount: number) => string;
  convertPrice: (usdAmount: number) => number;

  // Worldwide Destination
  selectedDestination: WorldwideDestination;
  setSelectedDestination: (dest: WorldwideDestination) => void;

  // Catalog Data & Filters
  products: Product[];
  refreshProducts: () => Promise<void>;
  companies: Company[];
  orders: Order[];
  auditLogs: AuditRecord[];
  
  // Search & Filtering
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedCategory: string;
  setSelectedCategory: (cat: string) => void;
  selectedCompanyFilter: string;
  setSelectedCompanyFilter: (comp: string) => void;
  sortBy: 'featured' | 'price-low' | 'price-high' | 'rating' | 'eco-impact';
  setSortBy: (sort: 'featured' | 'price-low' | 'price-high' | 'rating' | 'eco-impact') => void;

  // Modals & Drawers
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  selectedProductModal: Product | null;
  setSelectedProductModal: (product: Product | null) => void;
  selectedCompanyModal: Company | null;
  setSelectedCompanyModal: (company: Company | null) => void;
  isCheckoutOpen: boolean;
  setIsCheckoutOpen: (open: boolean) => void;
  lastCompletedOrder: Order | null;
  setLastCompletedOrder: (order: Order | null) => void;

  // Cart operations
  cart: CartItem[];
  addToCart: (product: Product, quantity?: number) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotalUsd: number;
  packagingOption: string;
  setPackagingOption: (pkg: string) => void;

  // Admin Actions & Backend Sync
  stats: AdminStats;
  addCompany: (company: Omit<Company, 'id'>) => Promise<void>;
  updateCompanyAuditStatus: (companyId: string, status: Company['auditStatus'], notes?: string) => Promise<void>;
  addProduct: (product: Omit<Product, 'id'>) => Promise<void>;
  updateProduct: (product: Product) => Promise<void>;
  deleteProduct: (productId: string) => Promise<void>;
  updateOrderStatus: (orderId: string, status: Order['status']) => Promise<void>;
  updateSubOrderStatus: (subOrderId: string, status: Order['status'], vendorId?: string) => Promise<void>;
  registerDemoOrder: (order: Order) => void;
  runEcoAuditCheck: (companyId: string, inspectorName: string, notes: string) => Promise<void>;

  // Checkout & Order Placement
  submitOrder: (details: {
    customerName: string;
    customerEmail: string;
    shippingAddress: string;
    destinationCity: string;
    destinationCountry: string;
  }) => Promise<Order>;
  confirmStripeOrder: (
    orderId: string | undefined,
    paymentIntentId: string
  ) => Promise<{
    success: boolean;
    processing?: boolean;
    order?: Order;
    paymentMethod?: string;
    paidAt?: string;
    emailDelivery?: {
      success: boolean;
      error?: string;
      messageId?: string;
    };
    error?: string;
  }>;

  // Toast notifications
  toasts: ToastInfo[];
  showToast: (title: string, message: string, type?: 'success' | 'info' | 'warning') => void;
  removeToast: (id: string) => void;

  // Website Cookie Consent & Preferences
  cookieConsent: CookiePreferences | null;
  isCookieSettingsOpen: boolean;
  setIsCookieSettingsOpen: (open: boolean) => void;
  acceptAllCookies: () => void;
  acceptEssentialCookies: () => void;
  saveCustomCookiePreferences: (prefs: { functional: boolean; analytics: boolean }) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

// Module-level cache prevents duplicate verification calls (e.g., React StrictMode double-mount)
// from invalidating a token right after it was just verified.
const verificationRequestCache = new Map<string, Promise<{ ok: boolean; data: any }>>();

const getViewFromPath = (pathname: string): ViewType => {
  const normalized = pathname.replace(/\/+$/, '').toLowerCase() || '/';
  if (normalized === '/products') return 'store';
  if (normalized === '/about') return 'about';
  if (normalized === '/contact') return 'contact';
  if (normalized === '/terms' || normalized === '/terms-of-service') return 'terms';
  if (normalized === '/privacy' || normalized === '/privacy-policy') return 'privacy';
  if (normalized === '/cookies' || normalized === '/cookie-policy') return 'cookies';
  if (normalized === '/account') return 'account';
  if (normalized === '/admin') return 'admin';
  if (normalized === '/forgot-password') return 'forgot-password';
  if (normalized === '/reset-password') return 'reset-password';
  return 'home';
};

const getPathFromView = (view: ViewType): string => {
  switch (view) {
    case 'store':
      return '/products';
    case 'about':
      return '/about';
    case 'contact':
      return '/contact';
    case 'terms':
      return '/terms';
    case 'privacy':
      return '/privacy';
    case 'cookies':
      return '/cookies';
    case 'account':
      return '/account';
    case 'admin':
      return '/admin';
    case 'forgot-password':
      return '/forgot-password';
    case 'reset-password':
      return '/reset-password';
    case 'home':
    default:
      return '/';
  }
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentView, setCurrentViewState] = useState<ViewType>(() => getViewFromPath(window.location.pathname));

  const setCurrentView = (view: ViewType) => {
    setCurrentViewState(view);
    const targetPath = getPathFromView(view);
    if (window.location.pathname !== targetPath || window.location.search) {
      window.history.pushState({ view }, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const handlePopState = () => {
      setCurrentViewState(getViewFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);
  const [activeAdminTab, setActiveAdminTab] = useState<AdminTabType>('overview');
  const [cookieConsent, setCookieConsent] = useState<CookiePreferences | null>(() => getCookieConsent());
  const [isCookieSettingsOpen, setIsCookieSettingsOpen] = useState(false);

  const [selectedCurrency, setSelectedCurrency] = useState<SupportedCurrency>(() => {
    const consent = getCookieConsent();
    if (consent?.functional) {
      const savedCurrency = getCookie(COOKIE_NAMES.CURRENCY) as SupportedCurrency | null;
      if (savedCurrency && savedCurrency in CURRENCIES) {
        return savedCurrency;
      }
    }
    return 'USD';
  });

  const [selectedDestination, setSelectedDestination] = useState<WorldwideDestination>(() => {
    const consent = getCookieConsent();
    if (consent?.functional) {
      const savedDestCode = getCookie(COOKIE_NAMES.DESTINATION);
      const match = WORLDWIDE_DESTINATIONS.find((d) => d.code === savedDestCode);
      if (match) return match;
    }
    return WORLDWIDE_DESTINATIONS[0];
  });

  useEffect(() => {
    syncFunctionalPreferenceCookies(cookieConsent, selectedCurrency, selectedDestination.code);
  }, [cookieConsent, selectedCurrency, selectedDestination.code]);

  // Auth state with localStorage persistence
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('ecosphere_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [companies, setCompanies] = useState<Company[]>(INITIAL_COMPANIES);
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [auditLogs, setAuditLogs] = useState<AuditRecord[]>(INITIAL_AUDIT_LOGS);

  const [cart, setCart] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem('ecosphere_cart');
    return saved ? JSON.parse(saved) : [
      { product: INITIAL_PRODUCTS[0], quantity: 1 },
      { product: INITIAL_PRODUCTS[2], quantity: 1 }
    ];
  });

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedCompanyFilter, setSelectedCompanyFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'featured' | 'price-low' | 'price-high' | 'rating' | 'eco-impact'>('featured');

  // Modal states
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [selectedProductModal, setSelectedProductModal] = useState<Product | null>(null);
  const [selectedCompanyModal, setSelectedCompanyModal] = useState<Company | null>(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [lastCompletedOrder, setLastCompletedOrder] = useState<Order | null>(null);

  // Cart customization
  const [packagingOption, setPackagingOption] = useState<string>('Mushroom Mycelium Packaging');

  // Toasts
  const [toasts, setToasts] = useState<ToastInfo[]>([]);

  const refreshProducts = async () => {
    try {
      const res = await fetch(apiUrl('/api/products'));
      if (res.ok) {
        const prodRes = await res.json();
        if (Array.isArray(prodRes)) {
          setProducts(prodRes);
        }
      }
    } catch (err) {
      console.warn('Could not refresh products from backend:', err);
    }
  };

  // Fetch from backend API on mount
  useEffect(() => {
    const loadBackendData = async () => {
      try {
        const [compRes, prodRes, ordRes, audRes] = await Promise.all([
          fetch(apiUrl('/api/companies')).then((r) => r.ok ? r.json() : null),
          fetch(apiUrl('/api/products')).then((r) => r.ok ? r.json() : null),
          fetch(apiUrl('/api/orders')).then((r) => r.ok ? r.json() : null),
          fetch(apiUrl('/api/audits')).then((r) => r.ok ? r.json() : null),
        ]);

        if (Array.isArray(compRes)) setCompanies(compRes);
        if (Array.isArray(prodRes)) setProducts(prodRes);
        if (Array.isArray(ordRes)) setOrders(ordRes);
        if (Array.isArray(audRes)) setAuditLogs(audRes);
      } catch (err) {
        console.warn('Backend server not yet ready, using local initial data:', err);
      }
    };

    loadBackendData();
  }, []);

  const [emailVerificationState, setEmailVerificationState] = useState<{
    status: 'idle' | 'verifying' | 'success' | 'error';
    message?: string;
    email?: string;
    token?: string;
    expired?: boolean;
  }>({ status: 'idle' });

  const lastVerifiedTsRef = useRef<number>(0);
  const lastPasswordResetTsRef = useRef<number>(0);
  const tabIdRef = useRef<string>(`tab_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`);
  const verificationRedirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearEmailVerificationState = () => {
    if (verificationRedirectTimerRef.current) {
      clearTimeout(verificationRedirectTimerRef.current);
      verificationRedirectTimerRef.current = null;
    }
    setEmailVerificationState({ status: 'idle' });
  };

  const navigateToHomepageAfterVerification = (user: User, showSuccessToast = true) => {
    setCurrentUser(user);
    setEmailVerificationState({ status: 'idle' });
    const targetView: ViewType = user.role === 'admin' ? 'admin' : 'home';
    const targetPath = getPathFromView(targetView);
    if (user.role === 'admin') {
      setActiveAdminTab('orders');
    }
    setCurrentViewState(targetView);
    if (window.location.pathname !== targetPath || window.location.search) {
      window.history.replaceState({ view: targetView }, '', targetPath);
    }
    if (showSuccessToast) {
      showToast(
        'Email Verified! 🌱',
        user.role === 'admin'
          ? 'Welcome, Admin! You have been directed to the Admin Dashboard.'
          : 'Your eco account is now active.',
        'success'
      );
    }
  };

  // Listen for email verification completed in another tab so the original tab redirects straight to the homepage
  useEffect(() => {
    const handleCrossTabVerified = (user: User, ts: number) => {
      if (!user || (ts && ts <= lastVerifiedTsRef.current)) return;
      lastVerifiedTsRef.current = ts || Date.now();
      navigateToHomepageAfterVerification(user, true);
      try {
        window.focus();
      } catch {
        // Ignore browser focus restrictions
      }
    };

    const handleCrossTabPasswordReset = (ts: number) => {
      if (window.location.pathname.includes('/reset-password')) return;
      if (ts && ts <= lastPasswordResetTsRef.current) return;
      lastPasswordResetTsRef.current = ts || Date.now();
      setCurrentViewState('account');
      if (window.location.pathname !== '/account' || window.location.search) {
        window.history.replaceState({ view: 'account' }, '', '/account');
      }
      showToast('Password Updated!', 'Your password has been reset. You can now sign in with your new password.', 'success');
    };

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel('ecosphere_auth_channel');
      channel.onmessage = (event) => {
        const payload = event.data;
        if (payload?.senderTabId === tabIdRef.current) return;
        if (payload?.type === 'EMAIL_VERIFIED' && payload.user) {
          handleCrossTabVerified(payload.user, payload.ts || Date.now());
          channel?.postMessage({ type: 'ORIGINAL_TAB_ACK', ts: payload.ts, senderTabId: tabIdRef.current });
        } else if (payload?.type === 'PASSWORD_RESET') {
          if (window.location.pathname.includes('/reset-password')) return;
          handleCrossTabPasswordReset(payload.ts || Date.now());
          channel?.postMessage({ type: 'PASSWORD_RESET_ACK', ts: payload.ts, senderTabId: tabIdRef.current });
        }
      };
    }

    const handleStorage = (event: StorageEvent) => {
      if (event.key === 'ecosphere_email_verified' && event.newValue) {
        try {
          const parsed = JSON.parse(event.newValue);
          if (parsed?.senderTabId === tabIdRef.current) return;
          if (parsed?.user) {
            handleCrossTabVerified(parsed.user, parsed.ts || Date.now());
          }
        } catch {
          // Ignore malformed storage payload
        }
      } else if (event.key === 'ecosphere_password_reset' && event.newValue) {
        try {
          const parsed = JSON.parse(event.newValue);
          if (parsed?.senderTabId === tabIdRef.current) return;
          handleCrossTabPasswordReset(parsed?.ts || Date.now());
        } catch {
          // Ignore malformed storage payload
        }
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
      channel?.close();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token') || params.get('verify_token');
    const emailParam = params.get('email') || undefined;
    const isVerifyRoute = window.location.pathname.includes('/verify-email');
    const isResetRoute = window.location.pathname.includes('/reset-password');
    if (token && !isResetRoute) {
      verifyEmailToken(token, () => cancelled);
    } else if (isVerifyRoute) {
      setEmailVerificationState({
        status: 'error',
        email: emailParam,
        message: 'No verification token found. Please click the "Verify Account" link in your verification email.'
      });
    }
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('ecosphere_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('ecosphere_user');
    }
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem('ecosphere_cart', JSON.stringify(cart));
  }, [cart]);

  const showToast = (title: string, message: string, type: 'success' | 'info' | 'warning' = 'success') => {
    const id = Date.now().toString() + Math.random().toString().slice(2, 6);
    setToasts((prev) => [...prev, { id, title, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const acceptAllCookies = () => {
    const saved = saveCookieConsent({ functional: true, analytics: true });
    setCookieConsent(saved);
    setIsCookieSettingsOpen(false);
    showToast(
      'Cookies Accepted',
      'All website cookie preferences have been saved. You can update them anytime from Cookie Preferences.',
      'success'
    );
  };

  const acceptEssentialCookies = () => {
    const saved = saveCookieConsent({ functional: false, analytics: false });
    setCookieConsent(saved);
    setIsCookieSettingsOpen(false);
    showToast(
      'Essential Cookies Only',
      'Only strictly necessary cookies remain active. Non-essential website cookies have been cleared.',
      'info'
    );
  };

  const saveCustomCookiePreferences = (prefs: { functional: boolean; analytics: boolean }) => {
    const saved = saveCookieConsent(prefs);
    setCookieConsent(saved);
    setIsCookieSettingsOpen(false);
    showToast(
      'Cookie Preferences Saved',
      'Your website cookie settings have been updated.',
      'success'
    );
  };

  // Auth Operations
  const login = async (email: string, password: string) => {
    try {
      const res = await fetch(apiUrl('/api/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (res.ok && data.requiresVerification) {
        showToast('Verification Email Dispatched ✉️', `Verification email sent to ${data.email || email}! Check your inbox within 5 minutes to sign in.`, 'success');
        return {
          success: true,
          requiresVerification: true,
          unverified: Boolean(data.unverified),
          verificationToken: data.verificationToken,
          verificationLink: data.verificationLink || `${window.location.origin}/verify-email?token=${data.verificationToken}&email=${encodeURIComponent(data.email || email)}`,
          email: data.email || email,
          emailDelivery: data.emailDelivery
        };
      } else if (res.ok && data.user) {
        setCurrentUser(data.user);
        if (data.user.role === 'admin') {
          setActiveAdminTab('orders');
          setCurrentView('admin');
        }
        showToast('Signed In', data.message || `Welcome back, ${data.user.name}!`, 'success');
        return { success: true };
      } else if (data.requiresVerification || data.unverified) {
        showToast('Verification Action Required', data.error || 'Please check your inbox to verify your email.', 'warning');
        return {
          success: false,
          requiresVerification: true,
          unverified: Boolean(data.unverified),
          error: data.error,
          verificationToken: data.verificationToken,
          verificationLink: data.verificationLink || (data.verificationToken ? `${window.location.origin}/verify-email?token=${data.verificationToken}&email=${encodeURIComponent(data.email || email)}` : undefined),
          email: data.email || email,
          details: data.details
        };
      } else {
        showToast('Sign In Failed', data.error || 'Invalid email or password.', 'warning');
        return { success: false, error: data.error };
      }
    } catch (err: any) {
      console.warn('Backend login error:', err);
      showToast('Error', err.message || 'Unable to reach authentication server.', 'warning');
      return { success: false, error: err.message || 'Network error' };
    }
  };

  const register = async (name: string, email: string, password: string, country: string) => {
    try {
      const res = await fetch(apiUrl('/api/auth/register'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, country })
      });
      const data = await res.json();
      if (res.ok) {
        showToast('Verification Email Dispatched ✉️', `Verification email accepted by relay for ${email}! Check inbox or spam folder.`, 'success');
        return { 
          success: true, 
          verificationToken: data.verificationToken, 
          verificationLink: data.verificationLink || `${window.location.origin}/verify-email?token=${data.verificationToken}`,
          email,
          emailDelivery: data.emailDelivery
        };
      } else {
        if (data.userCreated || data.unverified) {
          showToast('Verification Action Required', data.error || 'Account created, but verification email delivery failed.', 'warning');
          return {
            success: false,
            userCreated: Boolean(data.userCreated),
            unverified: Boolean(data.unverified),
            error: data.error,
            verificationToken: data.verificationToken,
            verificationLink: data.verificationLink || (data.verificationToken ? `${window.location.origin}/verify-email?token=${data.verificationToken}` : undefined),
            email: data.email || email,
            details: data.details
          };
        }
        showToast('Registration Failed', data.error || 'Could not register user.', 'warning');
        return { success: false, error: data.error };
      }
    } catch (err: any) {
      console.error('Backend register error:', err);
      showToast('Registration Failed', err.message || 'Unable to connect to authentication server.', 'warning');
      return { 
        success: false, 
        error: err.message || 'Network error'
      };
    }
  };

  const verifyEmailToken = async (token: string, isCancelled?: () => boolean): Promise<boolean> => {
    const params = new URLSearchParams(window.location.search);
    const emailParam = params.get('email') || undefined;
    setEmailVerificationState({ status: 'verifying', email: emailParam, token });
    try {
      let requestPromise = verificationRequestCache.get(token);
      if (!requestPromise) {
        requestPromise = fetch(apiUrl(`/api/auth/verify-email?token=${encodeURIComponent(token)}${emailParam ? `&email=${encodeURIComponent(emailParam)}` : ''}`), {
          method: 'GET'
        }).then(async (res) => ({
          ok: res.ok,
          data: await res.json()
        }));
        verificationRequestCache.set(token, requestPromise);
      }

      const { ok, data } = await requestPromise;
      if (isCancelled?.()) {
        return ok && Boolean(data.user);
      }

      if (ok && data.user) {
        const verifiedAt = Date.now();
        lastVerifiedTsRef.current = verifiedAt;
        localStorage.setItem('ecosphere_user', JSON.stringify(data.user));
        localStorage.setItem('ecosphere_email_verified', JSON.stringify({ user: data.user, ts: verifiedAt, senderTabId: tabIdRef.current }));

        let originalTabAcked = false;
        if (typeof BroadcastChannel !== 'undefined') {
          const channel = new BroadcastChannel('ecosphere_auth_channel');
          await new Promise<void>((resolve) => {
            const timeoutId = setTimeout(() => {
              channel.close();
              resolve();
            }, 250);

            channel.onmessage = (event) => {
              if (event.data?.type === 'ORIGINAL_TAB_ACK' && event.data?.ts === verifiedAt && event.data?.senderTabId !== tabIdRef.current) {
                originalTabAcked = true;
                clearTimeout(timeoutId);
                channel.close();
                resolve();
              }
            };

            channel.postMessage({ type: 'EMAIL_VERIFIED', user: data.user, ts: verifiedAt, senderTabId: tabIdRef.current });
          });
        }

        if (isCancelled?.()) {
          return true;
        }

        // Show verification confirmation with 3-second timer before returning to the original email tab
        setCurrentUser(data.user);
        setEmailVerificationState({
          status: 'success',
          message: data.message || 'Email successfully verified! Your account is now active.'
        });
        if (!originalTabAcked) {
          showToast('Email Verified! 🌱', 'Your eco account is now active.', 'success');
        }

        if (verificationRedirectTimerRef.current) {
          clearTimeout(verificationRedirectTimerRef.current);
        }
        verificationRedirectTimerRef.current = setTimeout(() => {
          verificationRedirectTimerRef.current = null;
          navigateToHomepageAfterVerification(data.user, false);

          // Close this verification tab after 3 seconds to return to the original email tab
          if (originalTabAcked || window.opener || window.history.length <= 2) {
            try {
              if (window.opener && !window.opener.closed) {
                window.opener.focus();
              }
              window.close();
            } catch {
              // Browser prevented closing the tab; it is already redirected to the homepage
            }
          }
        }, 3000);

        return true;
      } else {
        verificationRequestCache.delete(token);
        const errorMsg = data.error || 'Invalid or expired verification link.';
        setEmailVerificationState({ 
          status: 'error', 
          message: errorMsg,
          email: data.email || emailParam,
          token,
          expired: Boolean(data.expired)
        });
        showToast(data.expired ? 'Link Expired (5 min limit)' : 'Verification Failed', errorMsg, 'warning');
        return false;
      }
    } catch (e: any) {
      verificationRequestCache.delete(token);
      if (isCancelled?.()) return false;
      console.warn('Verification request error:', e);
      const errorMsg = 'Could not reach server to verify token.';
      setEmailVerificationState({ status: 'error', message: errorMsg, email: emailParam, token });
      showToast('Error', errorMsg, 'warning');
      return false;
    }
  };

  const resendVerificationLink = async (targetEmail?: string) => {
    try {
      const emailToSend = targetEmail || emailVerificationState.email;
      const tokenToSend = emailVerificationState.token;
      const res = await fetch(apiUrl('/api/auth/resend-verification'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailToSend, token: tokenToSend })
      });
      const data = await res.json();
      if (res.ok) {
        const destination = data.email || emailToSend || 'your email';
        showToast('Verification Email Dispatched ✉️', `Fresh verification email resent to ${destination}! (Valid for 5 mins)`, 'success');
        setEmailVerificationState((prev) => ({
          ...prev,
          email: data.email || destination,
          token: data.verificationToken || prev.token,
          message: `A fresh verification email has been sent to ${data.email || destination}. Please check your inbox and click "Verify Account" within 5 minutes.`
        }));
        return {
          link: data.verificationLink || `${window.location.origin}/verify-email?token=${data.verificationToken}`,
          emailDelivery: data.emailDelivery
        };
      } else {
        showToast('Resend Failed', data.error || 'Could not resend verification link.', 'warning');
        return null;
      }
    } catch (e: any) {
      console.error('Resend error:', e);
      showToast('Resend Failed', e.message || 'Could not reach server to resend verification link.', 'warning');
      return null;
    }
  };

  const logout = () => {
    setCurrentUser(null);
    if (currentView === 'admin') {
      setCurrentView('home');
    }
    showToast('Signed Out', 'You have been safely signed out.', 'info');
  };

  const deleteUserFromDb = async (idOrEmail: string): Promise<boolean> => {
    try {
      const res = await fetch(apiUrl(`/api/auth/users/${encodeURIComponent(idOrEmail)}`), {
        method: 'DELETE'
      });
      const data = await res.json();
      if (res.ok) {
        if (currentUser && (currentUser.id === idOrEmail || currentUser.email.toLowerCase() === idOrEmail.toLowerCase())) {
          setCurrentUser(null);
        }
        showToast('User Deleted', data.message || `User ${idOrEmail} deleted from file database.`, 'info');
        return true;
      } else {
        showToast('Delete Failed', data.error || 'Could not delete user.', 'warning');
        return false;
      }
    } catch (e) {
      console.warn('Failed to delete user:', e);
      showToast('Error', 'Could not connect to server to delete user.', 'warning');
      return false;
    }
  };

  const resetAllUsersFromDb = async (): Promise<boolean> => {
    try {
      const res = await fetch(apiUrl('/api/auth/users/reset'), {
        method: 'POST'
      });
      const data = await res.json();
      if (res.ok) {
        setCurrentUser(null);
        showToast('Database Reset', data.message || 'All users cleared from file database.', 'info');
        return true;
      } else {
        showToast('Reset Failed', data.error || 'Could not reset users.', 'warning');
        return false;
      }
    } catch (e) {
      console.warn('Failed to reset users:', e);
      showToast('Error', 'Could not connect to server to reset users.', 'warning');
      return false;
    }
  };

  // Currency conversion helpers
  const convertPrice = (usdAmount: number): number => {
    const rate = CURRENCIES[selectedCurrency]?.rateAgainstUsd || 1.0;
    return usdAmount * rate;
  };

  const formatPrice = (usdAmount: number): string => {
    const curr = CURRENCIES[selectedCurrency] || CURRENCIES.USD;
    const converted = usdAmount * curr.rateAgainstUsd;
    if (curr.code === 'JPY') {
      return `${curr.symbol}${Math.round(converted).toLocaleString()}`;
    }
    return `${curr.symbol}${converted.toFixed(2)}`;
  };

  // Cart operations
  const addToCart = (product: Product, quantity = 1) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { product, quantity }];
    });
    showToast('Added to Bag', `${quantity}x ${product.name} from ${product.companyName}`, 'success');
  };

  const updateCartQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item
      )
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
    showToast('Removed from Bag', 'Item removed', 'info');
  };

  const clearCart = () => setCart([]);

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const cartSubtotalUsd = cart.reduce((acc, item) => acc + item.product.price * item.quantity, 0);

  // Backend Synchronized Admin Actions
  const addCompany = async (newComp: Omit<Company, 'id'>) => {
    try {
      const res = await fetch(apiUrl('/api/companies'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newComp)
      });
      if (res.ok) {
        const savedCompany = await res.json();
        setCompanies((prev) => [savedCompany, ...prev]);
        showToast('Eco Brand Registered in Backend', `${savedCompany.name} (${savedCompany.state}) persisted to database.`, 'success');
        return;
      }
    } catch (e) {
      console.warn('Backend write failed, saving locally:', e);
    }

    const fallback: Company = { ...newComp, id: `comp-${Date.now()}` };
    setCompanies((prev) => [fallback, ...prev]);
    showToast('Eco Brand Registered', `${fallback.name} (${fallback.state}) saved.`, 'success');
  };

  const updateCompanyAuditStatus = async (companyId: string, status: Company['auditStatus'], notes?: string) => {
    try {
      const res = await fetch(apiUrl(`/api/companies/${companyId}/status`), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, notes })
      });
      if (res.ok) {
        const updated = await res.json();
        setCompanies((prev) => prev.map((c) => (c.id === companyId ? updated : c)));
        if (notes) {
          const auditsRes = await fetch(apiUrl('/api/audits')).then((r) => r.ok ? r.json() : null);
          if (auditsRes) setAuditLogs(auditsRes);
        }
        showToast('Status Updated on Backend', `Status updated to ${status}`, 'info');
        return;
      }
    } catch (e) {
      console.warn('Backend update failed, saving locally:', e);
    }

    setCompanies((prev) =>
      prev.map((c) => (c.id === companyId ? { ...c, auditStatus: status } : c))
    );
    showToast('Status Updated', `Status changed to ${status}`, 'info');
  };

  const addProduct = async (newProd: Omit<Product, 'id'>) => {
    try {
      const res = await fetch(apiUrl('/api/products'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newProd)
      });
      if (res.ok) {
        const saved = await res.json();
        setProducts((prev) => [saved, ...prev]);
        showToast('Product Added in Backend', `${saved.name} saved to catalog.`, 'success');
        return;
      }
    } catch (e) {
      console.warn('Backend write failed, saving locally:', e);
    }

    const fallback: Product = { ...newProd, id: `prod-${Date.now()}` };
    setProducts((prev) => [fallback, ...prev]);
    showToast('Product Added', `${fallback.name} added to catalog.`, 'success');
  };

  const updateProduct = async (updated: Product) => {
    try {
      const res = await fetch(apiUrl(`/api/products/${updated.id}`), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated)
      });
      if (res.ok) {
        const saved = await res.json();
        setProducts((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
        showToast('Product Updated on Backend', `${saved.name} updated.`, 'info');
        return;
      }
    } catch (e) {
      console.warn('Backend write failed, updating locally:', e);
    }

    setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    showToast('Product Updated', `${updated.name} updated.`, 'info');
  };

  const deleteProduct = async (productId: string) => {
    try {
      const res = await fetch(apiUrl(`/api/products/${productId}`), {
        method: 'DELETE'
      });
      if (res.ok) {
        setProducts((prev) => prev.filter((p) => p.id !== productId));
        showToast('Product Removed on Backend', 'Deleted from catalog.', 'warning');
        return;
      }
    } catch (e) {
      console.warn('Backend delete failed, removing locally:', e);
    }

    setProducts((prev) => prev.filter((p) => p.id !== productId));
    showToast('Product Removed', 'Removed from catalog.', 'warning');
  };

  const deriveParentStatus = (subOrders: VendorSubOrder[]): Order['status'] => {
    if (subOrders.length === 0) return 'Processing';
    if (subOrders.every((s) => s.status === 'Delivered')) return 'Delivered';
    if (subOrders.every((s) => s.status === 'Shipped Carbon-Neutral' || s.status === 'Delivered')) {
      return 'Shipped Carbon-Neutral';
    }
    if (
      subOrders.every(
        (s) => s.status === 'Eco-Packed' || s.status === 'Shipped Carbon-Neutral' || s.status === 'Delivered'
      )
    ) {
      return 'Eco-Packed';
    }
    return 'Processing';
  };

  const updateOrderStatus = async (orderId: string, status: Order['status']) => {
    try {
      const res = await fetch(apiUrl(`/api/orders/${orderId}/status`), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        const updated = await res.json();
        setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
        showToast('Order Status Updated on Backend', `Marked as ${status}`, 'info');
        return;
      }
    } catch (e) {
      console.warn('Backend update failed:', e);
    }

    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status,
              subOrders: o.subOrders?.map((sub) => ({ ...sub, status }))
            }
          : o
      )
    );
    showToast('Order Status Updated', `Status changed to ${status}`, 'info');
  };

  const updateSubOrderStatus = async (subOrderId: string, status: Order['status'], vendorId?: string) => {
    const endpoint = vendorId
      ? `/api/vendors/${encodeURIComponent(vendorId)}/sub-orders/${encodeURIComponent(subOrderId)}/status`
      : `/api/sub-orders/${encodeURIComponent(subOrderId)}/status`;

    try {
      const res = await fetch(apiUrl(endpoint), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.parentOrder) {
          setOrders((prev) =>
            prev.map((o) => (o.id === data.parentOrder.id ? data.parentOrder : o))
          );
          showToast(
            'Vendor Sub-Order Updated',
            `${data.subOrder?.vendorName || 'Vendor'} fulfillment marked as ${status}`,
            'info'
          );
          return;
        }
      }
    } catch (e) {
      console.warn('Backend sub-order update failed, updating locally:', e);
    }

    setOrders((prev) =>
      prev.map((order) => {
        if (!order.subOrders || !order.subOrders.some((s) => s.id === subOrderId)) {
          return order;
        }
        const updatedSubs = order.subOrders.map((sub) =>
          sub.id === subOrderId && (!vendorId || sub.vendorId === vendorId)
            ? { ...sub, status }
            : sub
        );
        return {
          ...order,
          subOrders: updatedSubs,
          status: deriveParentStatus(updatedSubs)
        };
      })
    );
    showToast('Vendor Sub-Order Updated', `Fulfillment marked as ${status}`, 'info');
  };

  const registerDemoOrder = (order: Order) => {
    setOrders((prev) => [order, ...prev.filter((o) => o.id !== order.id)]);
  };

  const runEcoAuditCheck = async (companyId: string, inspectorName: string, notes: string) => {
    try {
      const res = await fetch(apiUrl('/api/audits'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companyId, inspector: inspectorName, notes })
      });
      if (res.ok) {
        const newLog = await res.json();
        setAuditLogs((prev) => [newLog, ...prev]);
        const compRes = await fetch(apiUrl('/api/companies')).then((r) => r.ok ? r.json() : null);
        if (compRes) setCompanies(compRes);
        showToast('Eco Audit Executed on Backend', `${newLog.companyName} scored ${newLog.complianceRating}/100`, 'success');
        return;
      }
    } catch (e) {
      console.warn('Backend audit failed:', e);
    }

    const comp = companies.find((c) => c.id === companyId);
    if (!comp) return;
    const score = 98;
    const newLog: AuditRecord = {
      id: `aud-${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      companyName: comp.name,
      companyId: comp.id,
      inspector: inspectorName || 'Eco Compliance Officer',
      criteriaChecked: 'Strict eco registration & verified green supply chain',
      complianceRating: score,
      status: 'PASSED',
      notes: notes || 'Verified supply chain and zero single-use plastics.',
      verificationEvidence: `Audit Registry ID: #VER-ECO-${Date.now().toString().slice(-6)}`
    };
    setAuditLogs((prev) => [newLog, ...prev]);
    showToast('Eco Audit Complete', `${comp.name} scored ${score}/100`, 'success');
  };

  const submitOrder = async (details: {
    customerName: string;
    customerEmail: string;
    shippingAddress: string;
    destinationCity: string;
    destinationCountry: string;
  }): Promise<Order> => {
    const dest = WORLDWIDE_DESTINATIONS.find((d) => d.name === details.destinationCountry) || selectedDestination;
    const shippingFee = cartSubtotalUsd >= dest.freeShippingThresholdUsd ? 0 : dest.shippingCostUsd;
    const packagingCost = packagingOption.includes('Mushroom') ? 3.0 : 0.0;
    const totalUsd = cartSubtotalUsd + shippingFee + packagingCost;

    const totalPlastic = cart.reduce((sum, item) => sum + (item.product.plasticSavedLbs || 1.5) * item.quantity, 0);
    const totalCo2 = cart.reduce((sum, item) => sum + (item.product.co2OffsetKg || 4.0) * item.quantity, 0);

    const payload = {
      customerName: details.customerName,
      customerEmail: details.customerEmail,
      destinationCountry: details.destinationCountry,
      destinationCity: details.destinationCity,
      shippingAddress: details.shippingAddress,
      items: [...cart],
      subtotal: cartSubtotalUsd,
      shippingFee,
      packagingOption,
      total: totalUsd,
      currency: selectedCurrency,
      plasticEliminatedLbs: Number(totalPlastic.toFixed(1)),
      co2OffsetKg: Number(totalCo2.toFixed(1))
    };

    try {
      const res = await fetch(apiUrl('/api/orders'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const savedOrder: Order = await res.json();
        setOrders((prev) => [savedOrder, ...prev]);
        setLastCompletedOrder(savedOrder);
        clearCart();
        setIsCheckoutOpen(false);

        // Update current user's environmental tally if logged in
        if (currentUser) {
          setCurrentUser((prev) => prev ? ({
            ...prev,
            plasticDivertedLbs: Number((prev.plasticDivertedLbs + totalPlastic).toFixed(1))
          }) : null);
        }

        const emailSent = Boolean((savedOrder as any).emailDelivery?.success);
        showToast(
          'Eco Order Placed in Backend Database!',
          emailSent
            ? `Order ${savedOrder.orderNumber} saved and confirmation email sent to ${savedOrder.customerEmail}.`
            : `Order ${savedOrder.orderNumber} saved successfully!`,
          'success'
        );
        return savedOrder;
      }
    } catch (e) {
      console.warn('Backend order placement failed, saving locally:', e);
    }

    const existingOrderNumbers = new Set(orders.map((o) => o.orderNumber));
    const dateStamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const fallbackId =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `ord-${crypto.randomUUID()}`
        : `ord-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    let fallbackOrderNumber = '';
    do {
      const token =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase()
          : `${Date.now().toString(36).toUpperCase()}${Math.random().toString(16).slice(2, 10).toUpperCase()}`;
      fallbackOrderNumber = `ECO-${dateStamp}-${token}`;
    } while (existingOrderNumbers.has(fallbackOrderNumber));
    const fallbackDate = new Date().toISOString().split('T')[0];
    const fallbackTracking = `${dest.code}-CARB-ZERO-${Math.floor(100000 + Math.random() * 900000)}`;

    const groupedByVendor = new Map<string, { vendorName: string; items: CartItem[] }>();
    for (const item of payload.items) {
      const vendorId = item.product.companyId || 'unknown-vendor';
      const vendorName = item.product.companyName || 'Verified Eco Partner';
      const existing = groupedByVendor.get(vendorId);
      if (existing) {
        existing.items.push(item);
      } else {
        groupedByVendor.set(vendorId, { vendorName, items: [item] });
      }
    }

    const fallbackSubOrders: VendorSubOrder[] = [];
    let vendorIdx = 1;
    for (const [vendorId, group] of groupedByVendor.entries()) {
      fallbackSubOrders.push({
        id: `sub-${fallbackId}-v${vendorIdx}`,
        subOrderNumber: `${fallbackOrderNumber}-V${vendorIdx}`,
        parentOrderId: fallbackId,
        parentOrderNumber: fallbackOrderNumber,
        vendorId,
        vendorName: group.vendorName,
        items: group.items,
        subtotal: Number(group.items.reduce((s, it) => s + it.product.price * it.quantity, 0).toFixed(2)),
        status: 'Processing',
        trackingNumber: `${fallbackTracking}-V${vendorIdx}`,
        plasticEliminatedLbs: Number(
          group.items.reduce((s, it) => s + (it.product.plasticSavedLbs || 1.5) * it.quantity, 0).toFixed(1)
        ),
        co2OffsetKg: Number(
          group.items.reduce((s, it) => s + (it.product.co2OffsetKg || 4.0) * it.quantity, 0).toFixed(1)
        ),
        date: fallbackDate,
        customerName: payload.customerName,
        customerEmail: payload.customerEmail,
        destinationCountry: payload.destinationCountry,
        destinationCity: payload.destinationCity,
        shippingAddress: payload.shippingAddress,
        packagingOption: payload.packagingOption,
        currency: payload.currency
      });
      vendorIdx += 1;
    }

    const fallbackOrder: Order = {
      ...payload,
      id: fallbackId,
      orderNumber: fallbackOrderNumber,
      date: fallbackDate,
      status: 'Processing',
      trackingNumber: fallbackTracking,
      subOrders: fallbackSubOrders
    };

    setOrders((prev) => [fallbackOrder, ...prev]);
    setLastCompletedOrder(fallbackOrder);
    clearCart();
    setIsCheckoutOpen(false);
    showToast('Eco Order Placed Worldwide!', `Order ${fallbackOrder.orderNumber} placed successfully!`, 'success');
    return fallbackOrder;
  };

  const confirmStripeOrder = async (
    orderId: string | undefined,
    paymentIntentId: string
  ): Promise<{
    success: boolean;
    processing?: boolean;
    order?: Order;
    paymentMethod?: string;
    paidAt?: string;
    emailDelivery?: {
      success: boolean;
      error?: string;
      messageId?: string;
    };
    error?: string;
  }> => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 60000);
    try {
      const res = await fetch(apiUrl('/api/payments/confirm-order'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({ orderId, paymentIntentId })
      });
      const rawText = await res.text().catch(() => '');
      let data: any = {};
      if (rawText) {
        try {
          data = JSON.parse(rawText);
        } catch {
          data = {};
        }
      }

      if (!res.ok || !data.order) {
        const statusLabel = `HTTP ${res.status}${res.statusText ? ` ${res.statusText}` : ''}`;
        const serverMessage =
          typeof data?.error === 'string' && data.error.trim()
            ? data.error.trim()
            : rawText && !rawText.trim().startsWith('<')
            ? rawText.trim().slice(0, 200)
            : '';
        return {
          success: false,
          error: serverMessage
            ? `${serverMessage} (${statusLabel})`
            : `Unable to confirm payment with the server (${statusLabel}).`
        };
      }

      const confirmedOrder: Order = data.order;
      setOrders((prev) => [confirmedOrder, ...prev.filter((o) => o.id !== confirmedOrder.id)]);
      setLastCompletedOrder(confirmedOrder);
      clearCart();
      setIsCheckoutOpen(false);

      if (currentUser && confirmedOrder.plasticEliminatedLbs) {
        setCurrentUser((prev) => prev ? ({
          ...prev,
          plasticDivertedLbs: Number((prev.plasticDivertedLbs + confirmedOrder.plasticEliminatedLbs).toFixed(1))
        }) : null);
      }

      const emailSent = Boolean(data.emailDelivery?.success);
      showToast(
        data.processing ? 'Payment Processing' : 'Payment Confirmed!',
        data.processing
          ? `Order ${confirmedOrder.orderNumber} received. Your payment is being processed.`
          : emailSent
          ? `Order ${confirmedOrder.orderNumber} paid and confirmation email sent to ${confirmedOrder.customerEmail}.`
          : `Order ${confirmedOrder.orderNumber} paid and saved successfully!`,
        'success'
      );

      return {
        success: true,
        processing: Boolean(data.processing),
        order: confirmedOrder,
        paymentMethod: data.paymentMethod,
        paidAt: data.paidAt,
        emailDelivery: data.emailDelivery
      };
    } catch (err: any) {
      return {
        success: false,
        error:
          err?.name === 'AbortError'
            ? 'Order confirmation request timed out while the payment server was waking up. Please retry.'
            : err?.message || 'Network error while confirming order payment.'
      };
    } finally {
      window.clearTimeout(timeoutId);
    }
  };

  // Handle Stripe redirect return (e.g. Cash App Pay, BNPL, or bank transfer redirects)
  const stripeReturnHandledRef = useRef(false);
  useEffect(() => {
    if (stripeReturnHandledRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const paymentIntentId = params.get('payment_intent');
    const redirectStatus = params.get('redirect_status');

    if (!paymentIntentId || !redirectStatus) return;
    stripeReturnHandledRef.current = true;

    const savedOrderId = sessionStorage.getItem('ecosphere_pending_stripe_order_id') || undefined;
    sessionStorage.removeItem('ecosphere_pending_stripe_order_id');

    // Clean Stripe query params from URL
    params.delete('payment_intent');
    params.delete('payment_intent_client_secret');
    params.delete('redirect_status');
    const remaining = params.toString();
    const cleanUrl = `${window.location.pathname}${remaining ? `?${remaining}` : ''}`;
    window.history.replaceState({}, '', cleanUrl);

    if (redirectStatus === 'succeeded' || redirectStatus === 'processing') {
      confirmStripeOrder(savedOrderId, paymentIntentId).then((result) => {
        if (!result.success && result.error) {
          showToast('Payment Confirmation Issue', result.error, 'warning');
        }
      });
    } else {
      showToast('Payment Not Completed', 'Your payment was canceled or declined. Please try again.', 'warning');
    }
  }, []);

  // Cumulative Admin Stats
  const stats: AdminStats = {
    totalRevenueUsd: orders.reduce((sum, o) => sum + o.total, 0) + 142850,
    activeUsBrands: companies.filter((c) => c.auditStatus === 'VERIFIED_ECO' || c.auditStatus === 'VERIFIED_USA_ECO').length,
    verifiedProducts: products.length,
    worldwideOrdersCount: orders.length + 1840,
    plasticSavedLbsCumulative: orders.reduce((sum, o) => sum + o.plasticEliminatedLbs, 0) + 312450,
    co2OffsetKgCumulative: orders.reduce((sum, o) => sum + o.co2OffsetKg, 0) + 895400,
    countriesShippedTo: 47
  };

  return (
    <AppContext.Provider
      value={{
        currentView,
        setCurrentView,
        activeAdminTab,
        setActiveAdminTab,
        currentUser,
        login,
        register,
        verifyEmailToken,
        emailVerificationState,
        clearEmailVerificationState,
        resendVerificationLink,
        logout,
        deleteUserFromDb,
        resetAllUsersFromDb,
        selectedCurrency,
        setSelectedCurrency,
        formatPrice,
        convertPrice,
        selectedDestination,
        setSelectedDestination,
        products,
        refreshProducts,
        companies,
        orders,
        auditLogs,
        searchQuery,
        setSearchQuery,
        selectedCategory,
        setSelectedCategory,
        selectedCompanyFilter,
        setSelectedCompanyFilter,
        sortBy,
        setSortBy,
        isCartOpen,
        setIsCartOpen,
        selectedProductModal,
        setSelectedProductModal,
        selectedCompanyModal,
        setSelectedCompanyModal,
        isCheckoutOpen,
        setIsCheckoutOpen,
        lastCompletedOrder,
        setLastCompletedOrder,
        cart,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        cartCount,
        cartSubtotalUsd,
        packagingOption,
        setPackagingOption,
        stats,
        addCompany,
        updateCompanyAuditStatus,
        addProduct,
        updateProduct,
        deleteProduct,
        updateOrderStatus,
        updateSubOrderStatus,
        registerDemoOrder,
        runEcoAuditCheck,
        submitOrder,
        confirmStripeOrder,
        toasts,
        showToast,
        removeToast,
        cookieConsent,
        isCookieSettingsOpen,
        setIsCookieSettingsOpen,
        acceptAllCookies,
        acceptEssentialCookies,
        saveCustomCookiePreferences,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
