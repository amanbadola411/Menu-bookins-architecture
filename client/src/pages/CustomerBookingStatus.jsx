import React, { useState, useEffect } from 'react';
import { Search, Clock, User, Mail, Phone, CheckCircle2, Clock3, XCircle, Sparkles, ArrowLeft, RefreshCw, ChefHat, Check, FileText } from 'lucide-react';
import { api } from '../api';

export default function CustomerBookingStatus({ initialReference = '', onBackToMenu }) {
  const [reference, setReference] = useState(initialReference);
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (initialReference) {
      setReference(initialReference);
      handleLookup(initialReference);
    }
  }, [initialReference]);

  const handleLookup = async (refToSearch) => {
    const target = (refToSearch || reference).trim();
    if (!target) return;

    setLoading(true);
    setError(null);

    try {
      const data = await api.getPublicOrder(target);
      if (data.success && data.booking) {
        setBooking(data.booking);
      }
    } catch (err) {
      console.error('Lookup failed:', err);
      setError(err.message || 'No order found for this reference code. Please check your reference and try again.');
    } finally {
      setLoading(false);
    }
  };

  const getStepActive = (status) => {
    switch (status) {
      case 'new':
      case 'confirmed':
        return 1;
      case 'preparing':
        return 2;
      case 'ready':
        return 3;
      case 'completed':
        return 4;
      case 'cancelled':
        return -1;
      default:
        return 1;
    }
  };

  const currentStep = booking ? getStepActive(booking.status) : 0;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        
        {/* Navigation Back */}
        <button
          onClick={onBackToMenu}
          className="inline-flex items-center gap-2 text-xs font-bold text-amber-400/80 hover:text-amber-300 mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Full Menu
        </button>

        {/* Card Container */}
        <div className="bg-zinc-900/90 rounded-3xl shadow-2xl border border-amber-500/30 overflow-hidden">
          
          {/* Header */}
          <div className="bg-black text-white p-6 sm:p-8 text-center border-b border-amber-500/20">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto mb-3 shadow-lg shadow-amber-500/10">
              <Clock className="w-7 h-7" />
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight">
              Track Your Food Order
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 mt-1">
              Enter your order reference to view live kitchen and order status.
            </p>

            {/* Search Input Box */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleLookup();
              }}
              className="mt-6 max-w-md mx-auto flex gap-2"
            >
              <label htmlFor="order_reference_search" className="sr-only">Order Reference Code</label>
              <div className="relative flex-1">
                <input
                  id="order_reference_search"
                  type="text"
                  placeholder="e.g. PCK-20261116-A1B2 or DIN-..."
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  className="w-full uppercase font-mono px-4 py-2.5 rounded-2xl bg-zinc-950 text-white placeholder-zinc-500 border border-zinc-700 text-sm focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400"
                />
              </div>
              <button
                type="submit"
                disabled={loading || !reference.trim()}
                className="px-5 py-2.5 bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-zinc-950 font-bold text-sm rounded-2xl transition-all shadow-lg shadow-amber-500/20 active:scale-95 disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                {loading ? 'Tracking...' : 'Track'}
              </button>
            </form>
          </div>

          {/* Results Area (Announced via ARIA live region) */}
          <div className="p-6 sm:p-8" aria-live="polite">
            
            {/* Error Message */}
            {error && (
              <div className="p-4 bg-rose-950/40 border border-rose-500/40 rounded-2xl text-rose-300 text-xs sm:text-sm text-center">
                <p className="font-semibold">{error}</p>
                <p className="text-rose-400 text-xs mt-1">Please double-check your receipt reference code.</p>
              </div>
            )}

            {/* Loaded Booking */}
            {booking && (
              <div className="space-y-6 animate-in fade-in duration-200">
                
                {/* Status Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-zinc-950/80 rounded-2xl border border-zinc-800">
                  <div>
                    <span className="text-xs text-zinc-400 font-medium">Order Reference:</span>
                    <h3 className="font-mono text-lg font-black text-amber-400 tracking-wider">
                      {booking.booking_reference}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-500/10 text-amber-300 border border-amber-500/30">
                      {booking.order_type === 'dine_in'
                        ? (booking.table_number ? `Dine-In • Table #${booking.table_number}` : 'Dine-In')
                        : 'Takeaway'}
                    </span>
                    <button
                      onClick={() => handleLookup(booking.booking_reference)}
                      className="p-2 text-zinc-400 hover:text-amber-400 hover:bg-zinc-800 rounded-xl transition-colors"
                      title="Refresh status"
                    >
                      <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    </button>
                  </div>
                </div>

                {/* Progress Stepper */}
                {currentStep !== -1 ? (
                  <div className="p-5 bg-zinc-950 rounded-2xl border border-amber-500/20">
                    <div className="grid grid-cols-4 gap-2 text-center text-[11px] font-bold mb-3">
                      <div className={currentStep >= 1 ? 'text-amber-300' : 'text-zinc-600'}>
                        <div className={`w-8 h-8 mx-auto rounded-full flex items-center justify-center mb-1 text-xs ${
                          currentStep >= 1 ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-zinc-950 font-black shadow-md shadow-amber-500/20' : 'bg-zinc-800 text-zinc-500'
                        }`}>
                          {currentStep > 1 ? <Check className="w-4 h-4" /> : '1'}
                        </div>
                        Received
                      </div>

                      <div className={currentStep >= 2 ? 'text-amber-300' : 'text-zinc-600'}>
                        <div className={`w-8 h-8 mx-auto rounded-full flex items-center justify-center mb-1 text-xs ${
                          currentStep >= 2 ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-zinc-950 font-black shadow-md shadow-amber-500/20 animate-pulse' : 'bg-zinc-800 text-zinc-500'
                        }`}>
                          {currentStep > 2 ? <Check className="w-4 h-4" /> : '2'}
                        </div>
                        In Kitchen
                      </div>

                      <div className={currentStep >= 3 ? 'text-amber-300' : 'text-zinc-600'}>
                        <div className={`w-8 h-8 mx-auto rounded-full flex items-center justify-center mb-1 text-xs ${
                          currentStep >= 3 ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-zinc-950 font-black shadow-md shadow-amber-500/20 animate-pulse' : 'bg-zinc-800 text-zinc-500'
                        }`}>
                          {currentStep > 3 ? <Check className="w-4 h-4" /> : '3'}
                        </div>
                        {booking?.order_type === 'dine_in' ? 'Table Ready' : 'Ready'}
                      </div>

                      <div className={currentStep >= 4 ? 'text-emerald-400 font-bold' : 'text-zinc-600'}>
                        <div className={`w-8 h-8 mx-auto rounded-full flex items-center justify-center mb-1 text-xs ${
                          currentStep >= 4 ? 'bg-emerald-500 text-zinc-950 font-black shadow-md shadow-emerald-500/20' : 'bg-zinc-800 text-zinc-500'
                        }`}>
                          {currentStep >= 4 ? <Check className="w-4 h-4" /> : '4'}
                        </div>
                        Completed
                      </div>
                    </div>

                    <div className="w-full bg-zinc-800 h-2 rounded-full overflow-hidden">
                      <div 
                        className="bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 h-full rounded-full transition-all duration-500 shadow-sm shadow-amber-500/40"
                        style={{ width: `${(currentStep / 4) * 100}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="p-4 bg-rose-950/40 border border-rose-500/40 rounded-2xl text-rose-300 text-xs font-semibold flex items-center gap-2">
                    <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>This order was cancelled. Please contact the restaurant for assistance.</span>
                  </div>
                )}

                {/* Details Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                  <div className="p-3.5 bg-zinc-950/60 rounded-2xl border border-zinc-800 flex items-center gap-2.5">
                    <User className="w-4 h-4 text-amber-400" />
                    <div>
                      <span className="text-zinc-400 block text-[11px]">Customer</span>
                      <strong className="text-zinc-200">{booking.customer_name}</strong>
                    </div>
                  </div>

                  <div className="p-3.5 bg-zinc-950/60 rounded-2xl border border-zinc-800 flex items-center gap-2.5">
                    <Phone className="w-4 h-4 text-amber-400" />
                    <div>
                      <span className="text-zinc-400 block text-[11px]">Phone</span>
                      <strong className="text-zinc-200">{booking.customer_phone || 'N/A'}</strong>
                    </div>
                  </div>
                </div>

                {/* Special Requests if any */}
                {booking.special_notes && (
                  <div className="p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-xs text-amber-200">
                    <strong className="block text-[11px] uppercase tracking-wider text-amber-400 font-bold mb-1">
                      Customer Cooking / Pickup Instructions:
                    </strong>
                    {booking.special_notes}
                  </div>
                )}

                {/* Snapshotted Items Table */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                      Ordered Dishes (Locked Snapshot)
                    </h4>
                    <span className="text-[11px] text-amber-400 flex items-center gap-1 font-medium">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Guaranteed Pricing
                    </span>
                  </div>

                  <div className="border border-zinc-800 rounded-2xl overflow-hidden text-xs sm:text-sm">
                    <div className="bg-zinc-950 px-4 py-2.5 font-semibold text-zinc-400 flex justify-between text-xs uppercase tracking-wide border-b border-zinc-800">
                      <span>Dish Name</span>
                      <span>Subtotal</span>
                    </div>
                    <div className="divide-y divide-zinc-800/80 bg-zinc-900/60">
                      {booking.items?.map((item, idx) => (
                        <div key={idx} className="px-4 py-3 flex items-center justify-between hover:bg-zinc-800/40">
                          <div>
                            <span className="font-bold text-zinc-200 block">{item.dish_name}</span>
                            <span className="text-zinc-400 text-xs">
                              Qty: {item.quantity} × ₹{Number(item.unit_price).toFixed(2)}
                            </span>
                          </div>
                          <span className="font-mono font-bold text-amber-400">
                            ₹{Number(item.subtotal).toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="bg-zinc-950 px-4 py-3 border-t border-zinc-800 flex justify-between items-center font-bold text-zinc-100">
                      <span>Total Amount Paid / Due</span>
                      <span className="text-base text-amber-400 font-mono font-black">
                        ₹{Number(booking.total_amount).toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {/* Download PDF Invoice Action */}
                  <div className="pt-3">
                    <a
                      href={`/api/orders/public/${encodeURIComponent(booking.booking_reference)}/receipt`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2.5 px-4 rounded-2xl bg-zinc-950 hover:bg-zinc-800 border border-amber-500/30 text-amber-300 font-bold text-xs flex items-center justify-center gap-2 transition-colors shadow-sm"
                    >
                      <FileText className="w-4 h-4 text-amber-400" aria-hidden="true" />
                      <span>Download Tax Invoice & Receipt (PDF)</span>
                    </a>
                  </div>
                </div>

              </div>
            )}

            {!booking && !error && !loading && (
              <div className="text-center py-8 text-zinc-500 text-xs">
                Enter your order reference code above to see preparation and pickup progress.
              </div>
            )}

          </div>

        </div>

      </div>
    </div>
  );
}
