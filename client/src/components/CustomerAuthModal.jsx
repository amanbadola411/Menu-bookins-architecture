import React, { useState, useEffect } from 'react';
import { X, User, Mail, Lock, Phone, AlertCircle, ArrowRight } from 'lucide-react';
import { api } from '../api';

export default function CustomerAuthModal({ isOpen, onClose, onAuthSuccess, onOpenPolicy }) {
  const [mode, setMode] = useState('signin'); // 'signin' or 'signup'
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: ''
  });
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Close on Escape key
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

  const handleInputChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (mode === 'signup' && !agreeTerms) {
      setError('Please agree to the Terms & Conditions and Privacy Policy to create an account.');
      return;
    }

    setLoading(true);

    try {
      if (mode === 'signup') {
        const res = await api.customerRegister(formData);
        if (res.success && res.token) {
          localStorage.setItem('bistro_customer_token', res.token);
          onAuthSuccess(res.user);
          onClose();
        } else {
          throw new Error(res.error || 'Failed to create account');
        }
      } else {
        const res = await api.customerLogin(formData.email, formData.password);
        if (res.success && res.token) {
          localStorage.setItem('bistro_customer_token', res.token);
          onAuthSuccess(res.user);
          onClose();
        } else {
          throw new Error(res.error || 'Failed to sign in');
        }
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="bg-zinc-900 rounded-3xl max-w-md w-full shadow-2xl border border-amber-500/30 overflow-hidden animate-in zoom-in-95 duration-200">
        
        {/* Header Banner */}
        <div className="bg-black text-white p-6 relative border-b border-amber-500/20">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close authentication modal"
            className="absolute top-4 right-4 text-zinc-400 hover:text-white p-1.5 rounded-xl hover:bg-zinc-800 transition-colors focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>

          <h3 id="auth-modal-title" className="font-serif text-2xl font-bold tracking-tight">
            {mode === 'signin' ? 'Welcome Back!' : 'Create Customer Account'}
          </h3>
          <p className="text-zinc-400 text-xs mt-1">
            {mode === 'signin'
              ? 'Sign in to track your live orders and view your order history.'
              : 'Register once to track all your orders and order history easily.'}
          </p>

          {/* Toggle Tabs */}
          <div className="flex bg-zinc-950 p-1 rounded-2xl mt-4 border border-zinc-800" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              onClick={() => { setMode('signin'); setError(null); }}
              className={`flex-1 py-1.5 rounded-xl text-xs font-bold transition-all ${
                mode === 'signin' ? 'bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 text-zinc-950 font-black shadow-md shadow-amber-500/20' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => { setMode('signup'); setError(null); }}
              className={`flex-1 py-1.5 rounded-xl text-xs font-bold transition-all ${
                mode === 'signup' ? 'bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 text-zinc-950 font-black shadow-md shadow-amber-500/20' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>
        </div>

        {/* Form Body */}
        <div className="p-6 bg-zinc-900 text-zinc-100">
          {error && (
            <div className="mb-4 p-3 bg-rose-950/40 border border-rose-500/40 rounded-2xl text-rose-300 text-xs flex items-start gap-2" role="alert">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'signup' && (
              <div>
                <label htmlFor="reg_name_input" className="block text-xs font-bold text-zinc-300 mb-1 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" /> Full Name *
                </label>
                <input
                  id="reg_name_input"
                  type="text"
                  name="name"
                  required
                  placeholder="e.g. Rahul Sharma"
                  value={formData.name}
                  onChange={handleInputChange}
                  className="w-full px-3.5 py-2 text-sm rounded-xl bg-zinc-950 border border-zinc-700 text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth_email_input" className="block text-xs font-bold text-zinc-300 mb-1 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" /> Email Address *
              </label>
              <input
                id="auth_email_input"
                type="email"
                name="email"
                required
                placeholder="you@example.com"
                value={formData.email}
                onChange={handleInputChange}
                className="w-full px-3.5 py-2 text-sm rounded-xl bg-zinc-950 border border-zinc-700 text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400"
              />
            </div>

            <div>
              <label htmlFor="auth_password_input" className="block text-xs font-bold text-zinc-300 mb-1 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" /> Password *
              </label>
              <input
                id="auth_password_input"
                type="password"
                name="password"
                required
                minLength={6}
                placeholder="At least 6 characters"
                value={formData.password}
                onChange={handleInputChange}
                className="w-full px-3.5 py-2 text-sm rounded-xl bg-zinc-950 border border-zinc-700 text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400"
              />
            </div>

            {mode === 'signup' && (
              <div>
                <label htmlFor="reg_phone_input" className="block text-xs font-bold text-zinc-300 mb-1 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" /> Phone Number (For order updates)
                </label>
                <input
                  id="reg_phone_input"
                  type="tel"
                  name="phone"
                  placeholder="+91 98765 43210"
                  value={formData.phone}
                  onChange={handleInputChange}
                  className="w-full px-3.5 py-2 text-sm rounded-xl bg-zinc-950 border border-zinc-700 text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400"
                />
              </div>
            )}

            {/* Registration Consent Checkbox */}
            {mode === 'signup' && (
              <div className="flex items-start gap-2 pt-1">
                <input
                  type="checkbox"
                  id="reg_consent_check"
                  checked={agreeTerms}
                  onChange={(e) => {
                    setAgreeTerms(e.target.checked);
                    if (error) setError(null);
                  }}
                  className="mt-0.5 h-4 w-4 rounded border-zinc-700 bg-zinc-950 text-amber-500 focus:ring-amber-400"
                />
                <label htmlFor="reg_consent_check" className="text-xs text-zinc-300 leading-snug cursor-pointer select-none">
                  I agree to the{' '}
                  <button
                    type="button"
                    onClick={() => onOpenPolicy && onOpenPolicy('terms')}
                    className="text-amber-400 underline hover:text-amber-300"
                  >
                    Terms & Conditions
                  </button>{' '}
                  and{' '}
                  <button
                    type="button"
                    onClick={() => onOpenPolicy && onOpenPolicy('privacy')}
                    className="text-amber-400 underline hover:text-amber-300"
                  >
                    Privacy Policy
                  </button>
                  .
                </label>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || (mode === 'signup' && !agreeTerms)}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-zinc-950 font-black text-sm tracking-wide transition-all shadow-lg shadow-amber-500/20 active:scale-98 disabled:opacity-50 mt-4 flex items-center justify-center gap-2 focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              {loading ? (
                <span>Please wait...</span>
              ) : (
                <>
                  <span>{mode === 'signin' ? 'Sign In to My Account' : 'Create Customer Account'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </>
              )}
            </button>
          </form>
        </div>

      </div>
    </div>
  );
}
