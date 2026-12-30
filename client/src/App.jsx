import React, { useState, useEffect, lazy, Suspense } from 'react';
import { Analytics } from '@vercel/analytics/react';
import Navbar from './components/Navbar';
import CustomerMenu from './pages/CustomerMenu';
import BookingDrawer from './components/BookingDrawer';
import BookingConfirmationModal from './components/BookingConfirmationModal';
import CustomerAuthModal from './components/CustomerAuthModal';
import ConsentBanner from './components/ConsentBanner';
import ScanQrModal from './components/ScanQrModal';
import TableBanner from './components/TableBanner';
import { api } from './api';
import { Phone, Mail, MapPin, Clock, ShieldCheck, UtensilsCrossed, Loader2 } from 'lucide-react';

// Lazy-loaded routes & secondary portals to minimize initial bundle size and boost Core Web Vitals
const CustomerOrders = lazy(() => import('./pages/CustomerOrders'));
const CustomerBookingStatus = lazy(() => import('./pages/CustomerBookingStatus'));
const KitchenConsole = lazy(() => import('./pages/KitchenConsole'));
const AdminConsole = lazy(() => import('./pages/AdminConsole'));
const AdminLogin = lazy(() => import('./pages/AdminLogin'));
const PolicyModal = lazy(() => import('./components/PolicyModal'));
const NotFoundView = lazy(() => import('./components/NotFoundView'));

function PageFallback() {
  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center p-8 text-amber-400">
      <Loader2 className="w-8 h-8 animate-spin mb-3 text-amber-400" aria-hidden="true" />
      <span className="text-xs text-zinc-400 font-mono tracking-wider uppercase">Loading experience...</span>
    </div>
  );
}

// Detect whether the current request is for Kitchen subdomain, Admin subdomain, or Public website
function detectPortal() {
  if (typeof window === 'undefined') return 'customer';
  const host = window.location.hostname.toLowerCase();
  const path = window.location.pathname.toLowerCase();
  const search = new URLSearchParams(window.location.search);
  const subParam = search.get('subdomain');

  if (host.startsWith('kitchen.') || host.startsWith('kitchen-') || path.startsWith('/kitchen') || subParam === 'kitchen') {
    return 'kitchen';
  }
  if (host.startsWith('admin.') || host.startsWith('admin-') || path.startsWith('/admin') || subParam === 'admin') {
    return 'admin';
  }
  return 'customer';
}

