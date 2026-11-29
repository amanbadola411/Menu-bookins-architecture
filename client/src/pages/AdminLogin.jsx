import React, { useState } from 'react';
import { ShieldCheck, Lock, Mail, AlertCircle, ArrowLeft, KeyRound, Sparkles } from 'lucide-react';
import { api } from '../api';

export default function AdminLogin({ onLoginSuccess, onBackToMenu }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const data = await api.login(email.trim(), password);
      if (data.success && data.token) {
        localStorage.setItem('menu_app_admin_token', data.token);
        onLoginSuccess(data.token, data.user);
      }
    } catch (err) {
      console.error('Login failed:', err);
      setError(err.message || 'Invalid email or password. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleFillDemo = () => {
    setEmail('admin@restaurant.com');
    setPassword('admin123');
    setError(null);
  };

  const handleBack = () => {
    if (onBackToMenu) onBackToMenu();
    // If on a subdomain or dedicated console route, redirect to main customer site
    if (
      window.location.pathname.startsWith('/admin') || 
      window.location.pathname.startsWith('/kitchen') || 
      window.location.hostname.startsWith('admin.') || 
      window.location.hostname.startsWith('kitchen.')
    ) {
      const mainHost = window.location.hostname.replace(/^(admin|kitchen)[-.]/, '');
      const portPart = window.location.port ? `:${window.location.port}` : '';
      window.location.href = `${window.location.protocol}//${mainHost}${portPart}/`;
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      
      {/* Decorative gradient background glows */}
      <div className="absolute top-1/4 left-1/3 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/3 w-80 h-80 bg-yellow-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Back button */}
      <div className="max-w-md w-full mx-auto mb-4">
        <button
          type="button"
          onClick={handleBack}
          className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-400 hover:text-amber-300 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Return to Customer Website
        </button>
      </div>

      <div className="max-w-md w-full mx-auto bg-zinc-900/90 border border-amber-500/30 rounded-3xl p-8 shadow-2xl relative z-10">
        
        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-amber-500/20 text-zinc-950">
            <ShieldCheck className="w-8 h-8" />
          </div>

          <h2 className="font-serif text-2xl font-bold text-white tracking-tight">
            Restaurant Admin Portal
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            Authenticate to manage the live menu, bookings & notifications.
          </p>
        </div>

        {/* Security Notice */}
        <div className="mb-6 p-3 bg-zinc-950/80 border border-zinc-800 rounded-xl flex items-start gap-2.5 text-xs text-zinc-400">
          <KeyRound className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <span>
            <strong>Protected Staff Area:</strong> Public sign-up is disabled by design. Only manually authorized administrator credentials are permitted.
          </span>
        </div>

        {/* Error message */}
        {error && (
          <div className="mb-5 p-3.5 bg-rose-950/60 border border-rose-500/40 rounded-xl text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="admin_login_email" className="block text-xs font-semibold text-zinc-300 mb-1.5 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" /> Admin Email
            </label>
            <input
              id="admin_login_email"
              type="email"
              required
              placeholder="admin@restaurant.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-zinc-950 border border-zinc-700 text-white placeholder-zinc-500 text-sm focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400"
            />
          </div>

          <div>
            <label htmlFor="admin_login_password" className="block text-xs font-semibold text-zinc-300 mb-1.5 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" /> Password
            </label>
            <input
              id="admin_login_password"
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-zinc-950 border border-zinc-700 text-white placeholder-zinc-500 text-sm focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-zinc-950 font-bold text-sm tracking-wide transition-all shadow-lg shadow-amber-500/20 active:scale-98 disabled:opacity-50 mt-2"
          >
            {loading ? 'Authenticating...' : 'Sign In to Admin Portal'}
          </button>
        </form>

        {/* Quick Demo Helper */}
        <div className="mt-6 pt-5 border-t border-zinc-800 text-center">
          <button
            type="button"
            onClick={handleFillDemo}
            className="text-xs text-amber-300 hover:text-amber-200 transition-colors inline-flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/30 px-3 py-1.5 rounded-lg"
          >
            <Sparkles className="w-3.5 h-3.5" /> Fill Default Demo Credentials (admin@restaurant.com)
          </button>
        </div>

      </div>
    </div>
  );
}
