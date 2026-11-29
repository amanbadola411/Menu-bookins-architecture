import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  UtensilsCrossed,
  TrendingUp,
  History,
  Bell,
  Plus,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  RefreshCw,
  Search,
  LogOut,
  AlertCircle,
  CheckCircle,
  X,
  Users,
  QrCode
} from 'lucide-react';
import { api } from '../api';
import TableQrGenerator from '../components/TableQrGenerator';

const CATEGORIES = ['Starters', 'Main Courses', "Chef's Specials", 'Desserts', 'Beverages'];

export default function AdminConsole({ adminUser, onLogout, onLoginPrompt }) {
  const [activeTab, setActiveTab] = useState('dashboard'); // dashboard, menu, audit, notifications
  const [stats, setStats] = useState(null);

  // Menu management
  const [dishes, setDishes] = useState([]);
  const [dishSearch, setDishSearch] = useState('');
  const [editingDish, setEditingDish] = useState(null);
  const [isDishModalOpen, setIsDishModalOpen] = useState(false);

  // Logs
  const [auditLogs, setAuditLogs] = useState([]);
  const [notificationLogs, setNotificationLogs] = useState([]);

  const [loading, setLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (text, type = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 3500);
  };

  useEffect(() => {
    if (adminUser) {
      loadAllAdminData();
    }
  }, [adminUser]);

  const loadAllAdminData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        fetchStats(),
        fetchDishes(),
        fetchAuditLogs(),
        fetchNotificationLogs()
      ]);
    } catch (err) {
      console.error('Failed to load admin data:', err);
      showToast('Error syncing administrative data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const res = await api.getStats();
      if (res.success) setStats(res.stats);
    } catch (err) {
      console.error('Stats error:', err);
    }
  };

  const fetchDishes = async () => {
    try {
      const res = await api.getDishes();
      if (res.success) setDishes(res.dishes);
    } catch (err) {
      console.error('Dishes error:', err);
    }
  };

  const fetchAuditLogs = async () => {
    try {
      const res = await api.getAuditLogs(100);
      if (res.success) setAuditLogs(res.logs);
    } catch (err) {
      console.error('Audit logs error:', err);
    }
  };

  const fetchNotificationLogs = async () => {
    try {
      const res = await api.getNotificationLogs(50);
      if (res.success) setNotificationLogs(res.logs);
    } catch (err) {
      console.error('Notification logs error:', err);
    }
  };

  // Dish availability toggle
  const handleToggleAvailability = async (dish) => {
    try {
      const res = await api.toggleDishAvailability(dish.id, !dish.is_available);
      if (res.success) {
        showToast(`"${dish.name}" is now ${res.is_available ? 'Available' : 'Sold Out / Hidden'}`);
        await fetchDishes();
        await fetchStats();
        await fetchAuditLogs();
      }
    } catch (err) {
      showToast(err.message || 'Failed to update availability', 'error');
    }
  };

  // Delete dish
  const handleDeleteDish = async (dishId, dishName) => {
    if (!window.confirm(`Are you sure you want to permanently delete "${dishName}"?`)) return;

    try {
      const res = await api.deleteDish(dishId);
      if (res.success) {
        showToast(`"${dishName}" removed from menu.`);
        await fetchDishes();
        await fetchStats();
        await fetchAuditLogs();
      }
    } catch (err) {
      showToast(err.message || 'Failed to delete dish', 'error');
    }
  };

  const openDishModal = (dish = null) => {
    setEditingDish(dish ? { ...dish } : {
      name: '',
      category: 'Main Courses',
      description: '',
      price: '',
      image_url: '',
      is_available: true
    });
    setIsDishModalOpen(true);
  };

  const handleSaveDish = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name: editingDish.name,
        category: editingDish.category,
        description: editingDish.description,
        price: parseFloat(editingDish.price),
        image_url: editingDish.image_url,
        is_available: editingDish.is_available
      };

      if (editingDish.id) {
        await api.updateDish(editingDish.id, payload);
        showToast(`"${payload.name}" updated successfully!`);
      } else {
        await api.addDish(payload);
        showToast(`New dish "${payload.name}" added to menu!`);
      }

      setIsDishModalOpen(false);
      setEditingDish(null);
      await fetchDishes();
      await fetchStats();
      await fetchAuditLogs();
    } catch (err) {
      showToast(err.message || 'Failed to save dish', 'error');
    }
  };

  if (!adminUser) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col justify-center items-center p-4">
        <div className="bg-zinc-900 border border-amber-500/30 rounded-3xl p-8 max-w-md w-full text-center shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 text-zinc-950 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-amber-500/20">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <h2 className="font-serif text-2xl font-bold text-white mb-2">Admin Console Sign In</h2>
          <p className="text-xs text-zinc-400 mb-6">
            Private management portal for restaurant administrators and executive management.
          </p>
          <button
            onClick={onLoginPrompt}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-zinc-950 font-bold text-sm shadow-lg shadow-amber-500/20 transition-all active:scale-95"
          >
            Authenticate as Administrator
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 pb-20">

      {/* Toast */}
      {toastMessage && (
        <div className={`fixed top-6 right-6 z-50 px-4 py-3 rounded-2xl shadow-2xl border text-sm font-bold flex items-center gap-2.5 animate-in slide-in-from-top-4 duration-200 ${toastMessage.type === 'error'
          ? 'bg-rose-950 text-rose-200 border-rose-500/40'
          : 'bg-emerald-950 text-emerald-200 border-emerald-500/40'
          }`}>
          {toastMessage.type === 'error' ? <AlertCircle className="w-4 h-4 text-rose-400" /> : <CheckCircle className="w-4 h-4 text-emerald-400" />}
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* Top Header */}
      <header className="bg-black text-white border-b border-amber-500/20 shadow-xl shadow-black">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 text-zinc-950 flex items-center justify-center font-bold shadow-lg shadow-amber-500/20">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-serif text-xl font-bold tracking-tight text-white">Admin Console</h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/10 text-amber-300 border border-amber-500/30">
                  Subdomain Portal
                </span>
              </div>
              <p className="text-xs text-zinc-400">Executive Dashboards, Menu Management & Security Audit</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-zinc-300 hidden sm:inline">
              Administrator: <strong className="text-amber-400">{adminUser.email}</strong>
            </span>
            <button
              onClick={loadAllAdminData}
              className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-amber-500/40 hover:text-amber-300 text-zinc-300 transition-colors"
              title="Refresh"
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

      {/* Sub-navigation Tabs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div className="flex border-b border-zinc-800 gap-4 overflow-x-auto">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`pb-3 px-3 text-sm font-bold flex items-center gap-2 border-b-2 whitespace-nowrap transition-colors ${activeTab === 'dashboard' ? 'border-amber-400 text-amber-300' : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>Overview & Analytics</span>
          </button>

          <button
            onClick={() => setActiveTab('menu')}
            className={`pb-3 px-3 text-sm font-bold flex items-center gap-2 border-b-2 whitespace-nowrap transition-colors ${activeTab === 'menu' ? 'border-amber-400 text-amber-300' : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
          >
            <UtensilsCrossed className="w-4 h-4" />
            <span>Menu & Dishes ({dishes.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('audit')}
            className={`pb-3 px-3 text-sm font-bold flex items-center gap-2 border-b-2 whitespace-nowrap transition-colors ${activeTab === 'audit' ? 'border-amber-400 text-amber-300' : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
          >
            <History className="w-4 h-4" />
            <span>Security Audit Trail ({auditLogs.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('notifications')}
            className={`pb-3 px-3 text-sm font-bold flex items-center gap-2 border-b-2 whitespace-nowrap transition-colors ${activeTab === 'notifications' ? 'border-amber-400 text-amber-300' : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
          >
            <Bell className="w-4 h-4" />
            <span>Notification Logs ({notificationLogs.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('table-qr')}
            className={`pb-3 px-3 text-sm font-bold flex items-center gap-2 border-b-2 whitespace-nowrap transition-colors ${activeTab === 'table-qr' ? 'border-amber-400 text-amber-300' : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
          >
            <QrCode className="w-4 h-4" />
            <span>Table QR Stands</span>
          </button>
        </div>

        {/* Tab 1: DASHBOARDS */}
        {activeTab === 'dashboard' && stats && (
          <div className="mt-6 space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-zinc-900/90 p-5 rounded-3xl border border-zinc-800 hover:border-amber-500/30 shadow-xl shadow-black/20">
                <span className="text-xs text-zinc-400 font-bold uppercase tracking-wider block">Total Sales Revenue</span>
                <span className="text-3xl font-black text-amber-400 font-mono mt-1 block">
                  ₹{Number(stats.bookings.estimatedRevenue).toFixed(2)}
                </span>
                <span className="text-[11px] text-zinc-500 mt-1 block">From confirmed & completed orders</span>
              </div>

              <div className="bg-zinc-900/90 p-5 rounded-3xl border border-zinc-800 hover:border-amber-500/30 shadow-xl shadow-black/20">
                <span className="text-xs text-zinc-400 font-bold uppercase tracking-wider block">Total Orders Placed</span>
                <span className="text-3xl font-black text-white font-mono mt-1 block">
                  {stats.bookings.total}
                </span>
                <span className="text-[11px] text-emerald-400 font-semibold mt-1 block">
                  {stats.bookings.confirmed + stats.bookings.completed} fulfilled
                </span>
              </div>

              <div className="bg-zinc-900/90 p-5 rounded-3xl border border-zinc-800 hover:border-amber-500/30 shadow-xl shadow-black/20">
                <span className="text-xs text-zinc-400 font-bold uppercase tracking-wider block">Active Menu Items</span>
                <span className="text-3xl font-black text-white font-mono mt-1 block">
                  {stats.menu.available} <span className="text-sm font-normal text-zinc-500">/ {stats.menu.total}</span>
                </span>
                <span className="text-[11px] text-zinc-500 mt-1 block">{stats.menu.hidden} currently sold out</span>
              </div>

              <div className="bg-zinc-900/90 p-5 rounded-3xl border border-zinc-800 hover:border-amber-500/30 shadow-xl shadow-black/20">
                <span className="text-xs text-zinc-400 font-bold uppercase tracking-wider block">Alerts Dispatched</span>
                <span className="text-3xl font-black text-amber-300 font-mono mt-1 block">
                  {stats.notifications.sent}
                </span>
                <span className="text-[11px] text-zinc-500 mt-1 block">Instant admin booking notifications</span>
              </div>
            </div>

            {/* Quick Staff Credentials overview */}
            <div className="bg-zinc-900/90 p-6 rounded-3xl border border-zinc-800 shadow-xl shadow-black/20">
              <h3 className="font-serif font-bold text-lg text-white mb-2 flex items-center gap-2">
                <Users className="w-5 h-5 text-amber-400" /> System Staff Portals & Accounts
              </h3>
              <p className="text-xs text-zinc-400 mb-4">
                Staff credentials can be used across subdomains and console portals:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 bg-zinc-950/80 rounded-2xl border border-zinc-800">
                  <span className="font-bold text-amber-400 block text-sm">👨‍🍳 Kitchen Console (KDS)</span>
                  <span className="text-zinc-400 block mt-1">Available at: <code className="text-amber-300 bg-zinc-900 px-1 py-0.5 rounded">kitchen.localhost:5000</code> or <code className="text-amber-300 bg-zinc-900 px-1 py-0.5 rounded">/kitchen</code></span>
                  <span className="text-zinc-400 block mt-1">Role: <strong className="text-white">kitchen</strong> (Order queue, live SSE stream, cook/ready status)</span>
                </div>
                <div className="p-4 bg-zinc-950/80 rounded-2xl border border-zinc-800">
                  <span className="font-bold text-amber-400 block text-sm">🛡️ Admin Console</span>
                  <span className="text-zinc-400 block mt-1">Available at: <code className="text-amber-300 bg-zinc-900 px-1 py-0.5 rounded">admin.localhost:5000</code> or <code className="text-amber-300 bg-zinc-900 px-1 py-0.5 rounded">/admin</code></span>
                  <span className="text-zinc-400 block mt-1">Role: <strong className="text-white">admin</strong> (Full dashboards, menu editing, audit trails)</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: MENU & DISHES */}
        {activeTab === 'menu' && (
          <div className="mt-6 space-y-4">
            <div className="bg-zinc-900/90 p-4 rounded-3xl border border-zinc-800 shadow-xl shadow-black/20 flex flex-col sm:flex-row gap-4 justify-between items-center">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search dishes to edit..."
                  value={dishSearch}
                  onChange={(e) => setDishSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-zinc-700 bg-zinc-950 text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400"
                />
              </div>

              <button
                onClick={() => openDishModal()}
                className="w-full sm:w-auto px-4 py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-zinc-950 font-bold text-xs shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 transition-all active:scale-95"
              >
                <Plus className="w-4 h-4" />
                <span>Add New Dish to Menu</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {dishes.filter(d => d.name.toLowerCase().includes(dishSearch.toLowerCase()) || d.description?.toLowerCase().includes(dishSearch.toLowerCase())).length === 0 ? (
                <div className="col-span-full py-12 text-center text-zinc-400 bg-zinc-900/60 rounded-3xl border border-zinc-800">
                  <p className="text-sm font-semibold">No dishes match "{dishSearch}"</p>
                  <button
                    type="button"
                    onClick={() => setDishSearch('')}
                    className="mt-3 px-3.5 py-1.5 rounded-xl bg-amber-500/10 text-amber-300 border border-amber-500/30 text-xs font-bold hover:bg-amber-500/20"
                  >
                    Clear Search Filter
                  </button>
                </div>
              ) : (
                dishes
                  .filter(d => d.name.toLowerCase().includes(dishSearch.toLowerCase()) || d.description?.toLowerCase().includes(dishSearch.toLowerCase()))
                  .map(dish => (
                    <div
                      key={dish.id}
                      className={`bg-zinc-900/90 rounded-3xl border p-4 shadow-xl shadow-black/20 flex flex-col justify-between transition-all ${dish.is_available ? 'border-zinc-800 hover:border-amber-500/40' : 'border-zinc-800/80 bg-zinc-950/60 opacity-60'
                        }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <div className="flex items-center gap-3">
                            <img
                              src={dish.image_url || 'https://images.unsplash.com/photo-1546549032-9571cd6b27df?auto=format&fit=crop&w=120&q=80'}
                              alt={dish.name}
                              className="w-12 h-12 rounded-2xl object-cover bg-zinc-800 shrink-0 border border-zinc-700/80"
                            />
                            <div>
                              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block">
                                {dish.category}
                              </span>
                              <h4 className="font-serif font-bold text-white text-sm">
                                {dish.name}
                              </h4>
                            </div>
                          </div>

                          <span className="font-mono text-base font-black text-amber-400 shrink-0">
                            ₹{Number(dish.price).toFixed(2)}
                          </span>
                        </div>

                        <p className="text-xs text-zinc-400 line-clamp-2 mt-2 leading-relaxed">
                          {dish.description}
                        </p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-zinc-800 flex items-center justify-between">
                        <button
                          onClick={() => handleToggleAvailability(dish)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold transition-colors ${dish.is_available
                            ? 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/30'
                            : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 border border-zinc-700'
                            }`}
                        >
                          {dish.is_available ? (
                            <>
                              <Eye className="w-3.5 h-3.5 text-emerald-400" />
                              <span>Available</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3.5 h-3.5 text-zinc-400" />
                              <span>Sold Out</span>
                            </>
                          )}
                        </button>

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => openDishModal(dish)}
                            className="p-1.5 rounded-xl text-zinc-400 hover:text-amber-400 hover:bg-zinc-800 transition-colors"
                            title="Edit Dish"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteDish(dish.id, dish.name)}
                            className="p-1.5 rounded-xl text-zinc-500 hover:text-rose-400 hover:bg-rose-950/40 transition-colors"
                            title="Delete Dish"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>
        )}

        {/* Tab 3: AUDIT TRAIL */}
        {activeTab === 'audit' && (
          <div className="mt-6 space-y-4">
            <div className="bg-zinc-900/90 p-4 rounded-3xl border border-zinc-800 shadow-xl shadow-black/20 flex items-center justify-between">
              <div>
                <h3 className="font-serif font-bold text-white text-base">
                  Security & Change Audit Trail
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Complete chronological ledger of all administrative changes and order updates.
                </p>
              </div>
              <button
                onClick={fetchAuditLogs}
                className="px-3.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-bold text-amber-300 flex items-center gap-1.5 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh Audit</span>
              </button>
            </div>

            <div className="bg-zinc-900/90 rounded-3xl border border-zinc-800 overflow-x-auto shadow-xl shadow-black/20">
              <table className="min-w-[640px] w-full text-left text-xs sm:text-sm">
                <thead className="bg-zinc-950 text-zinc-400 uppercase tracking-wider text-[11px] border-b border-zinc-800">
                  <tr>
                    <th className="py-3 px-4">Date / Time</th>
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-4">Target</th>
                    <th className="py-3 px-4">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {auditLogs.map(log => (
                    <tr key={log.id} className="hover:bg-zinc-800/40 transition-colors">
                      <td className="py-3 px-4 text-zinc-400 text-xs whitespace-nowrap">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                      <td className="py-3 px-4 font-medium text-zinc-200">
                        {log.user_email || 'System'}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-mono text-xs font-bold text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/30">
                          {log.action}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-zinc-300 font-mono text-xs">
                        {log.target_type ? `${log.target_type} #${log.target_id}` : '-'}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-zinc-400 max-w-sm truncate">
                        {typeof log.details === 'object' ? JSON.stringify(log.details) : log.details}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 4: NOTIFICATIONS */}
        {activeTab === 'notifications' && (
          <div className="mt-6 space-y-4">
            <div className="bg-zinc-900/90 rounded-3xl border border-zinc-800 overflow-x-auto shadow-xl shadow-black/20">
              <table className="min-w-[640px] w-full text-left text-xs sm:text-sm">
                <thead className="bg-zinc-950 text-zinc-400 uppercase tracking-wider text-[11px] border-b border-zinc-800">
                  <tr>
                    <th className="py-3 px-4">Timestamp</th>
                    <th className="py-3 px-4">Order Ref</th>
                    <th className="py-3 px-4">Recipient</th>
                    <th className="py-3 px-4">Subject</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {notificationLogs.map(log => (
                    <tr key={log.id} className="hover:bg-zinc-800/40 transition-colors">
                      <td className="py-3 px-4 text-zinc-400 text-xs whitespace-nowrap">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                      <td className="py-3 px-4 font-mono font-black text-amber-400">
                        {log.booking_reference || `#${log.booking_id}`}
                      </td>
                      <td className="py-3 px-4 font-medium text-zinc-200">
                        {log.recipient_email}
                      </td>
                      <td className="py-3 px-4 text-zinc-300 truncate max-w-xs">
                        {log.subject}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider border ${log.status === 'SENT' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                          }`}>
                          {log.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 5: TABLE QR STANDS */}
        {activeTab === 'table-qr' && (
          <div className="mt-6">
            <TableQrGenerator />
          </div>
        )}

      </div>

      {/* Add / Edit Dish Modal */}
      {isDishModalOpen && editingDish && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-amber-500/30 text-zinc-100 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
              <h3 className="font-serif font-bold text-xl text-white">
                {editingDish.id ? 'Edit Dish' : 'Add New Menu Dish'}
              </h3>
              <button
                onClick={() => setIsDishModalOpen(false)}
                className="p-1 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDish} className="py-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1">Dish Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Paneer Tikka Masala"
                  value={editingDish.name}
                  onChange={(e) => setEditingDish({ ...editingDish, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl bg-zinc-950 border border-zinc-700 text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-300 mb-1">Category *</label>
                  <select
                    value={editingDish.category}
                    onChange={(e) => setEditingDish({ ...editingDish, category: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl bg-zinc-950 border border-zinc-700 text-white focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400"
                  >
                    {CATEGORIES.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-300 mb-1">Price (₹) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    placeholder="250.00"
                    value={editingDish.price}
                    onChange={(e) => setEditingDish({ ...editingDish, price: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl bg-zinc-950 border border-zinc-700 text-amber-400 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1">Description</label>
                <textarea
                  rows="3"
                  placeholder="Authentic Indian preparation, aromatic spices, garnish..."
                  value={editingDish.description}
                  onChange={(e) => setEditingDish({ ...editingDish, description: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl bg-zinc-950 border border-zinc-700 text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400"
                ></textarea>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1">Image URL (Optional)</label>
                <input
                  type="url"
                  placeholder="https://images.unsplash.com/..."
                  value={editingDish.image_url}
                  onChange={(e) => setEditingDish({ ...editingDish, image_url: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl bg-zinc-950 border border-zinc-700 text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="admin_dish_toggle"
                  checked={editingDish.is_available}
                  onChange={(e) => setEditingDish({ ...editingDish, is_available: e.target.checked })}
                  className="w-4 h-4 text-amber-500 rounded focus:ring-amber-500 bg-zinc-950 border-zinc-700"
                />
                <label htmlFor="admin_dish_toggle" className="text-xs font-bold text-zinc-300 cursor-pointer">
                  Available for Customer Orders (Uncheck to mark as Sold Out)
                </label>
              </div>

              <div className="pt-4 border-t border-zinc-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsDishModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 font-bold text-xs transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-zinc-950 font-black text-xs tracking-wide shadow-lg shadow-amber-500/20 transition-all active:scale-95"
                >
                  Save Dish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