export default function App() {
  const portal = detectPortal(); // 'kitchen', 'admin', or 'customer'

  // Public customer state
  const [currentView, setCurrentView] = useState('customer'); // 'customer', 'my-orders', 'tracker', '404'
  const [cartItems, setCartItems] = useState(() => {
    try {
      const saved = localStorage.getItem('bistro_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isCustomerAuthOpen, setIsCustomerAuthOpen] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [trackingReference, setTrackingReference] = useState('');
  const [orderType, setOrderType] = useState('pickup'); // 'pickup' or 'dine_in'
  const [activePolicy, setActivePolicy] = useState(null); // 'privacy' | 'terms' | 'refund' | 'cookie' | null

  // Table detection from URL query (?table=5 or ?table_number=5)
  const [activeTable, setActiveTable] = useState(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    const tableParam = params.get('table') || params.get('table_number');
    if (tableParam) {
      const clean = tableParam.trim().replace(/^table\s*/i, '');
      try { localStorage.setItem('bb_active_table', clean); } catch {}
      return clean;
    }
    try { return localStorage.getItem('bb_active_table') || null; } catch { return null; }
  });

  const [isQrModalOpen, setIsQrModalOpen] = useState(false);

  // Sync orderType to dine_in when dining at a table
  useEffect(() => {
    if (activeTable) {
      setOrderType('dine_in');
    }
  }, [activeTable]);

  const handleClearTable = () => {
    setActiveTable(null);
    try { localStorage.removeItem('bb_active_table'); } catch {}
    setOrderType('pickup');
  };

  const handleSelectTable = (newTable) => {
    if (newTable) {
      setActiveTable(newTable);
      try { localStorage.setItem('bb_active_table', newTable); } catch {}
      setOrderType('dine_in');
    } else {
      handleClearTable();
    }
  };

  // Customer account state
  const [customerUser, setCustomerUser] = useState(null);

  // Staff account state (Kitchen or Admin)
  const [staffUser, setStaffUser] = useState(null);
  const [isStaffLoginOpen, setIsStaffLoginOpen] = useState(false);

  // Persist cart
  useEffect(() => {
    try {
      localStorage.setItem('bistro_cart', JSON.stringify(cartItems));
    } catch (e) {
      console.warn('Failed to persist cart:', e);
    }
  }, [cartItems]);

  // Sync title with active view
  useEffect(() => {
    if (portal === 'kitchen') {
      document.title = 'Kitchen Expeditor Console | Bistro Bella';
    } else if (portal === 'admin') {
      document.title = 'Executive Admin Console | Bistro Bella';
    } else {
      switch (currentView) {
        case 'my-orders':
          document.title = 'My Orders & Receipts | Bistro Bella';
          break;
        case 'tracker':
          document.title = 'Live Order Tracking | Bistro Bella';
          break;
        case '404':
          document.title = 'Page Not Found (404) | Bistro Bella';
          break;
        default:
          document.title = 'Bistro Bella | Authentic Indian Cuisine & Online Ordering';
      }
    }
  }, [portal, currentView]);

  // Auto-authenticate customer on load
  useEffect(() => {
    const custToken = localStorage.getItem('bistro_customer_token');
    if (custToken) {
      api.customerGetMe()
        .then(res => {
          if (res.success && res.user) {
            setCustomerUser(res.user);
          } else {
            localStorage.removeItem('bistro_customer_token');
          }
        })
        .catch(() => {
          localStorage.removeItem('bistro_customer_token');
        });
    }
  }, []);

  // Auto-authenticate staff on load
  useEffect(() => {
    const staffToken = localStorage.getItem('bistro_staff_token') || localStorage.getItem('menu_app_admin_token');
    if (staffToken) {
      api.getMe()
        .then(res => {
          if (res.success && res.user) {
            setStaffUser(res.user);
          } else {
            localStorage.removeItem('bistro_staff_token');
            localStorage.removeItem('menu_app_admin_token');
            setStaffUser(null);
          }
        })
        .catch(() => {
          localStorage.removeItem('bistro_staff_token');
          localStorage.removeItem('menu_app_admin_token');
          setStaffUser(null);
        });
    }
  }, []);

  // Cart operations
  const handleAddToCart = (dish) => {
    setCartItems(prev => {
      const existing = prev.find(i => i.id === dish.id);
      if (existing) {
        return prev.map(i => i.id === dish.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { ...dish, quantity: 1 }];
    });
  };

  const handleUpdateQuantity = (dishId, newQty) => {
    setCartItems(prev => {
      if (newQty <= 0) {
        return prev.filter(i => i.id !== dishId);
      }
      return prev.map(i => i.id === dishId ? { ...i, quantity: newQty } : i);
    });
  };

  const handleClearCart = () => {
    setCartItems([]);
  };

  const handleCustomerLogout = () => {
    localStorage.removeItem('bistro_customer_token');
    setCustomerUser(null);
    setCurrentView('customer');
  };

  const handleStaffLogout = () => {
    localStorage.removeItem('bistro_staff_token');
    localStorage.removeItem('menu_app_admin_token');
    setStaffUser(null);
  };

  const handleStaffLoginSuccess = (token, user) => {
    localStorage.setItem('bistro_staff_token', token);
    localStorage.setItem('menu_app_admin_token', token);
    setStaffUser(user);
    setIsStaffLoginOpen(false);
  };

  // ==========================================
  // 1. KITCHEN CONSOLE PORTAL (Subdomain: kitchen.)
  // ==========================================
  if (portal === 'kitchen') {
    return (
      <div className="min-h-screen bg-stone-950 font-sans text-stone-100">
        <Suspense fallback={<PageFallback />}>
          <KitchenConsole
            staffUser={staffUser}
            onLogout={handleStaffLogout}
            onLoginPrompt={() => setIsStaffLoginOpen(true)}
          />

          {isStaffLoginOpen && (
            <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/80 backdrop-blur-xs flex items-center justify-center p-4">
              <AdminLogin
                onLoginSuccess={handleStaffLoginSuccess}
                onBackToMenu={() => setIsStaffLoginOpen(false)}
              />
            </div>
          )}
        </Suspense>
        <Analytics />
      </div>
    );
  }

  // ==========================================
  // 2. ADMIN CONSOLE PORTAL (Subdomain: admin.)
  // ==========================================
  if (portal === 'admin') {
    return (
      <div className="min-h-screen bg-zinc-950 font-sans text-zinc-100">
        <Suspense fallback={<PageFallback />}>
          <AdminConsole
            adminUser={staffUser && staffUser.role === 'admin' ? staffUser : null}
            onLogout={handleStaffLogout}
            onLoginPrompt={() => setIsStaffLoginOpen(true)}
          />

          {(!staffUser || staffUser.role !== 'admin') && isStaffLoginOpen && (
            <div className="fixed inset-0 z-50 overflow-y-auto bg-black/85 backdrop-blur-xs flex items-center justify-center p-4">
              <AdminLogin
                onLoginSuccess={handleStaffLoginSuccess}
                onBackToMenu={() => setIsStaffLoginOpen(false)}
              />
            </div>
          )}
        </Suspense>
        <Analytics />
      </div>
    );
  }

  // ==========================================
  // 3. PUBLIC CUSTOMER WEBSITE (No staff links)
  // ==========================================
  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col font-sans text-zinc-100 selection:bg-amber-500/30 selection:text-amber-200">
      {/* Skip to Main Content Link for Keyboard Accessibility (WCAG 2.1 AA) */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2.5 focus:bg-amber-400 focus:text-zinc-950 focus:font-bold focus:rounded-xl focus:shadow-2xl focus:outline-none"
      >
        Skip to main content
      </a>

      {/* Customer Navbar */}
      <Navbar
        currentView={currentView}
        setCurrentView={setCurrentView}
        cartItems={cartItems}
        openCartDrawer={() => setIsDrawerOpen(true)}
        customerUser={customerUser}
        onOpenCustomerAuth={() => setIsCustomerAuthOpen(true)}
        onCustomerLogout={handleCustomerLogout}
        activeTable={activeTable}
        onOpenQrModal={() => setIsQrModalOpen(true)}
      />

      {/* Dine-In Active Table Banner */}
      <TableBanner
        activeTable={activeTable}
        onOpenQrModal={() => setIsQrModalOpen(true)}
        onClearTable={handleClearTable}
      />

      {/* Main View Router */}
      <main id="main-content" className="flex-1">
        {currentView === 'customer' && (
          <CustomerMenu
            cartItems={cartItems}
            onAddToCart={handleAddToCart}
            onUpdateQuantity={handleUpdateQuantity}
            onOpenDrawer={() => setIsDrawerOpen(true)}
            orderType={orderType}
            setOrderType={setOrderType}
            activeTable={activeTable}
            onOpenQrModal={() => setIsQrModalOpen(true)}
          />
        )}

        <Suspense fallback={<PageFallback />}>
          {currentView === 'my-orders' && (
            <CustomerOrders
              customerUser={customerUser}
              onOpenAuthModal={() => setIsCustomerAuthOpen(true)}
              onBackToMenu={() => setCurrentView('customer')}
            />
          )}

          {currentView === 'tracker' && (
            <CustomerBookingStatus
              initialReference={trackingReference}
              onBackToMenu={() => setCurrentView('customer')}
            />
          )}

          {currentView === '404' && (
            <NotFoundView onBackToMenu={() => setCurrentView('customer')} />
          )}
        </Suspense>
      </main>

      {/* Customer Checkout Drawer */}
      <BookingDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        cartItems={cartItems}
        onUpdateQuantity={handleUpdateQuantity}
        onClearCart={handleClearCart}
        orderType={orderType}
        activeTable={activeTable}
        customerUser={customerUser}
        onOpenPolicy={(policy) => setActivePolicy(policy)}
        onBookingSuccess={(booking) => {
          setConfirmedBooking(booking);
        }}
      />

      {/* Scannable Mobile QR Modal */}
      <ScanQrModal
        isOpen={isQrModalOpen}
        onClose={() => setIsQrModalOpen(false)}
        activeTable={activeTable}
        onSelectTable={handleSelectTable}
      />

      {/* Order Confirmation Modal */}
      {confirmedBooking && (
        <BookingConfirmationModal
          booking={confirmedBooking}
          onClose={() => setConfirmedBooking(null)}
          onTrackBooking={(ref) => {
            if (customerUser) {
              setCurrentView('my-orders');
            } else {
              setTrackingReference(ref);
              setCurrentView('tracker');
            }
          }}
        />
      )}

      {/* Customer Auth Modal (Sign In / Register) */}
      <CustomerAuthModal
        isOpen={isCustomerAuthOpen}
        onClose={() => setIsCustomerAuthOpen(false)}
        onOpenPolicy={(policy) => setActivePolicy(policy)}
        onAuthSuccess={(user) => {
          setCustomerUser(user);
        }}
      />

      {/* Policy Modal (Privacy, Terms, Refund, Cookie) */}
      <Suspense fallback={null}>
        <PolicyModal
          isOpen={!!activePolicy}
          policyType={activePolicy || 'privacy'}
          onClose={() => setActivePolicy(null)}
        />
      </Suspense>

      {/* Cookie & Storage Consent Banner */}
      <ConsentBanner onOpenPolicy={(policy) => setActivePolicy(policy)} />

      {/* Comprehensive Customer Footer */}
      <footer className="bg-black text-zinc-400 pt-12 pb-8 px-4 border-t border-amber-500/20 text-xs">
        <div className="max-w-7xl mx-auto">
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10 pb-10 border-b border-zinc-800/80">
            
            {/* Column 1: Restaurant Info */}
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                  <UtensilsCrossed className="w-4 h-4" />
                </div>
                <span className="font-serif font-bold text-lg text-white">Bistro Bella</span>
              </div>
              <p className="text-zinc-400 text-xs leading-relaxed">
                Authentic Indian culinary dining and kitchen takeout. Prepared fresh to order with royal spices, rich gravies, and premium ingredients.
              </p>
              <div className="text-xs text-zinc-400 flex items-center gap-1.5 pt-1">
                <ShieldCheck className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                <span>FSSAI Lic. Verified & GST Compliant</span>
              </div>
            </div>

            {/* Column 2: Hours & Service */}
            <div className="space-y-2.5">
              <h4 className="font-serif font-bold text-sm text-amber-300 flex items-center gap-2">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" /> Kitchen Hours
              </h4>
              <p className="text-zinc-300 text-xs">Monday – Sunday</p>
              <p className="text-amber-400/90 font-mono font-bold text-xs">11:30 AM – 11:00 PM IST</p>
              <p className="text-xs text-zinc-400">
                Fresh pickup ready within 15–20 minutes. Dine-in seating available.
              </p>
            </div>

            {/* Column 3: Contact Details (Clickable tel: and mailto:) */}
            <div className="space-y-2.5">
              <h4 className="font-serif font-bold text-sm text-amber-300 flex items-center gap-2">
                <Phone className="w-3.5 h-3.5" /> Direct Contact
              </h4>
              <p className="flex items-center gap-2 text-zinc-300">
                <Phone className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <a href="tel:+919876543210" className="hover:text-amber-300 font-mono transition-colors">
                  +91 98765 43210
                </a>
              </p>
              <p className="flex items-center gap-2 text-zinc-300">
                <Mail className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <a href="mailto:orders@bistrobella.com" className="hover:text-amber-300 transition-colors">
                  orders@bistrobella.com
                </a>
              </p>
              <p className="flex items-start gap-2 text-zinc-400 text-[11px]">
                <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <span>Connaught Place, Central Delhi, New Delhi 110001, India</span>
              </p>
            </div>

            {/* Column 4: Legal & Policies */}
            <div className="space-y-2">
              <h4 className="font-serif font-bold text-sm text-amber-300">Policies & Compliance</h4>
              <ul className="space-y-1.5 text-xs">
                <li>
                  <button
                    type="button"
                    onClick={() => setActivePolicy('privacy')}
                    className="hover:text-amber-300 transition-colors"
                  >
                    Privacy Policy (DPDP Act)
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActivePolicy('terms')}
                    className="hover:text-amber-300 transition-colors"
                  >
                    Terms & Conditions
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActivePolicy('refund')}
                    className="hover:text-amber-300 transition-colors"
                  >
                    Refund & Cancellation Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActivePolicy('cookie')}
                    className="hover:text-amber-300 transition-colors"
                  >
                    Cookie & Storage Notice
                  </button>
                </li>
              </ul>
            </div>

          </div>

          {/* Bottom Bar with Dynamic Year */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-zinc-500">
            <p>© {new Date().getFullYear()} Bistro Bella Artisanal Kitchen. All rights reserved.</p>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setCurrentView('customer')}
                className="hover:text-amber-300 transition-colors"
              >
                Menu & Ordering
              </button>
              <span>•</span>
              <button
                type="button"
                onClick={() => {
                  if (customerUser) {
                    setCurrentView('my-orders');
                  } else {
                    setCurrentView('tracker');
                  }
                }}
                className="hover:text-amber-300 transition-colors"
              >
                Track Live Order
              </button>
            </div>
          </div>

        </div>
      </footer>

      <Analytics />
    </div>
  );
}
