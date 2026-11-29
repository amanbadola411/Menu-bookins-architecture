import React, { useState } from 'react';
import { CheckCircle2, Copy, Check, Clock, Sparkles, X, ChevronRight, FileText } from 'lucide-react';

export default function BookingConfirmationModal({ booking, onClose, onTrackBooking }) {
  const [copied, setCopied] = useState(false);

  if (!booking) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(booking.booking_reference);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-zinc-900 rounded-3xl max-w-xl w-full shadow-2xl border border-amber-500/30 overflow-hidden animate-in fade-in zoom-in-95 duration-200">

        {/* Top Header Banner */}
        <div className="bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 text-zinc-950 p-6 sm:p-8 text-center relative shadow-lg shadow-amber-500/10">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-zinc-950/70 hover:text-zinc-950 hover:bg-black/10 p-1.5 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="w-16 h-16 bg-black/10 backdrop-blur rounded-2xl flex items-center justify-center mx-auto mb-4 border border-black/15 shadow-inner">
            <CheckCircle2 className="w-10 h-10 text-zinc-950" />
          </div>

          <h2 className="font-serif text-2xl sm:text-3xl font-extrabold tracking-tight">
            Order Received!
          </h2>
          <p className="text-zinc-900 font-semibold text-xs sm:text-sm mt-1">
            Our kitchen staff has been notified and is preparing your meal.
          </p>

          {/* Reference Pill */}
          <div className="mt-5 inline-flex items-center gap-2 bg-black/15 backdrop-blur border border-black/20 px-4 py-2 rounded-2xl">
            <span className="text-[11px] uppercase tracking-wider text-zinc-950 font-bold">Order Reference:</span>
            <span className="font-mono text-base font-black text-zinc-950 tracking-widest">{booking.booking_reference}</span>
            <button
              onClick={handleCopy}
              className="p-1 text-zinc-950 hover:text-white transition-colors"
              title="Copy Reference Code"
            >
              {copied ? <Check className="w-4 h-4 text-zinc-950" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Modal Body Details */}
        <div className="p-6 sm:p-8 space-y-6 bg-zinc-900 text-zinc-100">

          {/* Order Progress Stepper */}
          <div className="p-4 bg-zinc-950 rounded-2xl border border-amber-500/20">
            <div className="flex items-center justify-between text-xs font-bold text-zinc-400 mb-2">
              <span className="text-amber-400">1. Placed</span>
              <span className="text-zinc-500">2. Kitchen Prep</span>
              <span className="text-zinc-500">3. {booking.order_type === 'dine_in' ? 'Table Ready' : 'Ready for Pickup'}</span>
              <span className="text-zinc-500">4. Completed</span>
            </div>
            <div className="w-full bg-zinc-800 h-2 rounded-full overflow-hidden">
              <div className="bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 h-full w-1/4 rounded-full transition-all duration-500 shadow-sm shadow-amber-500/40"></div>
            </div>
          </div>

          {/* Order Details Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-zinc-950/80 p-4 rounded-2xl border border-zinc-800 text-xs sm:text-sm">
            <div>
              <span className="text-zinc-400 block text-[11px]">Customer</span>
              <strong className="text-zinc-100">{booking.customer_name}</strong>
              <span className="text-zinc-400 block text-xs mt-0.5">{booking.customer_phone}</span>
            </div>

            <div>
              <span className="text-zinc-400 block text-[11px]">Fulfillment Type</span>
              <strong className="text-amber-400 uppercase">
                {booking.order_type === 'dine_in'
                  ? (booking.table_number ? `Dine-In • Table #${booking.table_number}` : 'Dine-In')
                  : 'Takeaway / Pickup'}
              </strong>
              <span className="text-zinc-400 block text-xs mt-0.5">Payment: {(booking.payment_method || 'Cash at Counter').replace(/_/g, ' ')}</span>
            </div>
          </div>

          {/* Locked Snapshot Dishes List */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                Ordered Dishes (Price Snapshot)
              </h4>
              <span className="text-[11px] text-amber-400 font-semibold flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Price Protected
              </span>
            </div>

            <div className="border border-zinc-800 rounded-2xl overflow-hidden text-xs sm:text-sm">
              <div className="bg-zinc-950 px-4 py-2 font-semibold text-zinc-400 flex justify-between text-xs uppercase tracking-wide border-b border-zinc-800">
                <span>Dish Selection</span>
                <span>Subtotal</span>
              </div>
              <div className="divide-y divide-zinc-800/80 max-h-48 overflow-y-auto bg-zinc-900/60">
                {booking.items?.map((item, idx) => (
                  <div key={idx} className="px-4 py-2.5 flex items-center justify-between hover:bg-zinc-800/40">
                    <div>
                      <span className="font-bold text-zinc-200">{item.dish_name}</span>
                      <span className="text-amber-400/80 ml-2 font-mono">× {item.quantity}</span>
                    </div>
                    <span className="font-mono font-bold text-amber-400">
                      ₹{Number(item.subtotal || (item.unit_price * item.quantity)).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="bg-zinc-950 px-4 py-3 border-t border-zinc-800 flex justify-between items-center font-bold text-zinc-100">
                <span>Total Bill</span>
                <span className="text-base text-amber-400 font-mono font-black">
                  ₹{Number(booking.total_amount).toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* Download Digital PDF Receipt */}
          <a
            href={`/api/orders/public/${encodeURIComponent(booking.booking_reference)}/receipt`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2.5 px-4 rounded-2xl font-bold text-xs bg-zinc-950 hover:bg-zinc-800 border border-amber-500/30 text-amber-300 text-center transition-colors flex items-center justify-center gap-2 shadow-sm"
          >
            <FileText className="w-4 h-4 text-amber-400" aria-hidden="true" />
            <span>Download Official Tax Receipt (PDF)</span>
          </a>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              onClick={() => {
                onClose();
                if (onTrackBooking) onTrackBooking(booking.booking_reference);
              }}
              className="flex-1 py-3 px-4 rounded-2xl font-bold text-sm bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-zinc-950 text-center transition-all flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 active:scale-95"
            >
              <span>Track Live Order Status</span>
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="py-3 px-6 rounded-2xl font-semibold text-sm bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 text-center transition-colors"
            >
              Order More
            </button>
          </div>

        </div>

      </div>
    </div>
  );
}
