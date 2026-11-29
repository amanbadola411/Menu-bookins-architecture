import React, { useState, useEffect } from 'react';
import { ShoppingBag, Clock, Check, RefreshCw, AlertCircle, ArrowLeft, ChevronRight, User, FileText } from 'lucide-react';
import { api } from '../api';

export default function CustomerOrders({ customerUser, onOpenAuthModal, onBackToMenu }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (customerUser) {
      loadOrders();
    } else {
      setLoading(false);
    }
  }, [customerUser]);

  // Real-time updates subscription
  useEffect(() => {
    const unsubscribe = api.subscribeToEvents((event) => {
      if (event.type === 'ORDER_UPDATED' && event.order) {
        setOrders(prev => prev.map(o => o.id === event.order.id ? event.order : o));
      } else if (event.type === 'NEW_ORDER' && event.order) {
        if (customerUser && (event.order.customer_email === customerUser.email || event.order.user_id === customerUser.id)) {
          setOrders(prev => [event.order, ...prev]);
        }
      }
    });

    return () => unsubscribe();
  }, [customerUser]);

  const loadOrders = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getCustomerOrders();
      if (res.success) {
        setOrders(res.orders);
      }
    } catch (err) {
      setError(err.message || 'Failed to retrieve your order history.');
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
      default:
        return 1;
    }
  };

  if (!customerUser) {
    return (
      <div className="min-h-screen bg-zinc-950 py-16 px-4">
        <div className="max-w-md mx-auto text-center bg-zinc-900/90 p-8 rounded-3xl shadow-2xl border border-amber-500/30">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-amber-500/10">
            <User className="w-8 h-8" />
          </div>
          <h2 className="font-serif text-2xl font-bold text-white mb-2">Track Your Orders</h2>
          <p className="text-zinc-400 text-xs sm:text-sm mb-6 leading-relaxed">
            Sign in to your customer account to view all your past and live orders in real time without needing an order ID.
          </p>
          <div className="flex flex-col gap-3">
            <button
              onClick={onOpenAuthModal}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-zinc-950 font-bold text-sm shadow-lg shadow-amber-500/20 transition-all active:scale-95"
            >
              Sign In or Register
            </button>
            <button
              onClick={onBackToMenu}
              className="w-full py-2.5 rounded-2xl bg-zinc-800/80 hover:bg-zinc-800 border border-zinc-700/80 text-zinc-300 font-semibold text-xs transition-colors"
            >
              Back to Menu
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <button
              onClick={onBackToMenu}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-400/80 hover:text-amber-300 mb-2 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Menu
            </button>
            <h1 className="font-serif text-3xl font-extrabold text-white tracking-tight">
              My Orders & Live Tracking
            </h1>
            <p className="text-zinc-400 text-xs mt-1">
              Live updates stream automatically as the kitchen prepares and dispatches your food.
            </p>
          </div>

          <button
            onClick={loadOrders}
            disabled={loading}
            className="self-start sm:self-auto px-4 py-2 rounded-2xl bg-zinc-900 border border-amber-500/30 text-amber-300 text-xs font-bold flex items-center gap-2 hover:bg-zinc-800 transition-colors shadow-lg shadow-black/40 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        {/* Error message */}
        {error && (
          <div className="p-4 bg-rose-950/40 border border-rose-500/40 rounded-2xl text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="py-16 text-center text-zinc-400 text-sm">
            <div className="inline-block w-8 h-8 border-3 border-amber-400 border-t-transparent rounded-full animate-spin mb-3"></div>
            <p>Loading your orders...</p>
          </div>
        )}

        {/* Empty orders */}
        {!loading && orders.length === 0 && (
          <div className="bg-zinc-900/80 rounded-3xl p-12 text-center border border-zinc-800 text-zinc-400">
            <ShoppingBag className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
            <h3 className="font-serif text-lg font-bold text-white">You haven't placed any orders yet</h3>
            <p className="text-xs text-zinc-500 mt-1 mb-5">Explore our authentic Indian menu to order fresh dishes.</p>
            <button
              onClick={onBackToMenu}
              className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-zinc-950 font-bold text-xs shadow-lg shadow-amber-500/20"
            >
              Browse Menu & Order
            </button>
          </div>
        )}

        {/* Orders list with live announcements */}
        {!loading && (
          <div className="space-y-6" aria-live="polite" aria-atomic="false">
            {orders.map(order => {
              const step = getStepActive(order.status);

              return (
                <div
                  key={order.id}
                  className="bg-zinc-900/90 rounded-3xl p-6 border border-zinc-800 hover:border-amber-500/40 shadow-xl shadow-black/30 transition-all space-y-4"
                >
              {/* Top Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-800">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-black text-amber-400 text-base">
                      {order.booking_reference}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                      order.status === 'new' ? 'bg-amber-500/10 text-amber-400 border-amber-500/30' :
                      order.status === 'preparing' ? 'bg-orange-500/10 text-orange-400 border-orange-500/30' :
                      order.status === 'ready' ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30' :
                      order.status === 'completed' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' :
                      'bg-rose-500/10 text-rose-400 border-rose-500/30'
                    }`}>
                      {order.status === 'new' ? 'Order Received' :
                       order.status === 'preparing' ? 'In Kitchen Cooking' :
                       order.status === 'ready' ? (order.order_type === 'dine_in' ? 'Table Ready' : 'Ready for Pickup') :
                       order.status === 'completed' ? 'Completed' : order.status}
                    </span>
                  </div>
                  <span className="text-[11px] text-zinc-400 block mt-1">
                    Placed on {new Date(order.created_at).toLocaleDateString()} at {new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • Type: <strong className="uppercase text-amber-400/90">{(order.order_type === 'takeaway' || order.order_type === 'pickup') ? 'Takeaway / Pickup' : (order.table_number ? `Dine-In (Table #${order.table_number})` : 'Dine-In')}</strong>
                  </span>
                </div>

                <div className="text-left sm:text-right">
                  <span className="text-xs text-zinc-400 block">Total Bill</span>
                  <span className="font-mono font-black text-xl text-amber-400">
                    ₹{Number(order.total_amount).toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Real-Time Stepper */}
              {order.status !== 'cancelled' && (
                <div className="bg-zinc-950/80 p-4 rounded-2xl border border-amber-500/20">
                  <div className="grid grid-cols-4 gap-2 text-center text-[10px] sm:text-xs font-bold mb-3">
                    <div className={step >= 1 ? 'text-amber-300 font-extrabold' : 'text-zinc-600'}>
                      <div className={`w-7 h-7 mx-auto rounded-full flex items-center justify-center mb-1 text-xs transition-all ${
                        step >= 1 ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-zinc-950 font-black shadow-md shadow-amber-500/20' : 'bg-zinc-800 text-zinc-500'
                      }`}>
                        {step > 1 ? <Check className="w-3.5 h-3.5" /> : '1'}
                      </div>
                      Received
                    </div>

                    <div className={step >= 2 ? 'text-amber-300 font-extrabold' : 'text-zinc-600'}>
                      <div className={`w-7 h-7 mx-auto rounded-full flex items-center justify-center mb-1 text-xs transition-all ${
                        step >= 2 ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-zinc-950 font-black shadow-md shadow-amber-500/20 animate-pulse' : 'bg-zinc-800 text-zinc-500'
                      }`}>
                        {step > 2 ? <Check className="w-3.5 h-3.5" /> : '2'}
                      </div>
                      In Kitchen
                    </div>

                    <div className={step >= 3 ? 'text-amber-300 font-extrabold' : 'text-zinc-600'}>
                      <div className={`w-7 h-7 mx-auto rounded-full flex items-center justify-center mb-1 text-xs transition-all ${
                        step >= 3 ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-zinc-950 font-black shadow-md shadow-amber-500/20 animate-pulse' : 'bg-zinc-800 text-zinc-500'
                      }`}>
                        {step > 3 ? <Check className="w-3.5 h-3.5" /> : '3'}
                      </div>
                      {order.order_type === 'dine_in' ? 'Table Ready' : 'Ready'}
                    </div>

                    <div className={step >= 4 ? 'text-emerald-400 font-extrabold' : 'text-zinc-600'}>
                      <div className={`w-7 h-7 mx-auto rounded-full flex items-center justify-center mb-1 text-xs transition-all ${
                        step >= 4 ? 'bg-emerald-500 text-zinc-950 font-black shadow-md shadow-emerald-500/20' : 'bg-zinc-800 text-zinc-500'
                      }`}>
                        {step >= 4 ? <Check className="w-3.5 h-3.5" /> : '4'}
                      </div>
                      Completed
                    </div>
                  </div>

                  <div className="w-full bg-zinc-800 h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 h-full rounded-full transition-all duration-500 shadow-sm shadow-amber-500/40"
                      style={{ width: `${(step / 4) * 100}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Items summary */}
              <div className="border border-zinc-800 rounded-2xl overflow-hidden divide-y divide-zinc-800 text-xs">
                {order.items?.map((item, idx) => (
                  <div key={idx} className="p-3 flex items-center justify-between bg-zinc-950/60">
                    <div>
                      <span className="font-bold text-zinc-200">{item.dish_name}</span>
                      <span className="text-amber-400/80 ml-2 font-mono">× {item.quantity}</span>
                    </div>
                    <span className="font-mono font-bold text-amber-400">
                      ₹{Number(item.subtotal || item.unit_price * item.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              {/* PDF Tax Invoice / Receipt Download */}
              <div className="pt-1 flex items-center justify-end">
                <a
                  href={`/api/orders/public/${encodeURIComponent(order.booking_reference)}/receipt`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-amber-500/30 hover:border-amber-400 text-amber-300 font-bold text-xs inline-flex items-center gap-2 transition-colors shadow-sm"
                  title="Download Official Tax Invoice & Receipt PDF"
                >
                  <FileText className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                  <span>Download Tax Invoice (PDF)</span>
                </a>
              </div>
            </div>
          );
        })}
          </div>
        )}

      </div>
    </div>
  );
}
