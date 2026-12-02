import React, { useState, useEffect } from 'react';
import { 
  X, 
  Globe2, 
  ShieldCheck, 
  CheckCircle2, 
  Leaf, 
  PackageCheck, 
  ArrowRight,
  ArrowLeft,
  Plane,
  Sparkles,
  Lock,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { useApp } from '../../context/AppContext';
import { WORLDWIDE_DESTINATIONS } from '../../data/mockData';

const stripePublishableKey = (import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '').trim();
const stripePromise = stripePublishableKey ? loadStripe(stripePublishableKey) : null;

interface StripePaymentStepProps {
  orderId: string;
  customerEmail: string;
  totalUsd: number;
  displayTotal: string;
  selectedCurrency: string;
  onBack: () => void;
  onSuccess: () => void;
}

const StripePaymentStep: React.FC<StripePaymentStepProps> = ({
  orderId,
  customerEmail,
  totalUsd,
  displayTotal,
  selectedCurrency,
  onBack,
  onSuccess
}) => {
  const stripe = useStripe();
  const elements = useElements();
  const { confirmStripeOrder } = useApp();

  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setIsProcessing(true);
    setErrorMessage(null);

    try {
      sessionStorage.setItem('ecosphere_pending_stripe_order_id', orderId);

      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: window.location.origin,
          receipt_email: customerEmail
        },
        redirect: 'if_required'
      });

      if (error) {
        sessionStorage.removeItem('ecosphere_pending_stripe_order_id');
        setErrorMessage(
          error.message || 'Payment could not be completed. Please check your payment details and try again.'
        );
        setIsProcessing(false);
        return;
      }

      if (paymentIntent && (paymentIntent.status === 'succeeded' || paymentIntent.status === 'processing')) {
        sessionStorage.removeItem('ecosphere_pending_stripe_order_id');
        const confirmation = await confirmStripeOrder(orderId, paymentIntent.id);
        if (!confirmation.success) {
          setErrorMessage(confirmation.error || 'Payment succeeded, but order confirmation failed.');
          setIsProcessing(false);
          return;
        }
        onSuccess();
      } else {
        sessionStorage.removeItem('ecosphere_pending_stripe_order_id');
        setErrorMessage('Payment was not completed. Please try another payment method.');
      }
    } catch (err: any) {
      sessionStorage.removeItem('ecosphere_pending_stripe_order_id');
      setErrorMessage(err?.message || 'An unexpected error occurred during payment.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <form onSubmit={handlePaymentSubmit} className="space-y-4">
      <div className="p-4 bg-white rounded-2xl border border-stone-200">
        <PaymentElement options={{ layout: 'tabs' }} />
      </div>

      {errorMessage && (
        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="flex items-center justify-between text-[11px] text-stone-500 px-1">
        <span className="flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5 text-emerald-700" />
          <span>Encrypted &amp; processed securely via Stripe</span>
        </span>
        {selectedCurrency !== 'USD' && (
          <span>Charged in USD (${totalUsd.toFixed(2)})</span>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-2.5">
        <button
          type="button"
          onClick={onBack}
          disabled={isProcessing}
          className="sm:w-auto px-4 py-3.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 font-semibold text-xs transition flex items-center justify-center gap-1.5 disabled:opacity-50"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Edit Shipping</span>
        </button>

        <button
          type="submit"
          disabled={!stripe || !elements || isProcessing}
          className="flex-1 bg-forest-900 hover:bg-forest-800 text-white font-bold text-xs sm:text-sm py-3.5 px-4 rounded-xl shadow-lg transition flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-emerald-300" />
              <span>Processing Secure Payment...</span>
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
    setLastCompletedOrder
  } = useApp();

  const [name, setName] = useState('Eleanor Vance');
  const [email, setEmail] = useState('eleanor.vance@sustainable-mail.com');
  const [country, setCountry] = useState(selectedDestination.name);
  const [city, setCity] = useState('London');
  const [address, setAddress] = useState('42 Kensington Green');
  const [postalCode, setPostalCode] = useState('W8 4PT');
  const [isInitializingPayment, setIsInitializingPayment] = useState(false);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [pendingOrderId, setPendingOrderId] = useState<string | null>(null);
  const [serverTotalUsd, setServerTotalUsd] = useState<number | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  useEffect(() => {
    if (!isCheckoutOpen) {
      setClientSecret(null);
      setPendingOrderId(null);
      setServerTotalUsd(null);
      setCheckoutError(null);
      setIsInitializingPayment(false);
    }
  }, [isCheckoutOpen]);

  if (!isCheckoutOpen && !lastCompletedOrder) return null;

  const currentDest = WORLDWIDE_DESTINATIONS.find((d) => d.name === country) || selectedDestination;
  const shippingFee = cartSubtotalUsd >= currentDest.freeShippingThresholdUsd ? 0 : currentDest.shippingCostUsd;
  const packagingFee = packagingOption.includes('Mushroom') ? 3.0 : 0.0;
  const totalUsd = cartSubtotalUsd + shippingFee + packagingFee;

  const handleCloseCheckout = () => {
    setClientSecret(null);
    setPendingOrderId(null);
    setServerTotalUsd(null);
    setCheckoutError(null);
    setIsCheckoutOpen(false);
  };

  const handleContinueToPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError(null);

    if (!stripePromise) {
      setCheckoutError(
        'Stripe publishable key is missing. Add VITE_STRIPE_PUBLISHABLE_KEY to your .env file and restart the dev server.'
      );
      return;
    }

    if (cart.length === 0) {
      setCheckoutError('Your cart is empty.');
      return;
    }

    setIsInitializingPayment(true);
    try {
      const res = await fetch('/api/payments/create-payment-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: cart.map((item) => ({
            productId: item.product.id,
            quantity: item.quantity
          })),
          customerName: name,
          customerEmail: email,
          destinationCountry: country,
          destinationCity: city,
          shippingAddress: `${address}, ${postalCode}`,
          packagingOption,
          currency: selectedCurrency
        })
      });

      const data = await res.json();
      if (!res.ok || !data.clientSecret || !data.orderId) {
        setCheckoutError(data.error || 'Could not initialize payment. Please try again.');
        return;
      }

      setClientSecret(data.clientSecret);
      setPendingOrderId(data.orderId);
      setServerTotalUsd(typeof data.totalUsd === 'number' ? data.totalUsd : totalUsd);
    } catch (err: any) {
      setCheckoutError(err?.message || 'Unable to connect to the payment server. Please ensure the backend is running.');
    } finally {
      setIsInitializingPayment(false);
    }
  };

  // If order completed, show the Sustainability Certificate & confirmation!
  if (lastCompletedOrder) {
    const order = lastCompletedOrder;
    return (
      <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="relative bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-stone-200 text-center space-y-6">
          
          <button
            onClick={() => setLastCompletedOrder(null)}
            className="absolute top-4 right-4 p-2 text-stone-400 hover:text-stone-700 rounded-full hover:bg-stone-100"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Celebration Badge */}
          <div className="w-16 h-16 bg-emerald-100 text-emerald-800 rounded-full mx-auto flex items-center justify-center shadow-md">
            <CheckCircle2 className="w-9 h-9" />
          </div>

          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
              Worldwide Order Confirmed
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-forest-950 mt-2">
              Thank You for Living Sustainably!
            </h2>
            <p className="text-xs text-stone-500">
              Order <strong className="text-stone-800">{order.orderNumber}</strong> has been transmitted to our artisan partners.
            </p>
          </div>

          {/* Environmental Certificate Box */}
          <div className="bg-gradient-to-br from-forest-950 to-forest-900 text-white rounded-2xl p-5 text-left border border-forest-800 space-y-3">
            <div className="flex items-center justify-between text-xs pb-2 border-b border-forest-800">
              <span className="text-emerald-300 font-bold flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                Verified Planetary Dividend Certificate
              </span>
              <span className="text-[10px] text-stone-400">Tracking: {order.trackingNumber}</span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-center text-xs">
              <div className="bg-white/10 p-2.5 rounded-xl">
                <div className="text-lg font-bold text-emerald-300">{order.plasticEliminatedLbs} lbs</div>
                <div className="text-[10px] text-stone-300">Plastic Saved</div>
              </div>
              <div className="bg-white/10 p-2.5 rounded-xl">
                <div className="text-lg font-bold text-emerald-300">{order.co2OffsetKg} kg</div>
                <div className="text-[10px] text-stone-300">CO₂ Balanced</div>
              </div>
            </div>

            <div className="text-[11px] text-stone-300 pt-1 leading-relaxed">
              Shipping to <strong>{order.destinationCity}, {order.destinationCountry}</strong> in <strong>{order.packagingOption}</strong> via 100% carbon-offset dispatch.
            </div>
          </div>

          <button
            onClick={() => setLastCompletedOrder(null)}
            className="w-full bg-forest-900 hover:bg-forest-800 text-white font-bold text-xs sm:text-sm py-3 px-4 rounded-xl transition shadow-md"
          >
            Continue Exploring Eco Catalog
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-stone-200 animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
        
        {/* Close Button */}
        <button
          onClick={handleCloseCheckout}
          className="absolute top-4 right-4 p-2 text-stone-400 hover:text-stone-700 rounded-full hover:bg-stone-100"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="space-y-1 mb-6">
          <div className="flex items-center gap-2">
            <Globe2 className="w-5 h-5 text-emerald-800" />
            <h2 className="font-serif text-2xl font-bold text-forest-950">
              Worldwide Sustainable Checkout
            </h2>
          </div>
          <p className="text-xs text-stone-500">
            Certified carbon-neutral delivery from verified eco makers to your doorstep anywhere in the world.
          </p>
        </div>

        {!clientSecret || !pendingOrderId ? (
          <form onSubmit={handleContinueToPayment} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-stone-700 block mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-stone-300 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-500 outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-stone-700 block mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-stone-300 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-500 outline-none"
                />
              </div>
            </div>

            {/* Worldwide Destination Country */}
            <div>
              <label className="text-xs font-semibold text-stone-700 block mb-1">Destination Country</label>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-stone-300 focus:border-emerald-600 outline-none bg-stone-50 font-medium"
              >
                {WORLDWIDE_DESTINATIONS.map((d) => (
                  <option key={d.code} value={d.name}>
                    {d.flag} {d.name} ({d.estimatedDeliveryDays} • {d.carbonNeutralCarrier})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="text-xs font-semibold text-stone-700 block mb-1">Street Address</label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-stone-300 focus:border-emerald-600 outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-stone-700 block mb-1">City</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-stone-300 focus:border-emerald-600 outline-none"
                />
              </div>
            </div>

            {/* Order Summary Pill */}
            <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 text-xs space-y-2">
              <div className="flex justify-between text-stone-600">
                <span>Items Total ({cart.length} unique products)</span>
                <span>{formatPrice(cartSubtotalUsd)}</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Carrier: {currentDest.carbonNeutralCarrier}</span>
                <span>{shippingFee === 0 ? <strong className="text-emerald-700">FREE</strong> : formatPrice(shippingFee)}</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Packaging ({packagingOption})</span>
                <span>{packagingFee === 0 ? 'Included' : formatPrice(packagingFee)}</span>
              </div>
              <div className="flex justify-between font-bold text-sm text-forest-950 pt-2 border-t border-stone-200">
                <span>Total Worldwide Charge</span>
                <span className="text-emerald-800">{formatPrice(totalUsd)}</span>
              </div>
            </div>

            {checkoutError && (
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span>{checkoutError}</span>
              </div>
            )}

            {/* Action button */}
            <button
              type="submit"
              disabled={isInitializingPayment}
              className="w-full bg-forest-900 hover:bg-forest-800 text-white font-bold text-xs sm:text-sm py-3.5 px-4 rounded-xl shadow-lg transition flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isInitializingPayment ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-300" />
                  <span>Preparing Secure Stripe Payment...</span>
                </>
              ) : (
                <>
                  <span>Continue to Payment • {formatPrice(totalUsd)}</span>
                  <ArrowRight className="w-4 h-4 text-emerald-400" />
                </>
              )}
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            {/* Compact Shipping & Total Summary */}
            <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="text-stone-600">
                <span className="font-semibold text-stone-800">{name}</span> • {address}, {city}, {country}
              </div>
              <div className="font-bold text-sm text-emerald-800 shrink-0">
                {formatPrice(serverTotalUsd ?? totalUsd)}
              </div>
            </div>

            <Elements
              stripe={stripePromise}
              options={{
                clientSecret,
                appearance: {
                  theme: 'stripe',
                  variables: {
                    colorPrimary: '#065f46',
                    borderRadius: '12px'
                  }
                }
              }}
            >
              <StripePaymentStep
                orderId={pendingOrderId}
                customerEmail={email}
                totalUsd={serverTotalUsd ?? totalUsd}
                displayTotal={formatPrice(serverTotalUsd ?? totalUsd)}
                selectedCurrency={selectedCurrency}
                onBack={() => {
                  setClientSecret(null);
                  setPendingOrderId(null);
                  setServerTotalUsd(null);
                }}
                onSuccess={() => {
                  setClientSecret(null);
                  setPendingOrderId(null);
                  setServerTotalUsd(null);
                }}
              />
            </Elements>
          </div>
        )}

      </div>
    </div>
  );
};
