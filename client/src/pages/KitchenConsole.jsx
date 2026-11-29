import React, { useState, useEffect } from 'react';
import { 
  ChefHat, 
  Clock, 
  ShoppingBag, 
  Phone, 
  RefreshCw, 
  CheckCircle, 
  Flame, 
  Send, 
  AlertCircle,
  Search,
  LogOut,
  X,
  Volume2,
  Utensils
} from 'lucide-react';
import { api } from '../api';

export default function KitchenConsole({ staffUser, onLogout, onLoginPrompt }) {
  const [orders, setOrders] = useState([]);
  const [orderFilter, setOrderFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState({});
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (text, type = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 3500);
  };

  useEffect(() => {
    if (staffUser) {
      loadOrders();
    }
  }, [staffUser, orderFilter, typeFilter, search]);

  // Real-Time Server-Sent Events (SSE) Stream
  useEffect(() => {
    if (!staffUser) return;

    const unsubscribe = api.subscribeToEvents((event) => {
      if (event.type === 'NEW_ORDER' && event.order) {
        setOrders(prev => [event.order, ...prev.filter(o => o.id !== event.order.id)]);
        showToast(`🔔 New Order Received: ${event.order.booking_reference}`, 'info');
      } else if (event.type === 'ORDER_UPDATED' && event.order) {
        setOrders(prev => prev.map(o => o.id === event.order.id ? event.order : o));
      }
    });

    return () => unsubscribe();
  }, [staffUser]);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const res = await api.getStaffOrders({
        status: orderFilter !== 'all' ? orderFilter : undefined,
        order_type: typeFilter !== 'all' ? typeFilter : undefined,
        search: search || undefined
      });
      if (res.success) {
        setOrders(res.bookings);
      }
    } catch (err) {
      console.error('Failed to load kitchen orders:', err);
      showToast('Error syncing kitchen orders', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (orderId, newStatus) => {
    setActionLoading(prev => ({ ...prev, [orderId]: true }));
    try {
      const res = await api.updateOrderStatus(orderId, newStatus);
      if (res.success) {
        showToast(`Order status updated to "${newStatus}"`);
        // Status updates immediately via SSE, but also fallback update locally
        setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
      }
    } catch (err) {
      showToast(err.message || 'Failed to update order status', 'error');
    } finally {
      setActionLoading(prev => ({ ...prev, [orderId]: false }));
    }
  };

  const handleResendAlert = async (orderId) => {
    setActionLoading(prev => ({ ...prev, [`resend-${orderId}`]: true }));
    try {
      const res = await api.resendNotification(orderId);
      if (res.success) {
        showToast('Notification re-dispatched to admin email');
      }
    } catch (err) {
      showToast(err.message || 'Failed to resend alert', 'error');
    } finally {
      setActionLoading(prev => ({ ...prev, [`resend-${orderId}`]: false }));
    }
  };

  if (!staffUser) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col justify-center items-center p-4">
        <div className="bg-zinc-900 border border-amber-500/30 rounded-3xl p-8 max-w-md w-full text-center shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 text-zinc-950 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-amber-500/20">
            <ChefHat className="w-8 h-8" />
          </div>
          <h2 className="font-serif text-2xl font-bold text-white mb-2">Kitchen Console Login</h2>
          <p className="text-xs text-zinc-400 mb-6">
            Dedicated portal for kitchen staff to manage active food orders and preparation pipelines.
          </p>
          <button
            onClick={onLoginPrompt}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-zinc-950 font-bold text-sm shadow-lg shadow-amber-500/20 transition-all active:scale-95"
          >
            Sign In with Staff Credentials
          </button>
        </div>
      </div>
    );
  }

  // Count active queues
  const newCount = orders.filter(o => o.status === 'new').length;
  const preparingCount = orders.filter(o => o.status === 'preparing').length;
  const readyCount = orders.filter(o => o.status === 'ready').length;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 pb-20">
      
      {/* Toast (Announced via ARIA live region) */}
      {toastMessage && (
        <div 
          role="status"
          aria-live="polite"
          className={`fixed top-6 right-6 z-50 px-4 py-3 rounded-2xl shadow-2xl border text-sm font-bold flex items-center gap-2.5 animate-in slide-in-from-top-4 duration-200 ${
            toastMessage.type === 'error'
              ? 'bg-rose-950 text-rose-200 border-rose-500/40'
              : 'bg-zinc-900 text-amber-300 border-amber-500/40 shadow-amber-500/10'
          }`}
        >
          {toastMessage.type === 'error' ? <AlertCircle className="w-4 h-4 text-rose-400" /> : <Flame className="w-4 h-4 text-amber-400" />}
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* Top Bar */}
      <header className="bg-black border-b border-amber-500/20 sticky top-0 z-30 shadow-xl shadow-black">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 text-zinc-950 flex items-center justify-center font-bold shadow-lg shadow-amber-500/20">
              <ChefHat className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-serif text-xl font-extrabold text-white tracking-tight">Kitchen Console</h1>
                <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  Live SSE Stream
                </span>
              </div>
              <p className="text-xs text-zinc-400">Real-Time Kitchen Orders & Dispatch</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-zinc-400 hidden sm:inline">
              Signed in as: <strong className="text-amber-400">{staffUser.name || staffUser.email}</strong> ({staffUser.role})
            </span>
            <button
              onClick={loadOrders}
              className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-amber-500/40 hover:text-amber-300 text-zinc-300 transition-colors"
              title="Refresh Orders"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onLogout}
              className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 hover:bg-rose-950/60 hover:text-rose-400 text-zinc-400 transition-colors"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 space-y-6">
        
        {/* Metric Quick Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-zinc-900/90 p-4 rounded-2xl border border-zinc-800 hover:border-amber-500/30 shadow-xl shadow-black/20">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400 block">New Orders</span>
            <span className="text-2xl font-black text-amber-300 font-mono mt-0.5 block">{newCount}</span>
          </div>
          <div className="bg-zinc-900/90 p-4 rounded-2xl border border-zinc-800 hover:border-amber-500/30 shadow-xl shadow-black/20">
            <span className="text-[11px] font-bold uppercase tracking-wider text-orange-400 block">In Kitchen (Cooking)</span>
            <span className="text-2xl font-black text-orange-300 font-mono mt-0.5 block">{preparingCount}</span>
          </div>
          <div className="bg-zinc-900/90 p-4 rounded-2xl border border-zinc-800 hover:border-amber-500/30 shadow-xl shadow-black/20">
            <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400 block">Ready for Pickup / Table</span>
            <span className="text-2xl font-black text-cyan-300 font-mono mt-0.5 block">{readyCount}</span>
          </div>
          <div className="bg-zinc-900/90 p-4 rounded-2xl border border-zinc-800 hover:border-amber-500/30 shadow-xl shadow-black/20">
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 block">Total In Stream</span>
            <span className="text-2xl font-black text-white font-mono mt-0.5 block">{orders.length}</span>
          </div>
        </div>

        {/* Filter and Search Bar */}
        <div className="bg-zinc-900/90 p-4 rounded-3xl border border-zinc-800 shadow-xl shadow-black/20 flex flex-col md:flex-row gap-4 justify-between items-center">
          
          {/* Status Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
            {[
              { id: 'all', label: 'All' },
              { id: 'new', label: 'New' },
              { id: 'preparing', label: 'Cooking' },
              { id: 'ready', label: 'Ready' },
              { id: 'completed', label: 'Completed' },
              { id: 'cancelled', label: 'Cancelled' }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setOrderFilter(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  orderFilter === tab.id
                    ? 'bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 text-zinc-950 font-black shadow-md shadow-amber-500/20'
                    : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-1.5 text-xs font-bold rounded-xl border border-zinc-700 bg-zinc-950 text-white focus:outline-none focus:border-amber-400"
            >
              <option value="all">All Types</option>
              <option value="pickup">🥡 Takeaway / Pickup</option>
              <option value="dine_in">🍽️ Dine-In</option>
            </select>

            <div className="relative flex-1 md:w-64">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search orders, dishes..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-zinc-700 bg-zinc-950 text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400"
              />
            </div>
          </div>

        </div>

        {/* Live Orders Grid */}
        {orders.length === 0 ? (
          <div className="bg-zinc-900/90 rounded-3xl p-16 text-center border border-zinc-800 text-zinc-400 shadow-xl shadow-black/20">
            <ChefHat className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
            <h3 className="font-serif text-lg font-bold text-white">No active kitchen orders</h3>
            <p className="text-xs text-zinc-500 mt-1">Incoming customer orders will appear here automatically in real time.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {orders.map(order => {
              return (
                <div
                  key={order.id}
                  className={`bg-zinc-900/90 rounded-3xl border p-5 flex flex-col justify-between shadow-xl shadow-black/30 transition-all ${
                    order.status === 'new' ? 'border-amber-400 ring-2 ring-amber-500/20' :
                    order.status === 'preparing' ? 'border-orange-500/60' :
                    order.status === 'ready' ? 'border-cyan-500/60' :
                    'border-zinc-800 opacity-70'
                  }`}
                >
                  <div className="space-y-3.5">
                    
                    {/* Top Row: Ref & Type */}
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-mono font-black text-amber-400 text-base block">
                          {order.booking_reference}
                        </span>
                        <span className="text-[10px] text-zinc-400 font-medium">
                          {new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {order.requested_time}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {order.order_type === 'dine_in' && order.table_number && (
                          <span className="px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider bg-gradient-to-r from-amber-400 to-yellow-500 text-zinc-950 shadow-sm shadow-amber-400/20">
                            Table #{order.table_number}
                          </span>
                        )}
                        <span className={`px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider border ${
                          (order.order_type === 'pickup' || order.order_type === 'takeaway') ? 'bg-amber-500/10 text-amber-300 border-amber-500/30' :
                          'bg-purple-500/10 text-purple-300 border border-purple-500/30'
                        }`}>
                          {(order.order_type === 'pickup' || order.order_type === 'takeaway') ? 'Takeaway' : 'Dine-In'}
                        </span>
                      </div>
                    </div>

                    {/* Customer Info */}
                    <div className="p-3 bg-zinc-950/80 rounded-2xl border border-zinc-800 text-xs space-y-1">
                      <div className="flex justify-between items-center">
                        <strong className="text-zinc-200">{order.customer_name}</strong>
                        <span className="font-mono text-zinc-400 text-[11px] flex items-center gap-1">
                          <Phone className="w-3 h-3 text-amber-400" /> {order.customer_phone || 'N/A'}
                        </span>
                      </div>

                      {order.special_notes && (
                        <p className="text-[11px] text-amber-300 bg-amber-500/10 p-2 rounded-xl border border-amber-500/20 mt-1">
                          <strong>Note:</strong> {order.special_notes}
                        </p>
                      )}
                    </div>

                    {/* Dish Items Snapshot List */}
                    <div className="border border-zinc-800 rounded-2xl overflow-hidden divide-y divide-zinc-800 text-xs">
                      {order.items?.map((item, idx) => (
                        <div key={idx} className="p-2.5 flex items-center justify-between bg-zinc-950/60">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center font-black text-xs font-mono">
                              {item.quantity}×
                            </span>
                            <span className="font-bold text-zinc-200">{item.dish_name}</span>
                          </div>
                          <span className="font-mono text-amber-400">
                            ₹{Number(item.subtotal || item.unit_price * item.quantity).toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex justify-between items-center text-xs px-1">
                      <span className="text-zinc-400">Total:</span>
                      <span className="font-mono font-black text-sm text-amber-400">
                        ₹{Number(order.total_amount).toFixed(2)}
                      </span>
                    </div>

                  </div>

                  {/* Kitchen Action Bar */}
                  <div className="mt-4 pt-3 border-t border-zinc-800 flex items-center justify-between gap-2">
                    
                    {/* Status Progress Button */}
                    <div className="flex-1">
                      {order.status === 'new' && (
                        <button
                          onClick={() => handleUpdateStatus(order.id, 'preparing')}
                          disabled={actionLoading[order.id]}
                          className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-zinc-950 font-bold text-xs tracking-wide shadow-md shadow-amber-500/20 transition-all active:scale-95 flex items-center justify-center gap-1.5"
                        >
                          <Flame className="w-3.5 h-3.5" />
                          <span>Accept & Start Cooking</span>
                        </button>
                      )}

                      {order.status === 'preparing' && (
                        <button
                          onClick={() => handleUpdateStatus(order.id, 'ready')}
                          disabled={actionLoading[order.id]}
                          className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-zinc-950 font-bold text-xs tracking-wide shadow-md shadow-amber-500/20 transition-all active:scale-95 flex items-center justify-center gap-1.5"
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>{order.order_type === 'dine_in' ? 'Table Ready' : 'Ready for Pickup'}</span>
                        </button>
                      )}

                      {order.status === 'ready' && (
                        <button
                          onClick={() => handleUpdateStatus(order.id, 'completed')}
                          disabled={actionLoading[order.id]}
                          className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs tracking-wide shadow-md transition-all active:scale-95 flex items-center justify-center gap-1.5"
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>Complete Order</span>
                        </button>
                      )}

                      {(order.status === 'completed' || order.status === 'cancelled') && (
                        <span className={`block text-center py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider border ${
                          order.status === 'completed' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                        }`}>
                          {order.status}
                        </span>
                      )}
                    </div>

                    {/* Resend / Cancel buttons */}
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleResendAlert(order.id)}
                        disabled={actionLoading[`resend-${order.id}`]}
                        className="p-2 text-zinc-400 hover:text-amber-400 hover:bg-zinc-800 rounded-xl transition-colors"
                        title="Resend notification email"
                      >
                        <Send className={`w-3.5 h-3.5 ${actionLoading[`resend-${order.id}`] ? 'animate-spin' : ''}`} />
                      </button>

                      {order.status !== 'completed' && order.status !== 'cancelled' && (
                        <button
                          onClick={() => handleUpdateStatus(order.id, 'cancelled')}
                          disabled={actionLoading[order.id]}
                          className="p-2 text-zinc-500 hover:text-rose-400 hover:bg-rose-950/40 rounded-xl transition-colors"
                          title="Cancel Order"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                  </div>

                </div>
              );
            })}
          </div>
        )}

      </main>

    </div>
  );
}
