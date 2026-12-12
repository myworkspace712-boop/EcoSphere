import React, { useState, useEffect, useRef } from 'react';
import {
  Globe2,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Plane,
  Lock,
  Loader2,
  ShoppingBag,
  Receipt,
  Store,
  Mail,
  AlertCircle,
  Copy,
  Check
} from 'lucide-react';
import { loadStripe, Stripe as StripeJs } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { useApp } from '../../context/AppContext';
import { apiUrl } from '../../lib/api';
import { Header } from '../common/Header';
import { WORLDWIDE_DESTINATIONS } from '../../data/mockData';
import { Order, TaxBreakdownItem } from '../../types';

const envPublishableKey = (import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '').trim();
const initialStripePromise = envPublishableKey ? loadStripe(envPublishableKey) : null;

const DEMO_SHIPPING_DATA = {
  name: 'Eleanor Vance',
  email: 'eleanor.vance@sustainable-mail.com',
  phone: '+1 (503) 555-0194',
  address: '742 Evergreen Terrace',
  city: 'Portland',
  postalCode: '97205'
};

const STRIPE_DEMO_CARDS = [
  {
    id: 'visa_success',
    label: 'Success (Visa)',
    number: '4242 4242 4242 4242',
    expiry: '12 / 28',
    cvc: '424',
    stripePaymentMethodId: 'pm_card_visa'
  },
  {
    id: 'visa_3ds',
    label: '3D Secure Auth',
    number: '4000 0027 6000 3184',
    expiry: '12 / 28',
    cvc: '424',
    stripePaymentMethodId: 'pm_card_authenticationRequired'
  },
  {
    id: 'visa_declined',
    label: 'Declined Card',
    number: '4000 0000 0000 0002',
    expiry: '12 / 28',
    cvc: '424',
    stripePaymentMethodId: 'pm_card_chargeDeclined'
  }
];

interface StripePaymentFormProps {
  clientSecret: string;
  orderId: string;
  isStripeTestMode: boolean;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  billingAddress: {
    line1: string;
    city: string;
    postal_code: string;
    country: string;
  };
  totalUsd: number;
  displayTotal: string;
  selectedCurrency: string;
  isProcessingExternal: boolean;
  onProcessingChange: (processing: boolean) => void;
  onBack: () => void;
  onConfirmed: (result: {
    order: Order;
    paymentMethod?: string;
    paidAt?: string;
    emailDelivery?: { success: boolean; error?: string; messageId?: string };
  }) => void;
}

