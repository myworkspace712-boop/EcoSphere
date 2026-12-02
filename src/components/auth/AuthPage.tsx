import React, { useState, useEffect, useRef } from 'react';
import { 
  User, 
  Lock, 
  Mail, 
  Globe2, 
  ShieldCheck, 
  Leaf, 
  LogOut, 
  CheckCircle2, 
  ArrowRight, 
  Sparkles,
  ShoppingBag,
  Clock,
  Eye,
  EyeOff,
  Trash2,
  RefreshCw,
  Settings,
  Send,
  ExternalLink,
  AlertCircle,
  Key,
  Server,
  Check
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { WORLDWIDE_DESTINATIONS } from '../../data/mockData';

export const AuthPage: React.FC = () => {
  const { 
    currentUser, 
    login, 
    register, 
    verifyEmailToken,
    resendVerificationLink,
    logout, 
    deleteUserFromDb,
    resetAllUsersFromDb,
    setCurrentView, 
    orders, 
    formatPrice,
    setActiveAdminTab,
    showToast
  } = useApp();

  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [name, setName] = useState('');
  const [country, setCountry] = useState('United States');
  const [isLoading, setIsLoading] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [pendingVerification, setPendingVerification] = useState<{
    email: string;
    token: string;
    link: string;
    emailDelivery?: {
      success: boolean;
      previewUrl?: string | false;
      messageId?: string;
      isRealSmtp: boolean;
      error?: string;
    };
  } | null>(null);
  const [existingUsers, setExistingUsers] = useState<Array<{ id: string; name: string; email: string; role: string }>>([]);

  const loadUsers = async () => {
    try {
      const res = await fetch('/api/auth/users');
      if (res.ok) {
        const data = await res.json();
        setExistingUsers(data);
      }
    } catch (e) {
      console.warn('Could not fetch users list:', e);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [currentUser]);

  const handleDeleteSingleUser = async (idOrEmail: string) => {
    const success = await deleteUserFromDb(idOrEmail);
    if (success) {
      await loadUsers();
    }
  };

  const handleClearAllUsers = async () => {
    const success = await resetAllUsersFromDb();
    if (success) {
      await loadUsers();
    }
  };

  const formRef = useRef<HTMLFormElement>(null);

  const isFormComplete =
    mode === 'signin'
      ? Boolean(email.trim() && password.trim())
      : Boolean(name.trim() && email.trim() && password.trim() && confirmPassword.trim() && country.trim());

  useEffect(() => {
    if (currentUser || pendingVerification) return;

    const handleEnterKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.defaultPrevented) return;

      const target = e.target as HTMLElement | null;
      const formEl = formRef.current;
      if (!formEl) return;

      const isInsideForm = Boolean(target && formEl.contains(target));
      const tagName = target?.tagName?.toUpperCase() || '';

      // Do not hijack Enter on unrelated interactive controls outside the auth form
      if (!isInsideForm && ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A'].includes(tagName)) {
        return;
      }

      // Do not hijack Enter on non-submit buttons (e.g., show/hide password toggle) or links
      if (tagName === 'A' || (tagName === 'BUTTON' && (target as HTMLButtonElement).type !== 'submit')) {
        return;
      }

      if (!isFormComplete) {
        e.preventDefault();
        return;
      }

      if (isLoading) {
        e.preventDefault();
        return;
      }

      e.preventDefault();
      if (formEl.checkValidity()) {
        formEl.requestSubmit();
      } else {
        formEl.reportValidity();
      }
    };

    window.addEventListener('keydown', handleEnterKey);
    return () => window.removeEventListener('keydown', handleEnterKey);
  }, [currentUser, pendingVerification, isFormComplete, isLoading]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormComplete || isLoading) return;
    setIsLoading(true);
    const result = await login(email, password);
    setIsLoading(false);
    if ((result.requiresVerification || result.unverified) && result.verificationToken) {
      setPendingVerification({
        email: result.email || email,
        token: result.verificationToken,
        link: result.verificationLink || `${window.location.origin}/verify-email?token=${result.verificationToken}&email=${encodeURIComponent(result.email || email)}`,
        emailDelivery: result.success
          ? result.emailDelivery
          : {
              success: false,
              isRealSmtp: false,
              error: result.error
            }
      });
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormComplete || isLoading) return;
    if (password !== confirmPassword) {
      setPasswordError('Passwords do not match. Please ensure both passwords match.');
      showToast('Password Mismatch', 'Passwords do not match. Please verify your confirm password.', 'warning');
      return;
    }
    setPasswordError('');
    setIsLoading(true);
    const result = await register(name, email, password, country);
    setIsLoading(false);
    if (result.success && result.verificationToken) {
      setPendingVerification({
        email: result.email || email,
        token: result.verificationToken,
        link: result.verificationLink || `${window.location.origin}/verify-email?token=${result.verificationToken}`,
        emailDelivery: result.emailDelivery
      });
      await loadUsers();
    } else if (!result.success && (result.userCreated || result.unverified) && result.verificationToken) {
      setPendingVerification({
        email: result.email || email,
        token: result.verificationToken,
        link: result.verificationLink || `${window.location.origin}/verify-email?token=${result.verificationToken}`,
        emailDelivery: {
          success: false,
          isRealSmtp: false,
          error: result.error
        }
      });
      await loadUsers();
    }
  };

  // Quick Demo credentials helper
  const handleQuickDemoCustomer = async () => {
    setEmail('sophie@eco.com');
    setPassword('password123');
    setIsLoading(true);
    const result = await login('sophie@eco.com', 'password123');
    setIsLoading(false);
    if ((result.requiresVerification || result.unverified) && result.verificationToken) {
      setPendingVerification({
        email: result.email || 'sophie@eco.com',
        token: result.verificationToken,
        link: result.verificationLink || `${window.location.origin}/verify-email?token=${result.verificationToken}&email=${encodeURIComponent(result.email || 'sophie@eco.com')}`,
        emailDelivery: result.success
          ? result.emailDelivery
          : { success: false, isRealSmtp: false, error: result.error }
      });
    }
  };

  const handleQuickDemoAdmin = async () => {
    setEmail('admin@ecosphere.com');
    setPassword('admin123');
    setIsLoading(true);
    const result = await login('admin@ecosphere.com', 'admin123');
    setIsLoading(false);
    if ((result.requiresVerification || result.unverified) && result.verificationToken) {
      setPendingVerification({
        email: result.email || 'admin@ecosphere.com',
        token: result.verificationToken,
        link: result.verificationLink || `${window.location.origin}/verify-email?token=${result.verificationToken}&email=${encodeURIComponent(result.email || 'admin@ecosphere.com')}`,
        emailDelivery: result.success
          ? result.emailDelivery
          : { success: false, isRealSmtp: false, error: result.error }
      });
    }
  };

  // If user is logged in, render their personal Eco Account Dashboard!
  if (currentUser) {
    const userOrders = orders.filter((o) => 
      o.customerEmail?.toLowerCase() === currentUser.email?.toLowerCase() ||
      o.customerName?.toLowerCase().includes(currentUser.name?.toLowerCase())
    );

    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 animate-in fade-in duration-200">
        
        {/* User Profile Header Card */}
        <div className="bg-gradient-to-r from-forest-950 via-forest-900 to-forest-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-forest-800 flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>

          <div className="flex items-center gap-4 relative z-10">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center text-white text-2xl font-bold shadow-md">
              {currentUser.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-serif text-2xl sm:text-3xl font-bold text-white">
                  {currentUser.name}
                </h1>
                <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider ${
                  currentUser.role === 'admin'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                }`}>
                  {currentUser.role === 'admin' ? 'Executive Admin' : 'Verified Eco Member'}
                </span>
              </div>
              <p className="text-xs text-stone-300 mt-1">
                {currentUser.email} • <span>{currentUser.country}</span> • Member since {currentUser.createdAt}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 relative z-10 self-start md:self-auto">
            {currentUser.role === 'admin' && (
              <button
                onClick={() => {
                  setActiveAdminTab('overview');
                  setCurrentView('admin');
                }}
                className="bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition flex items-center gap-1.5 shadow-md"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Admin Dashboard</span>
              </button>
            )}

            <button
              onClick={logout}
              className="bg-white/10 hover:bg-white/20 text-stone-200 text-xs font-bold px-4 py-2.5 rounded-xl transition flex items-center gap-1.5 border border-white/20"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Personal Environmental Impact Card */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
              <Leaf className="w-6 h-6" />
            </div>
            <div>
              <div className="text-2xl font-extrabold text-forest-950">
                {currentUser.plasticDivertedLbs} <span className="text-xs font-normal text-stone-500">lbs</span>
              </div>
              <div className="text-xs text-emerald-800 font-semibold">Ocean Plastic Prevented</div>
              <div className="text-[10px] text-stone-400">By choosing eco makers</div>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
              <Globe2 className="w-6 h-6" />
            </div>
            <div>
              <div className="text-2xl font-extrabold text-forest-950">
                100%
              </div>
              <div className="text-xs text-emerald-800 font-semibold">Carbon Neutral Orders</div>
              <div className="text-[10px] text-stone-400">Delivered with zero net footprint</div>
            </div>
          </div>
        </div>

        {/* User Orders & Shopping Section */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-stone-100">
            <div>
              <h3 className="font-serif text-xl font-bold text-forest-950">
                Your Eco Orders History
              </h3>
              <p className="text-xs text-stone-500">
                Direct sustainable shipments from verified artisans.
              </p>
            </div>

            <button
              onClick={() => setCurrentView('store')}
              className="bg-forest-900 hover:bg-forest-800 text-white text-xs font-bold px-4 py-2 rounded-xl transition flex items-center gap-1.5"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-emerald-300" />
              <span>Explore More Eco Products</span>
            </button>
          </div>

          {userOrders.length > 0 ? (
            <div className="space-y-3">
              {userOrders.map((ord) => (
                <div key={ord.id} className="p-4 rounded-2xl border border-stone-200 bg-stone-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold font-mono text-xs text-stone-900">{ord.orderNumber}</span>
                      <span className="text-[10px] text-stone-400">• {ord.date}</span>
                      <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                        {ord.status}
                      </span>
                    </div>
                    <div className="text-xs text-stone-600 mt-1">
                      {ord.items.map((i) => `${i.quantity}x ${i.product.name}`).join(', ')}
                    </div>
                    <div className="text-[11px] text-stone-400 font-mono mt-0.5">
                      Tracking: {ord.trackingNumber} ({ord.destinationCountry})
                    </div>
                  </div>

                  <div className="sm:text-right">
                    <div className="text-base font-bold text-forest-950">
                      {formatPrice(ord.total)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 space-y-3 bg-stone-50 rounded-2xl border border-dashed border-stone-200">
              <ShoppingBag className="w-8 h-8 text-stone-400 mx-auto" />
              <h4 className="font-serif text-base font-bold text-stone-700">No Orders Yet</h4>
              <p className="text-xs text-stone-500 max-w-sm mx-auto">
                Discover verified zero-waste companies and place your first carbon-neutral order!
              </p>
              <button
                onClick={() => setCurrentView('store')}
                className="bg-emerald-800 text-white text-xs font-bold px-4 py-2 rounded-xl hover:bg-emerald-700 transition"
              >
                Browse Eco Catalog
              </button>
            </div>
          )}
        </div>

      </div>
    );
  }

  // If user is NOT logged in, show Sign In / Register Forms
  return (
    <div className="max-w-md mx-auto px-4 py-12 space-y-6">
      
      {/* Brand Header */}
      <div className="text-center space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-600 to-forest-800 mx-auto flex items-center justify-center text-white shadow-md shadow-emerald-950/20">
          <Leaf className="w-7 h-7 text-emerald-200 fill-emerald-300/30" />
        </div>
        <h2 className="font-serif text-2xl sm:text-3xl font-bold text-forest-950">
          {pendingVerification
            ? 'Verify Your Email'
            : mode === 'signin'
            ? 'Sign In to EcoSphere'
            : 'Join the Eco Guild'}
        </h2>
        <p className="text-xs text-stone-500 max-w-sm mx-auto">
          {pendingVerification
            ? 'Click the verification link sent to your inbox to activate your account.'
            : mode === 'signin' 
            ? 'Access your carbon-neutral orders, planetary dividends, and verified eco maker wishlists.'
            : 'Register for free and we will send a verification link to your inbox!'}
        </p>
      </div>

      {pendingVerification ? (
        /* Verification Link Sent Notice */
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/90 shadow-xl shadow-stone-900/5 space-y-6 text-center animate-in fade-in duration-200">
          <div className={`w-16 h-16 rounded-full mx-auto flex items-center justify-center shadow-md ${
            pendingVerification.emailDelivery?.isRealSmtp
              ? 'bg-emerald-100 text-emerald-800'
              : 'bg-amber-100 text-amber-800'
          }`}>
            <Mail className="w-8 h-8" />
          </div>

          {pendingVerification.emailDelivery?.isRealSmtp ? (
            <div className="space-y-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                Relay Accepted • Verification Email Dispatched
              </span>
              <h2 className="font-serif text-2xl font-bold text-forest-950">
                Check Your Email
              </h2>
              <p className="text-xs text-stone-600 leading-relaxed max-w-sm mx-auto">
                A verification email was accepted by the SMTP relay and dispatched to <strong className="text-forest-950 font-semibold">{pendingVerification.email}</strong> (link is valid for 5 minutes).
              </p>

              <div className="p-3 bg-stone-50 rounded-2xl border border-stone-200 text-xs text-stone-700 space-y-2 max-w-sm mx-auto">
                <p className="text-[11px] text-stone-500 leading-normal">
                  Note: Relay acceptance confirms handover to the destination mail server. Incoming spam filters may place new sender emails into your <strong className="text-amber-800 font-semibold">Spam / Junk</strong> folder or <strong className="text-amber-800 font-semibold">Updates</strong> tab.
                </p>

                <div className="flex flex-col gap-2 pt-1">
                  <a
                    href="https://mail.google.com/mail/u/0/#search/EcoSphere"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition shadow-sm"
                  >
                    <Mail className="w-3.5 h-3.5 text-emerald-300" />
                    <span>Open Gmail (Search "EcoSphere")</span>
                  </a>

                  {pendingVerification.link && (
                    <a
                      href={pendingVerification.link}
                      className="text-[11px] text-emerald-700 hover:text-emerald-900 font-bold underline py-1 text-center"
                    >
                      Or click here to verify directly in this browser
                    </a>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-800 bg-rose-50 px-3 py-1 rounded-full border border-rose-200">
                Delivery Failed
              </span>
              <h2 className="font-serif text-2xl font-bold text-stone-900">
                Verification Email Not Delivered
              </h2>
              <p className="text-xs text-stone-600 leading-relaxed max-w-sm mx-auto">
                {pendingVerification.emailDelivery?.error || (
                  <>The verification email could not be delivered to <strong className="text-stone-900 font-semibold">{pendingVerification.email}</strong>.</>
                )}
              </p>
              <p className="text-[11px] text-stone-500 max-w-sm mx-auto">
                Your account was created with unverified status. You can verify your SMTP settings in .env or click "Resend Verification Email" below to retry.
              </p>
            </div>
          )}

          <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={async () => {
                const res = await resendVerificationLink(pendingVerification.email);
                if (res) {
                  if (typeof res === 'object') {
                    setPendingVerification((prev) => prev ? { 
                      ...prev, 
                      link: res.link || prev.link, 
                      emailDelivery: res.emailDelivery 
                    } : null);
                  } else {
                    setPendingVerification((prev) => prev ? { ...prev, link: res } : null);
                  }
                }
              }}
              className="text-emerald-800 hover:text-emerald-950 font-bold hover:underline flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Resend Verification Email</span>
            </button>

            <button
              type="button"
              onClick={() => setPendingVerification(null)}
              className="text-stone-500 hover:text-stone-800 font-medium"
            >
              Back to Sign In
            </button>
          </div>
        </div>
      ) : (
      /* Main Auth Form Container */
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/90 shadow-xl shadow-stone-900/5 space-y-6">
        
        {/* Toggle Mode Tab */}
        <div className="grid grid-cols-2 p-1 bg-stone-100 rounded-2xl border border-stone-200 text-xs font-bold">
          <button
            onClick={() => setMode('signin')}
            className={`py-2 rounded-xl transition ${
              mode === 'signin'
                ? 'bg-white text-forest-950 shadow-sm'
                : 'text-stone-500 hover:text-stone-800'
            }`}
          >
            Sign In
          </button>
          <button
            onClick={() => setMode('register')}
            className={`py-2 rounded-xl transition ${
              mode === 'register'
                ? 'bg-white text-forest-950 shadow-sm'
                : 'text-stone-500 hover:text-stone-800'
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Form */}
        <form ref={formRef} onSubmit={mode === 'signin' ? handleSignIn : handleRegister} className="space-y-4 text-xs">
          {mode === 'register' && (
            <div>
              <label className="font-bold text-stone-700 block mb-1">Full Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Maya Chen"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-300 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-500 outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="font-bold text-stone-700 block mb-1">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@sustainable-mail.com"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-300 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-500 outline-none"
              />
            </div>
          </div>

          {mode === 'signin' ? (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-bold text-stone-700 block">Password</label>
                <a
                  href="/forgot-password"
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                      e.preventDefault();
                      setCurrentView('forgot-password');
                    }
                  }}
                  className="text-[11px] font-semibold text-emerald-800 hover:text-emerald-950 hover:underline transition"
                >
                  Forgot Password?
                </a>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-stone-300 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-500 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          ) : (
            <>
              <div>
                <label className="font-bold text-stone-700 block mb-1">Create Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (passwordError) setPasswordError('');
                    }}
                    placeholder="Create your secure password"
                    className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-stone-300 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-500 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="font-bold text-stone-700 block mb-1">Confirm Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (passwordError) setPasswordError('');
                    }}
                    placeholder="Confirm your password"
                    className={`w-full pl-9 pr-10 py-2.5 rounded-xl border outline-none ${
                      passwordError
                        ? 'border-rose-500 focus:ring-1 focus:ring-rose-500'
                        : 'border-stone-300 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-500'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {passwordError && (
                  <p className="text-rose-600 text-[11px] mt-1 font-medium">{passwordError}</p>
                )}
              </div>
            </>
          )}

          {mode === 'register' && (
            <div>
              <label className="font-bold text-stone-700 block mb-1">Shipping Destination Country</label>
              <div className="relative">
                <Globe2 className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-300 focus:border-emerald-600 outline-none bg-stone-50 font-medium"
                >
                  {WORLDWIDE_DESTINATIONS.map((d) => (
                    <option key={d.code} value={d.name}>
                      {d.flag} {d.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-forest-900 hover:bg-forest-800 text-white font-bold py-3 px-4 rounded-xl shadow-lg transition flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
          >
            {isLoading ? (
              <span>Authenticating...</span>
            ) : mode === 'signin' ? (
              <>
                <span>Sign In to Account</span>
                <ArrowRight className="w-4 h-4 text-emerald-300" />
              </>
            ) : (
              <span>Create Account</span>
            )}
          </button>
        </form>

        {/* Quick Demo Logins for Testing */}
        <div className="pt-4 border-t border-stone-100 space-y-2">
          <span className="text-[10px] uppercase font-bold text-stone-400 block text-center">
            One-Click Demo Credentials
          </span>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              onClick={handleQuickDemoCustomer}
              className="p-2 bg-stone-50 hover:bg-stone-100 text-stone-700 rounded-xl border border-stone-200 text-left transition"
            >
              <strong className="block text-[11px] text-forest-950">Demo Customer</strong>
              <span className="text-[10px] text-stone-400 truncate block">sophie@eco.com</span>
            </button>

            <button
              onClick={handleQuickDemoAdmin}
              className="p-2 bg-amber-50/60 hover:bg-amber-100/60 text-amber-900 rounded-xl border border-amber-200 text-left transition"
            >
              <strong className="block text-[11px] text-amber-950">Demo Admin</strong>
              <span className="text-[10px] text-amber-700/80 truncate block">admin@ecosphere.com</span>
            </button>
          </div>
        </div>

        {/* Manage & Delete Existing Users from DB File */}
        <div className="pt-4 border-t border-stone-100 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold text-stone-500 flex items-center gap-1">
              <span>Database Users ({existingUsers.length})</span>
            </span>

            {existingUsers.length > 0 && (
              <button
                type="button"
                onClick={handleClearAllUsers}
                className="text-[11px] font-bold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 px-2 py-1 rounded-lg border border-rose-200 transition flex items-center gap-1"
                title="Delete all users from server/data/db.json to start completely fresh"
              >
                <Trash2 className="w-3 h-3 text-rose-500" />
                <span>Delete All Users</span>
              </button>
            )}
          </div>

          <p className="text-[10px] text-stone-400 leading-tight">
            Delete any existing user from the database file below to freely reuse their email ID for registration or login testing:
          </p>

          {existingUsers.length > 0 ? (
            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {existingUsers.map((u) => (
                <div
                  key={u.id}
                  className="p-2 bg-stone-50 hover:bg-stone-100/90 rounded-xl border border-stone-200 flex items-center justify-between text-xs transition"
                >
                  <div className="min-w-0 pr-2">
                    <div className="font-semibold text-stone-900 truncate text-[11px] flex items-center gap-1.5">
                      <span>{u.name}</span>
                      <span className="text-[9px] uppercase px-1.5 py-0.2 rounded font-bold bg-stone-200 text-stone-600">
                        {u.role}
                      </span>
                    </div>
                    <div className="text-[10px] text-stone-500 font-mono truncate">{u.email}</div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDeleteSingleUser(u.email)}
                    className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                    title={`Delete ${u.email} from file to reuse email`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-3 bg-stone-50 rounded-xl border border-dashed border-stone-200 text-center text-[11px] text-stone-400">
              No users currently in database file. You can register any email ID!
            </div>
          )}
        </div>

      </div>
      )}

    </div>
  );
};
