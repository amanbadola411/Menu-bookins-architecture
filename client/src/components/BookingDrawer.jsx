import React, { useState, useEffect } from 'react';
import { X, Trash2, Plus, Minus, ShoppingBag, Clock, User, Phone, Mail, FileText, CheckCircle2, AlertCircle, Sparkles, CreditCard, Utensils } from 'lucide-react';
import { api } from '../api';

export default function BookingDrawer({
  isOpen,
  onClose,
  cartItems,
  onUpdateQuantity,
  onClearCart,
  orderType = 'pickup',
  activeTable = null,
  customerUser = null,
  onBookingSuccess,
  onOpenPolicy
}) {
  const [formData, setFormData] = useState({
    customer_name: '',
    customer_email: '',
    customer_phone: '',
    payment_method: 'cash_at_counter',
    requested_date: 'Today',
    requested_time: 'ASAP (~15-20 mins)',
    special_notes: ''
  });

  const [consentAgreed, setConsentAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Auto-fill logged-in customer info
  useEffect(() => {
    if (customerUser) {
      setFormData(prev => ({
        ...prev,
        customer_name: customerUser.name || prev.customer_name,
        customer_email: customerUser.email || prev.customer_email,
        customer_phone: customerUser.phone || prev.customer_phone
      }));
    }
  }, [customerUser, isOpen]);

  // Handle escape key to close drawer
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const totalAmount = cartItems.reduce(
    (sum, item) => sum + Number(item.price) * item.quantity,
    0
  );

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (error) setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (cartItems.length === 0) {
      setError('Please add at least one dish to your order.');
      return;
    }

    if (!formData.customer_name.trim() || formData.customer_name.trim().length < 2) {
      setError('Please enter your full name (minimum 2 characters).');
      return;
    }

    if (!formData.customer_email.trim() || !formData.customer_email.includes('@')) {
      setError('Please provide a valid email address for your order confirmation.');
      return;
    }

    if (!formData.customer_phone.trim() || formData.customer_phone.trim().length < 5) {
      setError('Please provide a valid phone number for order updates.');
      return;
    }

    if (!consentAgreed) {
      setError('Please accept the Terms & Conditions and Privacy Policy to proceed with your order.');
      return;
    }

    setLoading(true);

    try {
      const effectiveOrderType = activeTable ? 'dine_in' : orderType;
      const payload = {
        order_type: effectiveOrderType,
        table_number: activeTable ? String(activeTable) : null,
        customer_name: formData.customer_name.trim(),
        customer_email: formData.customer_email.trim(),
        customer_phone: formData.customer_phone.trim(),
        payment_method: formData.payment_method,
        requested_date: formData.requested_date || 'Today',
        requested_time: formData.requested_time || 'ASAP',
        special_notes: formData.special_notes.trim() || null,
        items: cartItems.map(item => ({
          dish_id: item.id,
          quantity: item.quantity
        }))
      };

      const res = await api.placeOrder(payload);
      if (res.success && (res.booking || res.order)) {
        onClearCart();
        onBookingSuccess(res.booking || res.order);
        onClose();
      } else {
        throw new Error(res.error || 'Failed to submit order');
      }
    } catch (err) {
      console.error('Order error:', err);
      setError(err.message || 'Unable to place order. Please review your details and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 overflow-hidden bg-black/80 backdrop-blur-xs flex justify-end animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-title"
    >
      <div 
        className="relative w-full max-w-md bg-zinc-950 border-l border-amber-500/30 text-zinc-100 shadow-2xl flex flex-col h-full animate-in slide-in-from-right duration-300"
      >
        {/* Drawer Header */}
        <div className="p-5 border-b border-zinc-800/80 bg-zinc-900/95 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-amber-300 flex items-center justify-center font-bold" aria-hidden="true">
              <ShoppingBag className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h2 id="drawer-title" className="font-serif font-bold text-lg text-white">Your Order</h2>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  {orderType === 'dine_in' ? '🍽️ Dine-In Table' : '🥡 Takeaway / Pickup'}
                </span>
                <span className="text-xs text-zinc-400">
                  {cartItems.reduce((s, i) => s + i.quantity, 0)} items
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close order drawer"
            className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          
          {/* Error Banner */}
          {error && (
            <div className="p-3.5 rounded-2xl bg-rose-950/60 border border-rose-800/80 text-rose-200 text-xs flex items-start gap-2.5" role="alert">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {/* Cart Items List */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Selected Dishes
              </h3>
              {cartItems.length > 0 && (
                <button
                  type="button"
                  onClick={onClearCart}
                  className="text-xs text-zinc-400 hover:text-rose-400 transition-colors"
                >
                  Clear All
                </button>
              )}
            </div>

            {cartItems.length === 0 ? (
              <div className="py-12 text-center bg-zinc-900/60 rounded-3xl border border-zinc-800/80 p-6">
                <Utensils className="w-10 h-10 text-zinc-600 mx-auto mb-2" aria-hidden="true" />
                <p className="text-sm font-semibold text-zinc-300">Your order is empty</p>
                <p className="text-xs text-zinc-400 mt-1">Select dishes from the menu to get started.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {cartItems.map(item => (
                  <div
                    key={item.id}
                    className="p-3 rounded-2xl bg-zinc-900/90 border border-zinc-800 flex items-center gap-3"
                  >
                    <img
                      src={item.image_url || 'https://images.unsplash.com/photo-1546549032-9571cd6b27df?auto=format&fit=crop&w=100&q=80'}
                      alt={item.name}
                      width="48"
                      height="48"
                      loading="lazy"
                      className="w-12 h-12 rounded-xl object-cover bg-zinc-950 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs sm:text-sm font-bold text-white truncate">
                        {item.name}
                      </h4>
                      <p className="text-xs text-amber-400 font-semibold font-mono">
                        ₹{Number(item.price).toFixed(2)} each
                      </p>
                    </div>

                    {/* Quantity Controls */}
                    <div className="flex items-center gap-1.5 bg-black border border-amber-500/30 rounded-xl p-1">
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
                        aria-label={`Decrease quantity of ${item.name}`}
                        className="w-7 h-7 flex items-center justify-center rounded-lg text-zinc-300 hover:bg-zinc-800 focus-visible:ring-2 focus-visible:ring-amber-400 touch-manipulation"
                      >
                        <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <span className="w-6 text-center text-xs font-bold text-amber-300 font-mono" aria-label={`Quantity: ${item.quantity}`}>
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                        aria-label={`Increase quantity of ${item.name}`}
                        className="w-7 h-7 flex items-center justify-center rounded-lg text-amber-400 hover:bg-amber-950/40 focus-visible:ring-2 focus-visible:ring-amber-400 touch-manipulation"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onUpdateQuantity(item.id, 0)}
                      aria-label={`Remove ${item.name} from order`}
                      className="p-1.5 text-zinc-400 hover:text-rose-400 rounded-lg focus-visible:ring-2 focus-visible:ring-rose-400 transition-colors"
                      title="Remove dish"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}

                <div className="p-3.5 rounded-2xl bg-zinc-900/90 border border-amber-500/30 space-y-1 text-xs">
                  <div className="flex justify-between text-zinc-300">
                    <span>Dishes Subtotal:</span>
                    <span className="font-mono font-semibold text-white">₹{totalAmount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm font-black text-amber-400 pt-1.5 border-t border-zinc-800">
                    <span>Total Due:</span>
                    <span className="text-base font-mono text-amber-300">₹{totalAmount.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Customer Contact Details */}
          <form id="order-form" onSubmit={handleSubmit} className="space-y-4 pt-2 border-t border-zinc-800">
            {activeTable && (
              <div className="p-3 bg-gradient-to-r from-amber-950/60 to-zinc-900 border border-amber-500/40 rounded-2xl flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 text-zinc-950 font-black flex items-center justify-center text-xs shadow-md shadow-amber-500/20">
                    T{activeTable}
                  </div>
                  <div>
                    <span className="font-extrabold text-amber-300">Dine-In Table #{activeTable}</span>
                    <span className="text-[10px] text-zinc-400 block">Food will be served directly to your table</span>
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-extrabold text-[10px] uppercase border border-amber-500/30">
                  QR Verified
                </span>
              </div>
            )}

            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Customer Details
            </h3>

            <div>
              <label htmlFor="customer_name_input" className="block text-xs font-semibold text-zinc-300 mb-1 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" /> Full Name *
              </label>
              <input
                id="customer_name_input"
                type="text"
                name="customer_name"
                required
                placeholder="e.g. Aman Sharma"
                value={formData.customer_name}
                onChange={handleInputChange}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-zinc-700 bg-zinc-900 text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-400"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="customer_phone_input" className="block text-xs font-semibold text-zinc-300 mb-1 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" /> Phone Number *
                </label>
                <input
                  id="customer_phone_input"
                  type="tel"
                  name="customer_phone"
                  required
                  placeholder="+91 98765 43210"
                  value={formData.customer_phone}
                  onChange={handleInputChange}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-zinc-700 bg-zinc-900 text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-400"
                />
              </div>

              <div>
                <label htmlFor="customer_email_input" className="block text-xs font-semibold text-zinc-300 mb-1 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" /> Email *
                </label>
                <input
                  id="customer_email_input"
                  type="email"
                  name="customer_email"
                  required
                  placeholder="name@example.com"
                  value={formData.customer_email}
                  onChange={handleInputChange}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-zinc-700 bg-zinc-900 text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-400"
                />
              </div>
            </div>

            {/* Payment Method */}
            <div>
              <label htmlFor="payment_method_select" className="block text-xs font-semibold text-zinc-300 mb-1 flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" /> Payment Option
              </label>
              <select
                id="payment_method_select"
                name="payment_method"
                value={formData.payment_method}
                onChange={handleInputChange}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-zinc-700 bg-zinc-900 text-white focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-400"
              >
                <option value="cash_at_counter">💵 Cash at Counter / Table</option>
                <option value="card_at_counter">💳 Card at Counter / Table</option>
                <option value="contactless_pay">📲 UPI / Contactless Pay</option>
              </select>
            </div>

            <div>
              <label htmlFor="special_notes_input" className="block text-xs font-semibold text-zinc-300 mb-1 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" /> Special Cooking Notes
              </label>
              <textarea
                id="special_notes_input"
                name="special_notes"
                rows="2"
                maxLength={500}
                placeholder="e.g. Less spicy, extra onions, food allergies..."
                value={formData.special_notes}
                onChange={handleInputChange}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-zinc-700 bg-zinc-900 text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-400"
              ></textarea>
            </div>

            {/* Explicit Consent Checkbox (Legal & Compliance 4.5) */}
            <div className="flex items-start gap-2.5 pt-1">
              <input
                type="checkbox"
                id="checkout_consent"
                checked={consentAgreed}
                onChange={(e) => {
                  setConsentAgreed(e.target.checked);
                  if (error) setError(null);
                }}
                className="mt-0.5 h-4 w-4 rounded border-zinc-700 bg-zinc-900 text-amber-500 focus:ring-amber-400"
              />
              <label htmlFor="checkout_consent" className="text-xs text-zinc-300 leading-snug cursor-pointer select-none">
                I agree to the{' '}
                <button
                  type="button"
                  onClick={() => onOpenPolicy && onOpenPolicy('terms')}
                  className="text-amber-400 underline hover:text-amber-300 font-semibold"
                >
                  Terms & Conditions
                </button>{' '}
                and{' '}
                <button
                  type="button"
                  onClick={() => onOpenPolicy && onOpenPolicy('privacy')}
                  className="text-amber-400 underline hover:text-amber-300 font-semibold"
                >
                  Privacy Policy
                </button>
                , and consent to receive order status updates.
              </label>
            </div>

            <div className="p-3 bg-zinc-900/80 rounded-2xl text-zinc-300 text-xs flex items-start gap-2 border border-amber-500/20">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong className="text-amber-300">Live Kitchen Guarantee:</strong> Your dishes will be freshly cooked to order and ready at your requested time.
              </span>
            </div>
          </form>

        </div>

        {/* Footer Submit Button */}
        <div className="p-5 bg-black border-t border-amber-500/20">
          <button
            type="submit"
            form="order-form"
            disabled={loading || cartItems.length === 0 || !consentAgreed}
            className={`w-full py-3.5 rounded-2xl font-black text-sm tracking-wide transition-all shadow-lg flex items-center justify-center gap-2 ${
              loading || cartItems.length === 0 || !consentAgreed
                ? 'bg-zinc-800 text-zinc-400 border border-zinc-700 cursor-not-allowed'
                : 'bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 hover:from-amber-300 hover:to-yellow-400 text-zinc-950 shadow-amber-500/25 active:scale-98'
            }`}
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-zinc-950 border-t-transparent rounded-full animate-spin" aria-hidden="true"></div>
                <span>Transmitting Order to Kitchen...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>Confirm & Place Order (₹{totalAmount.toFixed(2)})</span>
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
}
