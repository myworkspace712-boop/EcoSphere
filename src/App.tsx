import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/common/Header';
import { Footer } from './components/common/Footer';
import { HomePage } from './components/home/HomePage';
import { ProductsPage } from './components/store/ProductsPage';
import { AboutUsPage } from './components/pages/AboutUsPage';
import { ContactUsPage } from './components/pages/ContactUsPage';
import { TermsOfServicePage, PrivacyPolicyPage, CookiePolicyPage } from './components/pages/LegalPages';
import { CookieConsentBanner } from './components/common/CookieConsentBanner';
import { AdminOnboardingPage } from './components/admin/AdminOnboardingPage';
import { AuthPage } from './components/auth/AuthPage';
import { ForgotPasswordPage } from './components/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './components/auth/ResetPasswordPage';
import { CartDrawer } from './components/cart/CartDrawer';
import { CheckoutModal } from './components/cart/CheckoutModal';
import { ProductDetailModal } from './components/store/ProductDetailModal';
import { CompanyDetailModal } from './components/companies/CompanyDetailModal';
import { CheckCircle2, AlertCircle, Info, X, RefreshCw, Mail } from 'lucide-react';

const EmailVerificationModal: React.FC = () => {
  const { 
    currentUser,
    emailVerificationState, 
    clearEmailVerificationState, 
    resendVerificationLink,
    setCurrentView,
    setActiveAdminTab
  } = useApp();

  const [isResending, setIsResending] = React.useState(false);
  const [countdown, setCountdown] = React.useState(3);

  React.useEffect(() => {
    if (emailVerificationState.status !== 'success') {
      setCountdown(3);
      return;
    }
    setCountdown(3);
    const interval = setInterval(() => {
      setCountdown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [emailVerificationState.status]);

  if (emailVerificationState.status === 'idle') return null;

  const handleResend = async () => {
    setIsResending(true);
    await resendVerificationLink(emailVerificationState.email);
    setIsResending(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 text-center space-y-5 border border-stone-200 shadow-2xl">
        {emailVerificationState.status === 'verifying' && (
          <div className="space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-800 mx-auto flex items-center justify-center animate-pulse">
              <RefreshCw className="w-8 h-8 animate-spin" />
            </div>
            <h3 className="font-serif text-2xl font-bold text-stone-900">Verifying Email...</h3>
            <p className="text-xs text-stone-600">Please hold on while we verify your link with the server.</p>
          </div>
        )}

        {emailVerificationState.status === 'success' && (
          <div className="space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-800 mx-auto flex items-center justify-center shadow-md">
              <CheckCircle2 className="w-8 h-8 text-emerald-700" />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                Account Activated
              </span>
              <h3 className="font-serif text-2xl font-bold text-forest-950">Email Successfully Verified!</h3>
            </div>
            <p className="text-xs text-stone-600 leading-relaxed max-w-sm mx-auto">
              Your eco account is now active and ready to use!
            </p>
            <p className="text-[11px] font-medium text-emerald-700">
              Returning to your email tab in {countdown} {countdown === 1 ? 'second' : 'seconds'}...
            </p>
            <div className="pt-2 flex flex-col sm:flex-row gap-2 justify-center">
              <button
                type="button"
                onClick={() => {
                  clearEmailVerificationState();
                  if (currentUser?.role === 'admin') {
                    setActiveAdminTab('orders');
                    setCurrentView('admin');
                  } else {
                    setCurrentView('account');
                  }
                }}
                className="bg-forest-900 hover:bg-forest-800 text-white font-bold text-xs py-3 px-5 rounded-xl transition shadow"
              >
                {currentUser?.role === 'admin' ? 'Go to Admin Dashboard' : 'Go to My Account'}
              </button>
              <button
                type="button"
                onClick={() => {
                  clearEmailVerificationState();
                  setCurrentView('home');
                }}
                className="bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold text-xs py-3 px-5 rounded-xl transition"
              >
                Explore Eco Makers
              </button>
            </div>
          </div>
        )}

        {emailVerificationState.status === 'error' && (
          <div className="space-y-4">
            <div className="w-16 h-16 rounded-full mx-auto flex items-center justify-center shadow-md bg-rose-100 text-rose-800">
              <AlertCircle className="w-8 h-8 text-rose-600" />
            </div>

            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full border text-rose-800 bg-rose-50 border-rose-200">
                {emailVerificationState.expired ? 'Link Expired' : 'Verification Notice'}
              </span>
              <h3 className="font-serif text-2xl font-bold text-stone-900">
                {emailVerificationState.expired ? 'Verification Link Expired' : 'Verification Needed'}
              </h3>
            </div>

            <p className="text-xs text-stone-600 leading-relaxed max-w-sm mx-auto">
              {emailVerificationState.message || 'Verification links are valid for up to 5 minutes. If you missed this window, click the button below to resend a new verification email.'}
            </p>

            <div className="max-w-xs mx-auto pt-2">
              <button
                type="button"
                onClick={handleResend}
                disabled={isResending}
                className="w-full py-3 bg-forest-900 hover:bg-forest-800 disabled:opacity-50 text-white font-bold rounded-xl transition shadow flex items-center justify-center gap-2 text-xs"
              >
                {isResending ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Resending Verification Link...</span>
                  </>
                ) : (
                  <>
                    <Mail className="w-4 h-4" />
                    <span>Resend Verification Email</span>
                  </>
                )}
              </button>
            </div>

            <div className="pt-2 border-t border-stone-100 flex items-center justify-center text-xs">
              <button
                type="button"
                onClick={() => {
                  clearEmailVerificationState();
                  setCurrentView('account');
                }}
                className="text-stone-500 hover:text-stone-800 font-medium"
              >
                Back to Sign In
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto p-4 rounded-2xl shadow-xl border flex items-start gap-3 transition-all animate-in slide-in-from-bottom-5 duration-300 ${
            toast.type === 'success'
              ? 'bg-forest-950 text-white border-forest-800'
              : toast.type === 'warning'
              ? 'bg-amber-950 text-white border-amber-800'
              : 'bg-stone-900 text-white border-stone-800'
          }`}
        >
          <div className="shrink-0 mt-0.5">
            {toast.type === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
            {toast.type === 'warning' && <AlertCircle className="w-5 h-5 text-amber-400" />}
            {toast.type === 'info' && <Info className="w-5 h-5 text-blue-400" />}
          </div>

          <div className="flex-1 text-xs">
            <h5 className="font-bold text-white text-sm">{toast.title}</h5>
            <p className="text-stone-300 mt-0.5 leading-relaxed">{toast.message}</p>
          </div>

          <button
            onClick={() => removeToast(toast.id)}
            className="text-stone-400 hover:text-white p-1 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};

const MainContent: React.FC = () => {
  const { currentView } = useApp();

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F5] text-stone-800">
      <Header />

      <main className="flex-1">
        {currentView === 'home' && (
          <HomePage />
        )}

        {currentView === 'store' && (
          <ProductsPage />
        )}

        {currentView === 'about' && (
          <AboutUsPage />
        )}

        {currentView === 'contact' && (
          <ContactUsPage />
        )}

        {currentView === 'terms' && (
          <TermsOfServicePage />
        )}

        {currentView === 'privacy' && (
          <PrivacyPolicyPage />
        )}

        {currentView === 'cookies' && (
          <CookiePolicyPage />
        )}

        {currentView === 'admin' && (
          <AdminOnboardingPage />
        )}

        {currentView === 'account' && (
          <AuthPage />
        )}

        {currentView === 'forgot-password' && (
          <ForgotPasswordPage />
        )}

        {currentView === 'reset-password' && (
          <ResetPasswordPage />
        )}
      </main>

      <Footer />

      {/* Overlays and Modals */}
      <CookieConsentBanner />
      <EmailVerificationModal />
      <CartDrawer />
      <CheckoutModal />
      <ProductDetailModal />
      <CompanyDetailModal />
      <ToastContainer />
    </div>
  );
};

export function App() {
  return (
    <AppProvider>
      <MainContent />
    </AppProvider>
  );
}

export default App;
