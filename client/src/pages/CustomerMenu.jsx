import React, { useState, useEffect } from 'react';
import { Search, Sparkles, Utensils, ShoppingBag, Clock, ShieldCheck, Flame, QrCode } from 'lucide-react';
import DishCard from '../components/DishCard';
import { api } from '../api';

const CATEGORIES = ['All', 'Starters', 'Main Courses', "Chef's Specials", 'Desserts', 'Beverages'];

export default function CustomerMenu({
  cartItems,
  onAddToCart,
  onUpdateQuantity,
  onOpenDrawer,
  orderType = 'pickup',
  setOrderType,
  activeTable = null,
  onOpenQrModal
}) {
  const [dishes, setDishes] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDishes();
  }, [selectedCategory]);

  const fetchDishes = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getDishes(selectedCategory);
      if (data.success) {
        setDishes(data.dishes);
      }
    } catch (err) {
      console.error('Error fetching menu:', err);
      setError('Unable to load menu dishes. Please try again shortly.');
    } finally {
      setLoading(false);
    }
  };

  const filteredDishes = dishes.filter(dish => {
    const matchesSearch =
      dish.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (dish.description && dish.description.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesSearch;
  });

  const getCartQuantity = (dishId) => {
    const item = cartItems.find(i => i.id === dishId);
    return item ? item.quantity : 0;
  };

  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalCartAmount = cartItems.reduce((sum, item) => sum + (Number(item.price) * item.quantity), 0);

  return (
    <div className="min-h-screen bg-zinc-950 pb-32 text-zinc-100">
      
      {/* Hero Section */}
      <section className="relative bg-gradient-to-b from-black via-zinc-950 to-zinc-900 text-zinc-100 pt-14 pb-20 px-4 sm:px-6 lg:px-8 border-b border-amber-500/20 overflow-hidden">
        {/* Decorative golden ambient glows */}
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-yellow-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-4xl mx-auto text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-zinc-900/90 border border-amber-500/40 text-amber-300 text-xs font-bold uppercase tracking-wider mb-5 shadow-lg shadow-amber-950/40">
            <Flame className="w-3.5 h-3.5 text-amber-400 fill-amber-400" /> Direct Kitchen Online Ordering
          </div>

          <h1 className="font-serif text-4xl sm:text-6xl font-extrabold tracking-tight text-white mb-4 leading-tight">
            Order Fresh Artisanal Cuisine Directly to You
          </h1>

          <p className="text-base sm:text-lg text-zinc-300 max-w-2xl mx-auto font-light leading-relaxed mb-8">
            Explore our handcrafted seasonal menu, customize your order, and receive it fresh from the stove. Pickup and dine-in ready in minutes.
          </p>

          {/* Quick Order Mode Selector (Takeaway Pickup & Dine-In) */}
          <div 
            className="inline-flex p-1.5 bg-zinc-900/90 backdrop-blur border border-amber-500/30 rounded-2xl shadow-2xl max-w-sm w-full justify-between"
            role="group"
            aria-label="Order fulfillment mode"
          >
            <button
              type="button"
              onClick={() => setOrderType('pickup')}
              aria-pressed={orderType === 'pickup'}
              className={`flex-1 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                orderType === 'pickup'
                  ? 'bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 text-zinc-950 shadow-md shadow-amber-500/25'
                  : 'text-zinc-400 hover:text-amber-200'
              }`}
            >
              <Clock className="w-4 h-4" aria-hidden="true" />
              <span>Takeaway / Pickup</span>
            </button>
            <button
              type="button"
              onClick={() => setOrderType('dine_in')}
              aria-pressed={orderType === 'dine_in'}
              className={`flex-1 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                orderType === 'dine_in'
                  ? 'bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 text-zinc-950 shadow-md shadow-amber-500/25'
                  : 'text-zinc-400 hover:text-amber-200'
              }`}
            >
              <Utensils className="w-4 h-4" aria-hidden="true" />
              <span>Dine-In Table</span>
            </button>
          </div>

          {/* Quick Action: Open Scannable QR Modal */}
          {onOpenQrModal && (
            <div className="pt-1">
              <button
                type="button"
                onClick={onOpenQrModal}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-zinc-950/80 hover:bg-zinc-900 border border-amber-500/40 text-amber-300 text-xs font-bold transition-all shadow-md shadow-amber-500/10 hover:border-amber-400"
              >
                <QrCode className="w-3.5 h-3.5 text-amber-400" />
                <span>{activeTable ? `Dining Table #${activeTable} • View QR` : 'Scan on Mobile / Table QR'}</span>
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Menu Filter & Search Bar */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-20">
        <div className="bg-zinc-900/95 backdrop-blur rounded-3xl shadow-2xl shadow-black/80 border border-amber-500/30 p-4 sm:p-5 flex flex-col md:flex-row gap-4 items-center justify-between">
          
          {/* Category Chips */}
          <div 
            className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-2 md:pb-0 scrollbar-none"
            role="region"
            aria-label="Filter menu by cuisine course"
          >
            {CATEGORIES.map(category => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                aria-pressed={selectedCategory === category}
                className={`px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
                  selectedCategory === category
                    ? 'bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 text-zinc-950 shadow-md shadow-amber-500/25'
                    : 'bg-zinc-800/80 hover:bg-zinc-800 text-zinc-300 hover:text-amber-300 border border-zinc-700/60'
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-80">
            <label htmlFor="menu-search-input" className="sr-only">
              Search dishes and ingredients
            </label>
            <Search className="w-4 h-4 text-amber-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              id="menu-search-input"
              type="text"
              placeholder="Search dishes, ingredients..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-sm rounded-2xl border border-zinc-700 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-400 bg-zinc-950 text-zinc-100 placeholder-zinc-500"
            />
          </div>

        </div>
      </section>

      {/* Menu Dish Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
        
        {/* Section Heading */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-white flex items-center gap-2">
              <span className="w-2 h-6 bg-gradient-to-b from-amber-400 to-yellow-600 rounded-full inline-block"></span>
              {selectedCategory === 'All' ? 'Full Restaurant Menu' : selectedCategory}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 mt-1">
              Select dishes below to customize and place your order directly.
            </p>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="py-20 text-center">
            <div className="inline-block w-8 h-8 border-3 border-amber-500 border-t-transparent rounded-full animate-spin mb-3"></div>
            <p className="text-sm text-amber-200/70">Loading chef's fresh menu...</p>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="py-12 px-6 text-center bg-rose-950/50 border border-rose-800 rounded-3xl max-w-lg mx-auto text-rose-200">
            <p className="font-semibold mb-2">{error}</p>
            <button
              onClick={fetchDishes}
              className="px-4 py-2 text-xs font-semibold bg-rose-600 text-white rounded-xl hover:bg-rose-700"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && filteredDishes.length === 0 && (
          <div className="py-16 text-center bg-zinc-900 rounded-3xl border border-zinc-800 p-8 max-w-md mx-auto text-zinc-400">
            <Utensils className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
            <h3 className="font-serif text-lg font-bold text-zinc-200">No dishes match your search</h3>
            <p className="text-xs text-zinc-500 mt-1">Try switching categories or clearing your search term.</p>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="mt-4 px-4 py-2 text-xs font-semibold bg-amber-500 text-zinc-950 rounded-xl hover:bg-amber-400"
              >
                Clear Search
              </button>
            )}
          </div>
        )}

        {/* Dish Grid */}
        {!loading && !error && filteredDishes.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredDishes.map((dish, index) => (
              <DishCard
                key={dish.id}
                dish={dish}
                priority={index < 4}
                quantityInCart={getCartQuantity(dish.id)}
                onAddToCart={onAddToCart}
                onUpdateQuantity={onUpdateQuantity}
              />
            ))}
          </div>
        )}

      </section>

      {/* Floating Bottom Sticky Bar when items are selected */}
      {totalCartCount > 0 && (
        <div className="fixed bottom-6 inset-x-0 z-30 flex justify-center px-4 animate-in slide-in-from-bottom-6 duration-300">
          <div className="bg-black/95 backdrop-blur text-zinc-100 rounded-2xl shadow-2xl border border-amber-500/40 p-3 sm:p-4 max-w-xl w-full flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-yellow-500 text-zinc-950 flex items-center justify-center font-black text-sm shadow-md shadow-amber-500/20">
                {totalCartCount}
              </div>
              <div>
                <p className="text-xs font-semibold text-zinc-300">
                  {totalCartCount} {totalCartCount === 1 ? 'item' : 'items'} in your order
                </p>
                <p className="text-sm font-bold text-amber-400">
                  Total: ₹{totalCartAmount.toFixed(2)}
                </p>
              </div>
            </div>

            <button
              onClick={onOpenDrawer}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 hover:from-amber-300 hover:to-yellow-400 text-zinc-950 font-black text-xs sm:text-sm transition-all shadow-lg shadow-amber-500/30 active:scale-95 flex items-center gap-2"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Review & Checkout</span>
            </button>
          </div>
        </div>
      )}

    </div>
  );
}