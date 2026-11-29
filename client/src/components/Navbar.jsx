import React, { useState, useEffect } from 'react';
import { UtensilsCrossed, ShoppingBag, User, LogOut, PackageSearch, Clock, Menu, X, QrCode } from 'lucide-react';

export default function Navbar({
  currentView,
  setCurrentView,
  cartItems,
  openCartDrawer,
  customerUser,
  onOpenCustomerAuth,
  onCustomerLogout,
  activeTable = null,
  onOpenQrModal
}) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const totalItemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalCartAmount = cartItems.reduce((sum, item) => sum + (Number(item.price) * item.quantity), 0);

  // Close mobile menu on Escape key press
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isMobileMenuOpen) {
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileMenuOpen]);

  const handleNavClick = (view) => {
    setCurrentView(view);
    setIsMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-black/95 backdrop-blur-md border-b border-amber-500/20 text-zinc-100 shadow-xl shadow-black/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          
          {/* Logo Button (Accessible & Keyboard Focusable) */}
          <button
            type="button"
            onClick={() => handleNavClick('customer')}
            aria-label="Bistro Bella Homepage - Return to Menu"
            className="flex items-center gap-3 group text-left focus-visible:ring-2 focus-visible:ring-amber-400 rounded-2xl p-1"
          >
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 via-yellow-500 to-amber-600 flex items-center justify-center text-zinc-950 shadow-lg shadow-amber-500/20 group-hover:scale-105 transition-transform" aria-hidden="true">
              <UtensilsCrossed className="w-6 h-6" />
            </div>
            <div>
              <span className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-white flex items-center gap-2">
                Bistro Bella
                <span className="text-[10px] uppercase tracking-widest font-sans font-extrabold bg-amber-500/15 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded-full">
                  Order Online
                </span>
              </span>
              <p className="text-xs text-amber-200/70 hidden sm:block">Authentic Indian Kitchen & Dining</p>
            </div>
          </button>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-2 sm:gap-3" aria-label="Main Navigation">
            <button
              type="button"
              onClick={() => handleNavClick('customer')}
              className={`px-3.5 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-2 ${
                currentView === 'customer'
                  ? 'bg-amber-500/15 text-amber-300 border border-amber-500/40 shadow-sm shadow-amber-500/10'
                  : 'text-zinc-300 hover:text-amber-200 hover:bg-zinc-900'
              }`}
            >
              <UtensilsCrossed className="w-4 h-4 text-amber-400" aria-hidden="true" />
              <span>Menu</span>
            </button>

            {/* My Orders / Track Order */}
            {customerUser ? (
              <button
                type="button"
                onClick={() => handleNavClick('my-orders')}
                className={`px-3.5 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-2 ${
                  currentView === 'my-orders'
                    ? 'bg-amber-500/15 text-amber-300 border border-amber-500/40 shadow-sm shadow-amber-500/10'
                    : 'text-zinc-300 hover:text-amber-200 hover:bg-zinc-900'
                }`}
              >
                <PackageSearch className="w-4 h-4 text-amber-400" aria-hidden="true" />
                <span>My Orders</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleNavClick('tracker')}
                className={`px-3.5 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-2 ${
                  currentView === 'tracker'
                    ? 'bg-amber-500/15 text-amber-300 border border-amber-500/40 shadow-sm shadow-amber-500/10'
                    : 'text-zinc-300 hover:text-amber-200 hover:bg-zinc-900'
                }`}
              >
                <Clock className="w-4 h-4 text-amber-400" aria-hidden="true" />
                <span>Track Order</span>
              </button>
            )}

            {/* Table QR Button */}
            <button
              type="button"
              onClick={onOpenQrModal}
              className="px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 text-zinc-300 hover:text-amber-300 hover:bg-zinc-900 border border-zinc-800 hover:border-amber-500/40"
              title="Scan Table QR Code on Smartphone"
            >
              <QrCode className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              <span>{activeTable ? `Table #${activeTable}` : 'Table QR'}</span>
            </button>

            {/* Cart Button */}
            <button
              type="button"
              onClick={openCartDrawer}
              aria-label={`Open shopping cart: ${totalItemCount} items, total ₹${totalCartAmount.toFixed(2)}`}
              className="relative px-4 py-2 rounded-2xl text-sm font-black bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 hover:from-amber-300 hover:to-yellow-400 text-zinc-950 transition-all flex items-center gap-2.5 shadow-lg shadow-amber-500/25 active:scale-95"
            >
              <ShoppingBag className="w-4 h-4" aria-hidden="true" />
              <span>Cart</span>
              {totalItemCount > 0 ? (
                <span className="inline-flex items-center justify-center px-2 py-0.5 text-xs font-black leading-none text-amber-300 bg-black rounded-full font-mono border border-amber-500/30">
                  {totalItemCount} • ₹{totalCartAmount.toFixed(2)}
                </span>
              ) : (
                <span className="text-xs font-semibold text-zinc-900">(0)</span>
              )}
            </button>

            <div className="h-6 w-px bg-zinc-800 mx-1" aria-hidden="true"></div>

            {/* Customer Account Button */}
            {customerUser ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleNavClick('my-orders')}
                  className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs font-bold flex items-center gap-2 border border-amber-500/30 transition-colors"
                  aria-label={`Account profile for ${customerUser.name || customerUser.email}`}
                >
                  <div className="w-6 h-6 rounded-full bg-gradient-to-br from-amber-400 to-yellow-500 text-zinc-950 font-black flex items-center justify-center text-xs" aria-hidden="true">
                    {customerUser.name ? customerUser.name.charAt(0).toUpperCase() : 'U'}
                  </div>
                  <span className="truncate max-w-28 text-amber-100">{customerUser.name || customerUser.email}</span>
                </button>
                <button
                  type="button"
                  onClick={onCustomerLogout}
                  title="Sign Out"
                  aria-label="Sign out of customer account"
                  className="p-2 text-zinc-400 hover:text-rose-400 hover:bg-zinc-900 rounded-xl transition-colors"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenCustomerAuth}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-zinc-900 hover:bg-zinc-800 text-amber-300 border border-amber-500/30 hover:border-amber-400/60 transition-all flex items-center gap-1.5 shadow-xs"
              >
                <User className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                <span>Sign In</span>
              </button>
            )}
          </nav>

          {/* Mobile Right Controls: Cart & Hamburger Toggle */}
          <div className="flex md:hidden items-center gap-2">
            <button
              type="button"
              onClick={openCartDrawer}
              aria-label={`Cart with ${totalItemCount} items`}
              className="relative p-2.5 rounded-xl bg-amber-500/10 text-amber-300 border border-amber-500/30 flex items-center justify-center"
            >
              <ShoppingBag className="w-5 h-5" />
              {totalItemCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-amber-400 text-zinc-950 font-black text-[10px] flex items-center justify-center">
                  {totalItemCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-navigation-menu"
              aria-label={isMobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              className="p-2.5 rounded-xl bg-zinc-900 text-zinc-200 border border-zinc-800 hover:border-amber-500/40"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5 text-amber-400" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

        </div>

        {/* Mobile Navigation Dropdown Drawer */}
        {isMobileMenuOpen && (
          <div
            id="mobile-navigation-menu"
            className="md:hidden py-4 border-t border-zinc-800/80 space-y-2 animate-in slide-in-from-top-2 duration-200"
          >
            <button
              type="button"
              onClick={() => handleNavClick('customer')}
              className={`w-full px-4 py-3 rounded-xl text-sm font-bold flex items-center gap-3 transition-colors ${
                currentView === 'customer'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : 'text-zinc-300 hover:bg-zinc-900'
              }`}
            >
              <UtensilsCrossed className="w-4 h-4 text-amber-400" />
              <span>Full Restaurant Menu</span>
            </button>

            {customerUser ? (
              <button
                type="button"
                onClick={() => handleNavClick('my-orders')}
                className={`w-full px-4 py-3 rounded-xl text-sm font-bold flex items-center gap-3 transition-colors ${
                  currentView === 'my-orders'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    : 'text-zinc-300 hover:bg-zinc-900'
                }`}
              >
                <PackageSearch className="w-4 h-4 text-amber-400" />
                <span>My Order History</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleNavClick('tracker')}
                className={`w-full px-4 py-3 rounded-xl text-sm font-bold flex items-center gap-3 transition-colors ${
                  currentView === 'tracker'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    : 'text-zinc-300 hover:bg-zinc-900'
                }`}
              >
                <Clock className="w-4 h-4 text-amber-400" />
                <span>Track Live Order</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onOpenQrModal();
                setIsMobileMenuOpen(false);
              }}
              className="w-full px-4 py-3 rounded-xl text-sm font-bold flex items-center gap-3 transition-colors text-amber-300 bg-amber-500/10 border border-amber-500/30 hover:bg-amber-500/20"
            >
              <QrCode className="w-4 h-4 text-amber-400" />
              <span>{activeTable ? `Table #${activeTable} QR Details` : 'Scan Table QR / Mobile'}</span>
            </button>

            <div className="pt-2 border-t border-zinc-900 flex items-center justify-between px-2">
              {customerUser ? (
                <div className="flex items-center justify-between w-full">
                  <span className="text-xs text-zinc-400 truncate max-w-48">
                    Signed in as <strong className="text-amber-300">{customerUser.name || customerUser.email}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onCustomerLogout();
                      setIsMobileMenuOpen(false);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-rose-500/10 text-rose-300 text-xs font-bold border border-rose-500/30 flex items-center gap-1.5"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onOpenCustomerAuth();
                    setIsMobileMenuOpen(false);
                  }}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 text-zinc-950 font-bold text-xs flex items-center justify-center gap-2"
                >
                  <User className="w-4 h-4" />
                  <span>Customer Sign In / Register</span>
                </button>
              )}
            </div>
          </div>
        )}

      </div>
    </header>
  );
}
