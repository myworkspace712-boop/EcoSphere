import React from 'react';
import { 
  X, 
  Trash2, 
  Plus, 
  Minus, 
  Package, 
  Globe2, 
  ShieldCheck, 
  ArrowRight,
  ShoppingBag,
  Leaf
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const CartDrawer: React.FC = () => {
  const { 
    isCartOpen, 
    setIsCartOpen, 
    cart, 
    updateCartQuantity, 
    removeFromCart, 
    clearCart,
    cartCount,
    cartSubtotalUsd,
    formatPrice,
    selectedDestination,
    packagingOption,
    setPackagingOption,
    setIsCheckoutOpen
  } = useApp();

  if (!isCartOpen) return null;

  const shippingFee = cartSubtotalUsd >= selectedDestination.freeShippingThresholdUsd ? 0 : selectedDestination.shippingCostUsd;
  const packagingFee = packagingOption.includes('Mushroom') ? 3.0 : 0.0;
  const totalUsd = cartSubtotalUsd + shippingFee + packagingFee;

  const totalPlasticSaved = cart.reduce((sum, item) => sum + item.product.plasticSavedLbs * item.quantity, 0);

  const handleProceedToCheckout = () => {
    setIsCartOpen(false);
    setIsCheckoutOpen(true);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-[#FAF9F5] shadow-2xl border-l border-stone-200 flex flex-col justify-between">
          
          {/* Header */}
          <div className="p-5 bg-white border-b border-stone-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-emerald-800" />
              <h3 className="font-serif text-lg font-bold text-forest-950">
                Eco Cart ({cartCount})
              </h3>
            </div>
            <button
              onClick={() => setIsCartOpen(false)}
              className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-100 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {cart.length > 0 ? (
              <>
                {/* Worldwide Carbon-Free Notice */}
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-900 flex items-center gap-2">
                  <Globe2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>
                    Ships to <strong>{selectedDestination.flag} {selectedDestination.name}</strong> with 100% carbon-neutral offset.
                  </span>
                </div>

                {/* Items */}
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div key={item.product.id} className="bg-white p-3.5 rounded-2xl border border-stone-200 flex gap-3 shadow-sm">
                      <img
                        src={item.product.images[0]}
                        alt={item.product.name}
                        className="w-16 h-16 rounded-xl object-cover border border-stone-100"
                      />
                      <div className="flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded">
                              {item.product.companyName}
                            </span>
                            <button
                              onClick={() => removeFromCart(item.product.id)}
                              className="text-stone-400 hover:text-rose-600 transition"
                              title="Remove item"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <h4 className="font-semibold text-xs text-stone-900 mt-1 line-clamp-1">
                            {item.product.name}
                          </h4>
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <span className="font-bold text-xs text-forest-950">
                            {formatPrice(item.product.price * item.quantity)}
                          </span>

                          <div className="flex items-center border border-stone-200 rounded-lg bg-stone-50">
                            <button
                              onClick={() => updateCartQuantity(item.product.id, item.quantity - 1)}
                              className="px-2 py-0.5 text-xs text-stone-600 hover:bg-stone-200"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2 text-xs font-bold text-stone-800">{item.quantity}</span>
                            <button
                              onClick={() => updateCartQuantity(item.product.id, item.quantity + 1)}
                              className="px-2 py-0.5 text-xs text-stone-600 hover:bg-stone-200"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Eco Packaging Selector */}
                <div className="bg-white p-3.5 rounded-2xl border border-stone-200 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-forest-950">
                    <Package className="w-4 h-4 text-emerald-700" />
                    Eco Packaging Options
                  </div>
                  <select
                    value={packagingOption}
                    onChange={(e) => setPackagingOption(e.target.value)}
                    className="w-full bg-stone-50 text-xs p-2 rounded-xl border border-stone-200 outline-none"
                  >
                    <option value="Mushroom Mycelium Packaging">Mushroom Mycelium Packaging (+$3.00, 100% Compostable)</option>
                    <option value="100% Recycled Kraft Paper">100% Recycled Kraft Paper (Free)</option>
                    <option value="Seed-Embedded Plantable Cardboard">Seed-Embedded Plantable Cardboard (Free)</option>
                  </select>
                </div>

                {/* Impact Preview */}
                <div className="bg-white p-3 rounded-xl border border-emerald-200 text-xs flex items-center justify-between text-emerald-950 font-medium">
                  <span className="flex items-center gap-1">
                    <Leaf className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Plastic Stopped: <strong>{totalPlasticSaved.toFixed(1)} lbs</strong></span>
                  </span>
                </div>
              </>
            ) : (
              <div className="text-center py-20 space-y-3">
                <div className="w-12 h-12 rounded-full bg-stone-200 mx-auto flex items-center justify-center text-stone-400">
                  <ShoppingBag className="w-6 h-6" />
                </div>
                <h4 className="font-serif text-base font-bold text-stone-800">Your Eco Cart is Empty</h4>
                <p className="text-xs text-stone-500 max-w-xs mx-auto">
                  Explore certified sustainable products and begin eliminating single-use plastics worldwide.
                </p>
                <button
                  onClick={() => setIsCartOpen(false)}
                  className="bg-emerald-800 text-white text-xs font-bold px-4 py-2 rounded-xl hover:bg-emerald-700 transition"
                >
                  Browse Catalog
                </button>
              </div>
            )}
          </div>

          {/* Cart Footer */}
          {cart.length > 0 && (
            <div className="p-5 bg-white border-t border-stone-200 space-y-3">
              <div className="space-y-1.5 text-xs text-stone-600">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-semibold text-stone-900">{formatPrice(cartSubtotalUsd)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Carbon-Neutral Shipping ({selectedDestination.code})</span>
                  <span className="font-semibold text-stone-900">
                    {shippingFee === 0 ? <span className="text-emerald-700 font-bold">FREE</span> : formatPrice(shippingFee)}
                  </span>
                </div>
                {packagingFee > 0 && (
                  <div className="flex justify-between">
                    <span>Mushroom Mycelium Packaging</span>
                    <span className="font-semibold text-stone-900">{formatPrice(packagingFee)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold text-forest-950 pt-2 border-t border-stone-100">
                  <span>Estimated Total</span>
                  <span className="text-emerald-800 text-base">{formatPrice(totalUsd)}</span>
                </div>
              </div>

              <button
                onClick={handleProceedToCheckout}
                className="w-full bg-forest-900 hover:bg-forest-800 text-white font-bold text-xs sm:text-sm py-3 px-4 rounded-xl shadow-lg transition flex items-center justify-center gap-2"
              >
                <span>Proceed to Worldwide Checkout</span>
                <ArrowRight className="w-4 h-4 text-emerald-300" />
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