const StripePaymentForm: React.FC<StripePaymentFormProps> = ({
  clientSecret,
  orderId,
  isStripeTestMode,
  customerName,
  customerEmail,
  customerPhone,
  billingAddress,
  totalUsd,
  displayTotal,
  selectedCurrency,
  isProcessingExternal,
  onProcessingChange,
  onBack,
  onConfirmed
}) => {
  const stripe = useStripe();
  const elements = useElements();
  const { confirmStripeOrder } = useApp();

  const [copiedCardId, setCopiedCardId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeQuickCardId, setActiveQuickCardId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isBusy = isSubmitting || isProcessingExternal;

  const handleCopyCard = (id: string, number: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(number.replace(/\s+/g, '')).catch(() => {});
    }
    setCopiedCardId(id);
    window.setTimeout(() => {
      setCopiedCardId((prev) => (prev === id ? null : prev));
    }, 1500);
  };

  const finalizeStripeResult = async (stripeResult: {
    error?: {
      type?: string;
      code?: string;
      decline_code?: string;
      param?: string;
      message?: string;
    };
    paymentIntent?: { id: string; status: string };
  }) => {
    const { error, paymentIntent } = stripeResult;

    if (error) {
      sessionStorage.removeItem('ecosphere_pending_stripe_order_id');
      console.error('[Stripe confirmPayment error]', {
        type: error.type,
        code: error.code,
        decline_code: error.decline_code,
        param: error.param,
        message: error.message
      });
      const errorTag = error.code || error.type;
      setErrorMessage(
        errorTag
          ? `[${errorTag}] ${error.message || 'Payment could not be completed.'}`
          : error.message || 'Payment could not be completed. Please check your payment details and try again.'
      );
      return;
    }

    if (paymentIntent && (paymentIntent.status === 'succeeded' || paymentIntent.status === 'processing')) {
      sessionStorage.removeItem('ecosphere_pending_stripe_order_id');
      const confirmation = await confirmStripeOrder(orderId, paymentIntent.id);
      if (!confirmation.success || !confirmation.order) {
        setErrorMessage(confirmation.error || 'Payment succeeded, but order confirmation failed.');
        return;
      }
      onConfirmed({
        order: confirmation.order,
        paymentMethod: confirmation.paymentMethod,
        paidAt: confirmation.paidAt,
        emailDelivery: confirmation.emailDelivery
      });
    } else {
      sessionStorage.removeItem('ecosphere_pending_stripe_order_id');
      setErrorMessage('Payment was not completed. Please try another payment method.');
    }
  };

  // Standard Stripe PaymentElement submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements || isBusy) return;

    setIsSubmitting(true);
    onProcessingChange(true);
    setErrorMessage(null);

    try {
      sessionStorage.setItem('ecosphere_pending_stripe_order_id', orderId);

      const stripeResult = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/?payment_redirect=1`,
          receipt_email: customerEmail || undefined,
          payment_method_data: {
            billing_details: {
              name: customerName || DEMO_SHIPPING_DATA.name,
              email: customerEmail || DEMO_SHIPPING_DATA.email,
              address: {
                country: billingAddress.country || 'US',
                city: billingAddress.city || DEMO_SHIPPING_DATA.city,
                line1: billingAddress.line1 || DEMO_SHIPPING_DATA.address,
                postal_code: billingAddress.postal_code || DEMO_SHIPPING_DATA.postalCode
              }
            }
          }
        },
        redirect: 'if_required'
      });

      await finalizeStripeResult(stripeResult);
    } catch (err: any) {
      sessionStorage.removeItem('ecosphere_pending_stripe_order_id');
      setErrorMessage(err?.message || 'An unexpected error occurred during payment.');
    } finally {
      setIsSubmitting(false);
      onProcessingChange(false);
    }
  };

  // Quick real Stripe Test Payment using Stripe's official test PaymentMethod token
  const handleQuickDemoCardPay = async (card: (typeof STRIPE_DEMO_CARDS)[number]) => {
    if (!stripe || isBusy) return;

    setIsSubmitting(true);
    setActiveQuickCardId(card.id);
    onProcessingChange(true);
    setErrorMessage(null);

    try {
      sessionStorage.setItem('ecosphere_pending_stripe_order_id', orderId);

      const stripeResult = await stripe.confirmCardPayment(clientSecret, {
        payment_method: card.stripePaymentMethodId,
        receipt_email: customerEmail || undefined
      });

      await finalizeStripeResult(stripeResult);
    } catch (err: any) {
      sessionStorage.removeItem('ecosphere_pending_stripe_order_id');
      setErrorMessage(err?.message || 'An unexpected error occurred during payment.');
    } finally {
      setIsSubmitting(false);
      setActiveQuickCardId(null);
      onProcessingChange(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {isStripeTestMode && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold">Stripe Test Card Demo Data</span>
            <span className="font-bold uppercase tracking-wider text-[10px] bg-white px-2 py-0.5 rounded-md border border-emerald-200 shrink-0">
              Stripe Test Mode
            </span>
          </div>
          <p className="text-[11px] text-emerald-900/90 leading-relaxed">
            Copy any demo card below into Stripe&apos;s form (Exp <strong className="font-mono">12/28</strong> • CVC <strong className="font-mono">424</strong> • ZIP <strong className="font-mono">{billingAddress.postal_code || DEMO_SHIPPING_DATA.postalCode}</strong>) or click <strong>Test Pay</strong> to confirm immediately via Stripe:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {STRIPE_DEMO_CARDS.map((card) => {
              const isCopied = copiedCardId === card.id;
              const isQuickPaying = activeQuickCardId === card.id;
              return (
                <div
                  key={card.id}
                  className="p-2.5 rounded-xl bg-white border border-emerald-200/90 flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                      {card.label}
                    </div>
                    <div className="font-mono text-[11px] font-semibold text-stone-900 mt-0.5">
                      {card.number}
                    </div>
                    <div className="text-[10px] text-stone-500">
                      Exp {card.expiry} • CVC {card.cvc}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => handleCopyCard(card.id, card.number)}
                      className="flex-1 inline-flex items-center justify-center gap-1 text-[10px] font-semibold px-2 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 transition"
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={!stripe || isBusy}
                      onClick={() => handleQuickDemoCardPay(card)}
                      className="flex-1 inline-flex items-center justify-center gap-1 text-[10px] font-bold px-2 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 text-white transition"
                    >
                      {isQuickPaying ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <span>Test Pay</span>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Real Stripe Payment Element (always visible) */}
      <div className="p-4 sm:p-5 bg-stone-50/70 rounded-2xl border border-stone-200">
        <PaymentElement
          options={{
            layout: 'tabs',
            defaultValues: {
              billingDetails: {
                name: customerName || DEMO_SHIPPING_DATA.name,
                email: customerEmail || DEMO_SHIPPING_DATA.email,
                phone: customerPhone || DEMO_SHIPPING_DATA.phone,
                address: billingAddress
              }
            }
          }}
        />
      </div>

      {errorMessage && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 px-1">
        <span className="flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5 text-emerald-700" />
          <span>Encrypted &amp; processed securely via Stripe</span>
        </span>
        {selectedCurrency !== 'USD' && (
          <span>Charged in USD (${totalUsd.toFixed(2)})</span>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 pt-1">
        <button
          type="button"
          onClick={onBack}
          disabled={isBusy}
          className="sm:w-auto px-5 py-3.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 font-semibold text-xs sm:text-sm transition flex items-center justify-center gap-1.5 disabled:opacity-50"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Edit Shipping</span>
        </button>

        <button
          type="submit"
          disabled={!stripe || !elements || isBusy}
          className="flex-1 bg-forest-900 hover:bg-forest-800 text-white font-bold text-xs sm:text-sm py-3.5 px-6 rounded-xl shadow-lg transition flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {isBusy ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-emerald-300" />
              <span>Processing Stripe Payment...</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Pay Now • {displayTotal}</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
};

export const CheckoutModal: React.FC = () => {
  const {
    isCheckoutOpen,
    setIsCheckoutOpen,
    cart,
    cartSubtotalUsd,
    formatPrice,
    selectedCurrency,
    selectedDestination,
    packagingOption,
    lastCompletedOrder,
    setLastCompletedOrder,
    currentUser,
    setCurrentView,
    showToast
  } = useApp();

  // Stripe client loader (from Vite env or backend /api/payments/config fallback)
  const [activePublishableKey, setActivePublishableKey] = useState<string>(envPublishableKey);
  const [stripePromise, setStripePromise] = useState<Promise<StripeJs | null> | null>(() => initialStripePromise);
  const [isStripeTestMode, setIsStripeTestMode] = useState<boolean>(envPublishableKey.startsWith('pk_test_'));

  // Step 1: Shipping Details (pre-filled with editable demo data)
  const [name, setName] = useState(currentUser?.name || DEMO_SHIPPING_DATA.name);
  const [email, setEmail] = useState(currentUser?.email || DEMO_SHIPPING_DATA.email);
  const [phone, setPhone] = useState(DEMO_SHIPPING_DATA.phone);
  const [country, setCountry] = useState(selectedDestination.name);
  const [city, setCity] = useState(DEMO_SHIPPING_DATA.city);
  const [address, setAddress] = useState(DEMO_SHIPPING_DATA.address);
  const [postalCode, setPostalCode] = useState(DEMO_SHIPPING_DATA.postalCode);

  // Step 2: Stripe PaymentIntent Session
  const [step, setStep] = useState<'shipping' | 'payment'>('shipping');
  const [isInitializingStripe, setIsInitializingStripe] = useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [stripeInitError, setStripeInitError] = useState<string | null>(null);
  const [stripeSession, setStripeSession] = useState<{
    clientSecret: string;
    orderId: string;
    orderNumber: string;
    paymentIntentId: string;
    totalUsd: number;
  } | null>(null);

  // Step 3: Payment Confirmation Metadata
  const [confirmedPaymentSummary, setConfirmedPaymentSummary] = useState<{
    methodLabel: string;
    paidAt: string;
    carrier: string;
    estimatedDelivery: string;
  } | null>(null);

  const [confirmationEmailStatus, setConfirmationEmailStatus] = useState<{
    state: 'idle' | 'sending' | 'sent' | 'error';
    email?: string;
    message?: string;
  }>({ state: 'idle' });

  // Live Stripe Tax calculation state
  const [stripeTaxState, setStripeTaxState] = useState<{
    loading: boolean;
    taxAmountUsd: number;
    taxRatePercent: number;
    taxCalculationId?: string;
    source: 'stripe_tax' | 'estimated';
    taxBreakdown: TaxBreakdownItem[];
    notice?: string;
  }>({
    loading: false,
    taxAmountUsd: 0,
    taxRatePercent: 0,
    source: 'stripe_tax',
    taxBreakdown: []
  });

  const [preservedCartItems, setPreservedCartItems] = useState<typeof cart>([]);

  const previousPathRef = useRef<string>('/');
  const pageContainerRef = useRef<HTMLDivElement | null>(null);
  const lastOrderSnapshotRef = useRef<Order | null>(null);

  const isCheckoutPageVisible = isCheckoutOpen || Boolean(lastCompletedOrder);

  // Ensure Stripe publishable key is loaded (falls back to /api/payments/config if Vite env was empty)
  useEffect(() => {
    if (stripePromise) return;
    let cancelled = false;
    fetch(apiUrl('/api/payments/config'))
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.publishableKey) return;
        const serverKey = String(data.publishableKey).trim();
        if (!serverKey) return;
        setActivePublishableKey(serverKey);
        setIsStripeTestMode(Boolean(data.isTestMode));
        setStripePromise(loadStripe(serverKey));
      })
      .catch(() => {
        // Handled cleanly in UI if Stripe isn't configured
      });
    return () => {
      cancelled = true;
    };
  }, [stripePromise]);

  // Support opening directly on /checkout URL and handling 1-step browser back/forward navigation
  useEffect(() => {
    const normalizedPath = window.location.pathname.replace(/\/+$/, '').toLowerCase() || '/';
    if (normalizedPath === '/checkout' && !isCheckoutOpen) {
      setStep('shipping');
      setIsCheckoutOpen(true);
    }

    const handlePopState = (event: PopStateEvent) => {
      const currentPath = window.location.pathname.replace(/\/+$/, '').toLowerCase() || '/';
      if (currentPath === '/checkout') {
        const params = new URLSearchParams(window.location.search);
        const targetStep = event.state?.checkoutStep || params.get('step') || 'shipping';

        if (targetStep === 'confirmation' && lastOrderSnapshotRef.current) {
          setLastCompletedOrder(lastOrderSnapshotRef.current);
          setIsCheckoutOpen(false);
        } else if (targetStep === 'payment' && stripeSession) {
          setLastCompletedOrder(null);
          setIsCheckoutOpen(true);
          setStep('payment');
        } else {
          setLastCompletedOrder(null);
          setIsCheckoutOpen(true);
          setStep('shipping');
        }

        if (pageContainerRef.current) {
          pageContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
        }
      } else {
        setIsCheckoutOpen(false);
        setLastCompletedOrder(null);
        setStep('shipping');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [setIsCheckoutOpen, setLastCompletedOrder, stripeSession]);

  // Sync URL to /checkout when checkout page opens
  useEffect(() => {
    if (isCheckoutPageVisible) {
      const normalizedPath = window.location.pathname.replace(/\/+$/, '').toLowerCase() || '/';
      if (normalizedPath !== '/checkout') {
        previousPathRef.current = `${window.location.pathname}${window.location.search}` || '/';
        window.history.pushState(
          { view: 'checkout', checkoutStep: lastCompletedOrder ? 'confirmation' : 'shipping', hasPrevStep: true },
          '',
          '/checkout'
        );
      }
      if (pageContainerRef.current) {
        pageContainerRef.current.scrollTop = 0;
      }
      window.scrollTo({ top: 0 });
    }
  }, [isCheckoutPageVisible]);

  // Lock background page scroll while on the dedicated checkout page
  useEffect(() => {
    if (!isCheckoutPageVisible) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isCheckoutPageVisible]);

  useEffect(() => {
    if (!isCheckoutOpen && !lastCompletedOrder) {
      setStep('shipping');
      setIsInitializingStripe(false);
      setIsProcessingPayment(false);
      setStripeInitError(null);
      setStripeSession(null);
      setPreservedCartItems([]);
      setConfirmationEmailStatus({ state: 'idle' });
      lastOrderSnapshotRef.current = null;
    }
  }, [isCheckoutOpen, lastCompletedOrder]);

  // Pre-fill signed-in user's name and email when still using demo defaults
  useEffect(() => {
    if (currentUser && !isCheckoutOpen && !lastCompletedOrder) {
      setName((prev) => (!prev.trim() || prev === DEMO_SHIPPING_DATA.name ? currentUser.name : prev));
      setEmail((prev) => (!prev.trim() || prev === DEMO_SHIPPING_DATA.email ? currentUser.email : prev));
    }
  }, [currentUser, isCheckoutOpen, lastCompletedOrder]);

  useEffect(() => {
    if (step === 'shipping') {
      setCountry(selectedDestination.name);
    }
  }, [selectedDestination.name, step]);

  // Calculate live Stripe Tax whenever checkout items or destination address change
  useEffect(() => {
    if (!isCheckoutOpen || lastCompletedOrder || cart.length === 0) return;

    let cancelled = false;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setStripeTaxState((prev) => ({ ...prev, loading: true }));
      try {
        const res = await fetch(apiUrl('/api/payments/calculate-tax'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            items: cart.map((item) => ({
              productId: item.product.id,
              product: item.product,
              quantity: item.quantity
            })),
            shippingFeeUsd: 0,
            destinationCountry: country,
            destinationCity: city,
            shippingAddress: address,
            postalCode
          })
        });
        const data = await res.json().catch(() => null);
        if (cancelled) return;
        if (res.ok && data) {
          setStripeTaxState({
            loading: false,
            taxAmountUsd: Number(data.taxAmountUsd || 0),
            taxRatePercent: Number(data.taxRatePercent || 0),
            taxCalculationId: data.taxCalculationId || undefined,
            source: data.source === 'stripe_tax' ? 'stripe_tax' : 'estimated',
            taxBreakdown: Array.isArray(data.taxBreakdown) ? data.taxBreakdown : [],
            notice: data.notice
          });
        } else {
          setStripeTaxState((prev) => ({ ...prev, loading: false }));
        }
      } catch (err: any) {
        if (err?.name === 'AbortError' || cancelled) return;
        setStripeTaxState((prev) => ({ ...prev, loading: false }));
      }
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [isCheckoutOpen, lastCompletedOrder, cart, country, city, address, postalCode]);

  if (!isCheckoutPageVisible) return null;

  const activeCart = cart.length > 0 ? cart : preservedCartItems;
  const activeSubtotalUsd =
    cart.length > 0
      ? cartSubtotalUsd
      : activeCart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  const currentDest = WORLDWIDE_DESTINATIONS.find((d) => d.name === country) || selectedDestination;
  const taxAmountUsd = Number((stripeTaxState.taxAmountUsd || 0).toFixed(2));
  const totalUsd = stripeSession
    ? stripeSession.totalUsd
    : Number((activeSubtotalUsd + taxAmountUsd).toFixed(2));

  const restoreStoreUrl = () => {
    const normalizedPath = window.location.pathname.replace(/\/+$/, '').toLowerCase() || '/';
    if (normalizedPath === '/checkout') {
      const target = previousPathRef.current && previousPathRef.current !== '/checkout' ? previousPathRef.current : '/';
      window.history.pushState({}, '', target);
    }
  };

  const handleLeaveCheckout = () => {
    setStep('shipping');
    setIsInitializingStripe(false);
    setIsProcessingPayment(false);
    setStripeInitError(null);
    setStripeSession(null);
    setConfirmedPaymentSummary(null);
    setConfirmationEmailStatus({ state: 'idle' });
    setPreservedCartItems([]);
    lastOrderSnapshotRef.current = null;
    setIsCheckoutOpen(false);
    setLastCompletedOrder(null);
    restoreStoreUrl();
  };

  // Go back strictly 1 step: Confirmation -> Store, Payment -> Shipping -> Store
  const handleStepBack = () => {
    if (isProcessingPayment || isInitializingStripe) return;

    if (lastCompletedOrder) {
      handleLeaveCheckout();
      return;
    }

    if (step === 'payment') {
      setStripeSession(null);
      setStep('shipping');
      window.history.replaceState({ view: 'checkout', checkoutStep: 'shipping' }, '', '/checkout');
      if (pageContainerRef.current) {
        pageContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    if (window.history.state?.view === 'checkout' && window.history.state?.checkoutStep === 'shipping' && window.history.state?.hasPrevStep) {
      window.history.back();
      return;
    }
    handleLeaveCheckout();
  };

  // Step 1 -> Step 2: Create a real Stripe PaymentIntent on the server
  const handleContinueToPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isInitializingStripe || activeCart.length === 0) return;

    if (!currentUser) {
      setIsCheckoutOpen(false);
      setCurrentView('account');
      showToast('Sign In Required', 'Please sign in to your account before purchasing products.', 'info');
      return;
    }

    setStripeInitError(null);
    setIsInitializingStripe(true);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 60000);
    const requestUrl = apiUrl('/api/payments/create-payment-intent');
    const endpointUrl = /^https?:\/\//i.test(requestUrl)
      ? requestUrl
      : `${window.location.origin}${requestUrl}`;

    try {
      const formattedAddress = [address.trim(), postalCode.trim()].filter(Boolean).join(', ');
      const res = await fetch(requestUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          items: activeCart.map((item) => ({
            productId: item.product.id,
            quantity: item.quantity
          })),
          customerName: name.trim(),
          customerEmail: email.trim(),
          destinationCountry: currentDest.name,
          destinationCity: city.trim(),
          shippingAddress: formattedAddress,
          postalCode: postalCode.trim(),
          packagingOption,
          currency: selectedCurrency
        })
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
      if (!res.ok || !data.clientSecret || !data.orderId) {
        const statusLabel = `HTTP ${res.status}${res.statusText ? ` ${res.statusText}` : ''}`;
        const serverMessage =
          typeof data?.error === 'string' && data.error.trim()
            ? data.error.trim()
            : rawText && !rawText.trim().startsWith('<')
            ? rawText.trim().slice(0, 200)
            : '';
        setStripeInitError(
          serverMessage
            ? `${serverMessage} (${statusLabel}) (Endpoint: ${endpointUrl})`
            : `Unable to initialize Stripe Checkout (${statusLabel}) (Endpoint: ${endpointUrl}). Please verify your server and Stripe keys.`
        );
        return;
      }

      const resolvedPublishableKey =
        (typeof data.publishableKey === 'string' && data.publishableKey.trim()) ||
        envPublishableKey;
      if (resolvedPublishableKey && (resolvedPublishableKey !== activePublishableKey || !stripePromise)) {
        setActivePublishableKey(resolvedPublishableKey);
        setIsStripeTestMode(resolvedPublishableKey.startsWith('pk_test_'));
        setStripePromise(loadStripe(resolvedPublishableKey));
      }

      setPreservedCartItems([...activeCart]);
      setStripeTaxState((prev) => ({
        ...prev,
        loading: false,
        taxAmountUsd: Number(data.taxAmountUsd ?? prev.taxAmountUsd ?? 0),
        taxRatePercent: Number(data.taxRatePercent ?? prev.taxRatePercent ?? 0),
        taxCalculationId: data.taxCalculationId || prev.taxCalculationId,
        source: data.taxSource === 'stripe_tax' ? 'stripe_tax' : 'estimated',
        taxBreakdown: Array.isArray(data.taxBreakdown) ? data.taxBreakdown : prev.taxBreakdown
      }));

      setStripeSession({
        clientSecret: data.clientSecret,
        orderId: data.orderId,
        orderNumber: data.orderNumber,
        paymentIntentId: data.paymentIntentId,
        totalUsd: Number(data.totalUsd ?? totalUsd)
      });

      setStep('payment');
      window.history.pushState(
        { view: 'checkout', checkoutStep: 'payment', hasPrevStep: true },
        '',
        '/checkout?step=payment'
      );
      if (pageContainerRef.current) {
        pageContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        setStripeInitError(
          `Payment server request timed out while waking up. Please wait a few seconds and click Continue to Payment again. (Endpoint: ${endpointUrl})`
        );
      } else {
        setStripeInitError(
          `${err?.message || 'Network error while connecting to the Stripe payment server.'} (Endpoint: ${endpointUrl})`
        );
      }
    } finally {
      window.clearTimeout(timeoutId);
      setIsInitializingStripe(false);
    }
  };

  const handleStripeConfirmed = (result: {
    order: Order;
    paymentMethod?: string;
    paidAt?: string;
    emailDelivery?: { success: boolean; error?: string; messageId?: string };
  }) => {
    lastOrderSnapshotRef.current = result.order;
    setConfirmedPaymentSummary({
      methodLabel: result.paymentMethod || 'Stripe Card Payment',
      paidAt: result.paidAt || new Date().toLocaleString(),
      carrier: currentDest.carbonNeutralCarrier,
      estimatedDelivery: currentDest.estimatedDeliveryDays
    });

    if (result.emailDelivery?.success) {
      setConfirmationEmailStatus({
        state: 'sent',
        email: result.order.customerEmail,
        message: `Confirmation email with full payment details sent to ${result.order.customerEmail}.`
      });
    } else if (result.emailDelivery?.error) {
      setConfirmationEmailStatus({
        state: 'error',
        email: result.order.customerEmail,
        message: result.emailDelivery.error
      });
    } else {
      setConfirmationEmailStatus({ state: 'idle' });
    }

    setStripeSession(null);
    window.history.pushState(
      { view: 'checkout', checkoutStep: 'confirmation', hasPrevStep: true },
      '',
      '/checkout?step=confirmation'
    );
    if (pageContainerRef.current) {
      pageContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const currentStep = lastCompletedOrder ? 3 : step === 'payment' ? 2 : 1;
  const backButtonLabel =
    currentStep === 3
      ? 'Back to Store'
      : currentStep === 2
      ? 'Back to Shipping'
      : 'Back to Store';

  const handleHeaderInteraction = () => {
    window.setTimeout(() => {
      const normalizedPath = window.location.pathname.replace(/\/+$/, '').toLowerCase() || '/';
      if (normalizedPath !== '/checkout') {
        setStep('shipping');
        setIsInitializingStripe(false);
        setIsProcessingPayment(false);
        setStripeInitError(null);
        setStripeSession(null);
        setConfirmedPaymentSummary(null);
        setConfirmationEmailStatus({ state: 'idle' });
        setPreservedCartItems([]);
        lastOrderSnapshotRef.current = null;
        setIsCheckoutOpen(false);
        setLastCompletedOrder(null);
      }
    }, 0);
  };

  return (
    <div
      ref={pageContainerRef}
      className="fixed inset-0 z-40 overflow-y-auto bg-[#FAF9F5] text-stone-800 min-h-screen flex flex-col"
    >
      {/* Main Website Navbar */}
      <div onClick={handleHeaderInteraction} className="sticky top-0 z-40">
        <Header />
      </div>

      {/* Dedicated Checkout Sub-Header */}
      <div className="bg-[#FAF9F5]/95 border-b border-stone-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={handleStepBack}
              disabled={isProcessingPayment || isInitializingStripe}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-stone-100 text-stone-700 border border-stone-200 text-xs font-semibold transition disabled:opacity-50"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-emerald-800" />
              <span>{backButtonLabel}</span>
            </button>
          </div>

          {/* Step Indicator */}
          <nav aria-label="Checkout progress" className="hidden md:flex items-center gap-2 text-xs font-semibold">
            {[
              { stepNum: 1, label: 'Shipping' },
              { stepNum: 2, label: 'Payment' },
              { stepNum: 3, label: 'Confirmation' }
            ].map((item, idx) => (
              <React.Fragment key={item.stepNum}>
                <div
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-full border transition ${
                    currentStep === item.stepNum
                      ? 'bg-forest-900 text-white border-forest-900'
                      : currentStep > item.stepNum
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-white text-stone-400 border-stone-200'
                  }`}
                >
                  {currentStep > item.stepNum ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <span>{item.stepNum}.</span>
                  )}
                  <span>{item.label}</span>
                </div>
                {idx < 2 && <span className="text-stone-300">—</span>}
              </React.Fragment>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl shrink-0">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            <span>Secure Checkout</span>
          </div>
        </div>
      </div>

      {/* Main Checkout Page Content */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {lastCompletedOrder ? (
          /* Step 3: Full-Page Payment Confirmation */
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="bg-white rounded-3xl p-6 sm:p-10 shadow-sm border border-stone-200 text-center space-y-6">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-800 rounded-full mx-auto flex items-center justify-center shadow-md">
                <CheckCircle2 className="w-9 h-9" />
              </div>

              <div className="space-y-1.5">
                <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                  Payment Confirmed • Order Placed
                </span>
                <h1 className="font-serif text-2xl sm:text-3xl font-bold text-forest-950 mt-2">
                  Thank You!
                </h1>
                <p className="text-sm text-stone-500">
                  Order <strong className="text-stone-800">{lastCompletedOrder.orderNumber}</strong> has been paid via Stripe and transmitted to our verified artisan partners. A confirmation receipt with all payment details has been sent to <strong className="text-stone-700">{lastCompletedOrder.customerEmail}</strong>.
                </p>

                {confirmationEmailStatus.state === 'sent' && (
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3.5 py-2 rounded-xl mt-2">
                    <Mail className="w-3.5 h-3.5 text-emerald-700" />
                    <span>{confirmationEmailStatus.message}</span>
                  </div>
                )}

                {confirmationEmailStatus.state === 'error' && (
                  <div className="inline-flex items-center gap-2 text-xs font-medium text-amber-900 bg-amber-50 border border-amber-200 px-3.5 py-2 rounded-xl mt-2">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>{confirmationEmailStatus.message}</span>
                  </div>
                )}
              </div>

              {/* Payment & Shipping Confirmation Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
                <div className="bg-stone-50 rounded-2xl p-4 border border-stone-200 space-y-2 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-forest-950 uppercase tracking-wider text-[11px]">
                    <Receipt className="w-4 h-4 text-emerald-700" />
                    <span>Payment Confirmation</span>
                  </div>
                  <div className="space-y-1 text-stone-600">
                    <div className="flex justify-between gap-2">
                      <span>Status:</span>
                      <span className="font-bold text-emerald-700 uppercase">{lastCompletedOrder.paymentStatus || 'paid'}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span>Method:</span>
                      <span className="font-semibold text-stone-900">
                        {confirmedPaymentSummary?.methodLabel || 'Stripe Payment'}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span>Order ID:</span>
                      <span className="font-mono text-[11px] text-stone-800 truncate" title={lastCompletedOrder.id}>
                        {lastCompletedOrder.id}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span>Transaction ID:</span>
                      <span className="font-mono text-[11px] text-stone-800 truncate" title={lastCompletedOrder.paymentIntentId}>
                        {lastCompletedOrder.paymentIntentId || 'Confirmed'}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span>Date:</span>
                      <span className="text-stone-800">{confirmedPaymentSummary?.paidAt || lastCompletedOrder.date}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-stone-50 rounded-2xl p-4 border border-stone-200 space-y-2 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-forest-950 uppercase tracking-wider text-[11px]">
                    <Plane className="w-4 h-4 text-emerald-700" />
                    <span>Shipping Details</span>
                  </div>
                  <div className="space-y-1 text-stone-600">
                    <div className="font-semibold text-stone-900">{lastCompletedOrder.customerName}</div>
                    <div>{lastCompletedOrder.shippingAddress}</div>
                    <div>
                      {lastCompletedOrder.destinationCity}, {lastCompletedOrder.destinationCountry}
                    </div>
                  </div>
                </div>
              </div>

              {/* Split Vendor Sub-Orders Breakdown */}
              {lastCompletedOrder.subOrders && lastCompletedOrder.subOrders.length > 0 && (
                <div className="bg-emerald-50/60 rounded-2xl p-5 border border-emerald-200 text-left space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-950">
                      <Store className="w-4 h-4 text-emerald-700" />
                      <span>
                        Split into {lastCompletedOrder.subOrders.length}{' '}
                        {lastCompletedOrder.subOrders.length === 1 ? 'Vendor Sub-Order' : 'Vendor Sub-Orders'}
                      </span>
                    </div>
                    <span className="text-[11px] text-emerald-800 font-medium">
                      Parent Order: <span className="font-mono font-semibold">{lastCompletedOrder.id}</span>
                    </span>
                  </div>

                  <p className="text-[11px] text-stone-600">
                    Each verified shop receives only its own sub-order and fulfills its items independently.
                  </p>

                  <div className="space-y-3">
                    {lastCompletedOrder.subOrders.map((sub) => (
                      <div
                        key={sub.id}
                        className="bg-white rounded-xl p-4 border border-emerald-200/80 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-stone-100">
                          <div>
                            <div className="text-xs font-bold text-forest-950">{sub.vendorName}</div>
                            <div className="text-[10px] text-stone-500 font-mono">
                              Sub-Order: {sub.subOrderNumber} • ID: {sub.id}
                            </div>
                          </div>
                          <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                            {sub.status}
                          </span>
                        </div>

                        <div className="space-y-2">
                          {sub.items.map((item) => (
                            <div key={item.product.id} className="flex items-center justify-between text-xs gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <img
                                  src={item.product.images[0]}
                                  alt={item.product.name}
                                  className="w-8 h-8 rounded-lg object-cover border border-stone-200 shrink-0"
                                />
                                <div className="min-w-0">
                                  <p className="font-medium text-stone-900 truncate">{item.product.name}</p>
                                  <p className="text-[10px] text-stone-500">Qty: {item.quantity}</p>
                                </div>
                              </div>
                              <span className="font-semibold text-forest-950 shrink-0">
                                {formatPrice(item.product.price * item.quantity)}
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-[11px] text-stone-600">
                          <span className="font-mono text-stone-400">Tracking: {sub.trackingNumber}</span>
                          <span className="font-bold text-emerald-800">
                            Vendor Subtotal: {formatPrice(sub.subtotal)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Confirmed Order Summary */}
              {lastCompletedOrder.items && lastCompletedOrder.items.length > 0 && (
                <div className="bg-stone-50 rounded-2xl p-5 border border-stone-200 text-left space-y-3">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-stone-500">Order Summary</h2>
                  <div className="divide-y divide-stone-200">
                    {lastCompletedOrder.items.map((item) => (
                      <div key={item.product.id} className="py-2.5 flex items-center justify-between text-xs gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={item.product.images[0]}
                            alt={item.product.name}
                            className="w-10 h-10 rounded-lg object-cover border border-stone-200 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-stone-900 truncate">{item.product.name}</p>
                            <p className="text-[11px] text-stone-500">Qty: {item.quantity}</p>
                          </div>
                        </div>
                        <span className="font-bold text-forest-950 shrink-0">
                          {formatPrice(item.product.price * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="pt-3 border-t border-stone-200 space-y-1.5 text-xs text-stone-600">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span>{formatPrice(lastCompletedOrder.subtotal)}</span>
                    </div>
                    {lastCompletedOrder.taxAmount !== undefined && (
                      <div className="flex justify-between">
                        <span>
                          {lastCompletedOrder.taxSource === 'stripe_tax' ? 'Stripe Tax' : 'Tax'}
                          {lastCompletedOrder.taxRatePercent ? ` (${lastCompletedOrder.taxRatePercent}%)` : ''}
                        </span>
                        <span>{formatPrice(lastCompletedOrder.taxAmount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-bold text-sm text-forest-950 pt-2 border-t border-stone-200">
                      <span>Total Paid</span>
                      <span className="text-emerald-800">{formatPrice(lastCompletedOrder.total)}</span>
                    </div>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleLeaveCheckout}
                className="w-full sm:w-auto bg-forest-900 hover:bg-forest-800 text-white font-bold text-sm py-3.5 px-8 rounded-xl transition shadow-md"
              >
                Continue Exploring Catalog
              </button>
            </div>
          </div>
        ) : !currentUser ? (
          /* Sign-In Required Gate on /checkout */
          <div className="max-w-lg mx-auto bg-white rounded-3xl p-10 border border-stone-200 shadow-sm text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-800 mx-auto flex items-center justify-center">
              <Lock className="w-7 h-7" />
            </div>
            <h1 className="font-serif text-2xl font-bold text-forest-950">Sign In Required</h1>
            <p className="text-xs sm:text-sm text-stone-500">
              Please sign in to your account before completing your purchase.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  handleLeaveCheckout();
                  setCurrentView('account');
                }}
                className="w-full sm:w-auto bg-forest-900 hover:bg-forest-800 text-white font-bold text-xs sm:text-sm py-3 px-6 rounded-xl transition shadow"
              >
                Sign In to Continue
              </button>
              <button
                type="button"
                onClick={handleLeaveCheckout}
                className="w-full sm:w-auto bg-stone-100 hover:bg-stone-200 text-stone-700 font-semibold text-xs sm:text-sm py-3 px-6 rounded-xl transition"
              >
                Return to Store
              </button>
            </div>
          </div>
        ) : activeCart.length === 0 ? (
          /* Empty Cart State on /checkout */
          <div className="max-w-lg mx-auto bg-white rounded-3xl p-10 border border-stone-200 shadow-sm text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-stone-100 mx-auto flex items-center justify-center text-stone-400">
              <ShoppingBag className="w-7 h-7" />
            </div>
            <h1 className="font-serif text-2xl font-bold text-forest-950">Your Bag is Empty</h1>
            <p className="text-xs sm:text-sm text-stone-500">
              Add verified sustainable products to your bag before proceeding to checkout.
            </p>
            <button
              type="button"
              onClick={handleLeaveCheckout}
              className="bg-forest-900 hover:bg-forest-800 text-white font-bold text-xs sm:text-sm py-3 px-6 rounded-xl transition shadow-md"
            >
              Return to Eco Catalog
            </button>
          </div>
        ) : (
          /* Full-Page Two-Column Stripe Checkout Experience */
          <div className="space-y-6">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <Globe2 className="w-6 h-6 text-emerald-800" />
                <h1 className="font-serif text-2xl sm:text-3xl font-bold text-forest-950">
                  Sustainable Checkout
                </h1>
              </div>
              <p className="text-xs sm:text-sm text-stone-500">
                Certified carbon-neutral delivery from verified eco makers to your doorstep anywhere in the world.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Column: Step 1 (Shipping) or Step 2 (Live Stripe PaymentElement) */}
              <section className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-stone-200 space-y-6">
                {step === 'shipping' ? (
                  <>
                    <div className="flex items-center justify-between pb-4 border-b border-stone-100">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                          Step 1 of 2
                        </span>
                        <h2 className="font-serif text-xl font-bold text-forest-950">
                          Contact &amp; Shipping Details
                        </h2>
                      </div>
                      <Plane className="w-5 h-5 text-emerald-700" />
                    </div>

                    <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between gap-2">
                      <span>Pre-filled with demo shipping data for Stripe testing — edit any field or continue directly.</span>
                      <span className="font-bold uppercase tracking-wider text-[10px] bg-white px-2 py-0.5 rounded-md border border-emerald-200 shrink-0">
                        Demo Data
                      </span>
                    </div>

                    <form onSubmit={handleContinueToPayment} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="text-xs font-semibold text-stone-700 block mb-1.5">Full Name</label>
                          <input
                            type="text"
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Jane Doe"
                            className="w-full text-sm p-3 rounded-xl border border-stone-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none transition"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-stone-700 block mb-1.5">Email Address</label>
                          <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            className="w-full text-sm p-3 rounded-xl border border-stone-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none transition"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="text-xs font-semibold text-stone-700 block mb-1.5">Phone Number</label>
                          <input
                            type="tel"
                            required
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="+1 (503) 555-0194"
                            className="w-full text-sm p-3 rounded-xl border border-stone-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none transition"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-stone-700 block mb-1.5">Destination Country</label>
                          <select
                            value={country}
                            onChange={(e) => setCountry(e.target.value)}
                            className="w-full text-sm p-3 rounded-xl border border-stone-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none bg-stone-50 font-medium transition"
                          >
                            {WORLDWIDE_DESTINATIONS.map((d) => (
                              <option key={d.code} value={d.name}>
                                {d.flag} {d.name} ({d.estimatedDeliveryDays})
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="text-xs font-semibold text-stone-700 block mb-1.5">Street Address</label>
                        <input
                          type="text"
                          required
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          placeholder="742 Evergreen Terrace"
                          className="w-full text-sm p-3 rounded-xl border border-stone-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none transition"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="text-xs font-semibold text-stone-700 block mb-1.5">City</label>
                          <input
                            type="text"
                            required
                            value={city}
                            onChange={(e) => setCity(e.target.value)}
                            placeholder="Portland"
                            className="w-full text-sm p-3 rounded-xl border border-stone-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none transition"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-stone-700 block mb-1.5">Postal / ZIP Code</label>
                          <input
                            type="text"
                            required
                            value={postalCode}
                            onChange={(e) => setPostalCode(e.target.value)}
                            placeholder="97205"
                            className="w-full text-sm p-3 rounded-xl border border-stone-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none transition"
                          />
                        </div>
                      </div>

                      {stripeInitError && (
                        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                          <span>{stripeInitError}</span>
                        </div>
                      )}

                      <div className="pt-2">
                        <button
                          type="submit"
                          disabled={isInitializingStripe}
                          className="w-full bg-forest-900 hover:bg-forest-800 disabled:opacity-50 text-white font-bold text-sm py-3.5 px-5 rounded-xl shadow-lg transition flex items-center justify-center gap-2"
                        >
                          {isInitializingStripe ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin text-emerald-300" />
                              <span>Initializing Stripe Payment...</span>
                            </>
                          ) : (
                            <>
                              <span>Continue to Payment • {formatPrice(totalUsd)}</span>
                              <ArrowRight className="w-4 h-4 text-emerald-400" />
                            </>
                          )}
                        </button>
                      </div>
                    </form>
                  </>
                ) : (
                  /* Step 2: Live Stripe Payment Gateway */
                  <div className="space-y-5">
                    <div className="flex items-center justify-between pb-4 border-b border-stone-100">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                          Step 2 of 2
                        </span>
                        <h2 className="font-serif text-xl font-bold text-forest-950">
                          Stripe Payment Details
                        </h2>
                      </div>
                      <Lock className="w-5 h-5 text-emerald-700" />
                    </div>

                    {/* Compact Shipping Summary */}
                    <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="text-stone-600 space-y-0.5">
                        <div className="font-semibold text-stone-900">
                          {name} • {email}
                        </div>
                        <div>
                          {address}, {city}, {postalCode}, {country}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleStepBack}
                        disabled={isProcessingPayment}
                        className="text-emerald-800 hover:text-emerald-950 font-semibold underline shrink-0 self-start sm:self-center disabled:opacity-50"
                      >
                        Change
                      </button>
                    </div>

                    {stripePromise && stripeSession?.clientSecret ? (
                      <Elements
                        key={`${activePublishableKey}:${stripeSession.clientSecret}`}
                        stripe={stripePromise}
                        options={{
                          clientSecret: stripeSession.clientSecret,
                          appearance: {
                            theme: 'stripe',
                            variables: {
                              colorPrimary: '#14532d',
                              borderRadius: '12px'
                            }
                          }
                        }}
                      >
                        <StripePaymentForm
                          clientSecret={stripeSession.clientSecret}
                          orderId={stripeSession.orderId}
                          isStripeTestMode={isStripeTestMode}
                          customerName={name.trim()}
                          customerEmail={email.trim()}
                          customerPhone={phone.trim()}
                          billingAddress={{
                            line1: address.trim(),
                            city: city.trim(),
                            postal_code: postalCode.trim(),
                            country: currentDest.code
                          }}
                          totalUsd={totalUsd}
                          displayTotal={formatPrice(totalUsd)}
                          selectedCurrency={selectedCurrency}
                          isProcessingExternal={isProcessingPayment}
                          onProcessingChange={setIsProcessingPayment}
                          onBack={handleStepBack}
                          onConfirmed={handleStripeConfirmed}
                        />
                      </Elements>
                    ) : (
                      <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-2">
                        <div className="font-bold flex items-center gap-1.5">
                          <AlertCircle className="w-4 h-4 text-rose-600" />
                          <span>Stripe Publishable Key Missing</span>
                        </div>
                        <p>
                          Please set <code className="font-mono font-semibold">VITE_STRIPE_PUBLISHABLE_KEY</code> and{' '}
                          <code className="font-mono font-semibold">STRIPE_SECRET_KEY</code> in <code className="font-mono">.env</code> and restart the dev server to test Stripe Checkout.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </section>

              {/* Right Column: Full Order Summary */}
              <aside className="lg:col-span-5 lg:sticky lg:top-28 space-y-5">
                <div className="bg-white rounded-3xl p-6 shadow-sm border border-stone-200 space-y-5">
                  <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                    <h2 className="font-serif text-lg font-bold text-forest-950">Order Summary</h2>
                    <span className="text-xs font-semibold text-stone-500">
                      {activeCart.reduce((acc, item) => acc + item.quantity, 0)} items
                    </span>
                  </div>

                  {/* Line Items */}
                  <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                    {activeCart.map((item) => (
                      <div key={item.product.id} className="flex items-center gap-3">
                        <img
                          src={item.product.images[0]}
                          alt={item.product.name}
                          className="w-14 h-14 rounded-xl object-cover border border-stone-100 shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded">
                            {item.product.companyName}
                          </span>
                          <p className="text-xs font-semibold text-stone-900 truncate mt-0.5">
                            {item.product.name}
                          </p>
                          <p className="text-[11px] text-stone-500">Qty: {item.quantity}</p>
                        </div>
                        <div className="text-xs font-bold text-forest-950 shrink-0">
                          {formatPrice(item.product.price * item.quantity)}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Cost Breakdown */}
                  <div className="pt-4 border-t border-stone-100 text-xs space-y-2.5">
                    <div className="flex justify-between text-stone-600">
                      <span>Subtotal</span>
                      <span className="font-medium text-stone-900">{formatPrice(activeSubtotalUsd)}</span>
                    </div>
                    <div className="flex justify-between items-start gap-2 text-stone-600">
                      <div>
                        <span className="flex items-center gap-1.5">
                          <span>
                            {stripeTaxState.source === 'stripe_tax' ? 'Stripe Tax' : 'Estimated Tax'}
                            {stripeTaxState.taxRatePercent > 0 ? ` (${stripeTaxState.taxRatePercent}%)` : ''}
                          </span>
                        </span>
                        {stripeTaxState.taxBreakdown.length > 0 && (
                          <span className="block text-[10px] text-stone-400">
                            {stripeTaxState.taxBreakdown
                              .map((b) => `${b.taxType} • ${b.jurisdiction}`)
                              .join(', ')}
                          </span>
                        )}
                      </div>
                      <span className="font-medium text-stone-900 shrink-0">
                        {stripeTaxState.loading ? (
                          <span className="inline-flex items-center gap-1 text-stone-400">
                            <Loader2 className="w-3 h-3 animate-spin" />
                            <span>Calculating...</span>
                          </span>
                        ) : (
                          formatPrice(taxAmountUsd)
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between font-bold text-base text-forest-950 pt-3 border-t border-stone-200">
                      <span>Total Worldwide Charge</span>
                      <span className="text-emerald-800">{formatPrice(totalUsd)}</span>
                    </div>
                  </div>
                </div>
              </aside>
            </div>
          </div>
        )}
      </main>

      {/* Checkout Page Footer */}
      <footer className="border-t border-stone-200 bg-white/80 py-5 px-4 sm:px-6 lg:px-8 mt-auto">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-stone-500">
          <span>© {new Date().getFullYear()} EcoSphere Inc. Certified Sustainable Commerce.</span>
          <span className="flex items-center gap-1.5 text-stone-600">
            <Lock className="w-3.5 h-3.5 text-emerald-700" />
            <span>{isStripeTestMode ? 'Stripe Test Mode • Powered by Stripe' : 'Secured by Stripe'}</span>
          </span>
        </div>
      </footer>
    </div>
  );
};
