import React from 'react';
import { Plus, Minus, ShoppingBag } from 'lucide-react';

export default function DishCard({ dish, quantityInCart, onAddToCart, onUpdateQuantity, priority = false }) {
  const isAvailable = dish.is_available;

  return (
    <article className={`group bg-zinc-900/90 rounded-3xl overflow-hidden border transition-all duration-300 flex flex-col justify-between ${
      isAvailable 
        ? 'border-zinc-800/90 shadow-md hover:shadow-2xl hover:shadow-amber-500/15 hover:border-amber-500/50 hover:-translate-y-1' 
        : 'border-zinc-850 bg-zinc-950/60 opacity-50'
    }`}>
      {/* Dish Image */}
      <div className="relative h-52 w-full overflow-hidden bg-zinc-950">
        <img
          src={dish.image_url || 'https://images.unsplash.com/photo-1546549032-9571cd6b27df?auto=format&fit=crop&w=800&q=80'}
          alt={dish.name}
          width="400"
          height="208"
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
          className={`w-full h-full object-cover transition-transform duration-500 ${
            isAvailable ? 'group-hover:scale-105' : 'grayscale'
          }`}
          onError={(e) => {
            e.target.onerror = null;
            e.target.src = 'https://images.unsplash.com/photo-1546549032-9571cd6b27df?auto=format&fit=crop&w=800&q=80';
          }}
        />
        
        {/* Category Pill */}
        <div className="absolute top-3 left-3">
          <span className="px-3 py-1 rounded-full text-xs font-bold tracking-wide bg-black/85 backdrop-blur text-amber-300 border border-amber-500/30 shadow-md">
            {dish.category || 'Mains'}
          </span>
        </div>

        {/* Unavailable overlay if not available */}
        {!isAvailable && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
            <span className="px-3.5 py-1.5 rounded-xl bg-zinc-900 text-zinc-300 text-xs font-bold uppercase tracking-wider border border-zinc-700">
              Sold Out / Unavailable
            </span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-3 mb-2">
            <h3 className="font-serif text-lg font-bold text-zinc-100 group-hover:text-amber-300 transition-colors">
              {dish.name}
            </h3>
            <span className="text-lg font-black text-amber-400 shrink-0 font-mono">
              ₹{Number(dish.price).toFixed(2)}
            </span>
          </div>

          <p className="text-zinc-300 text-xs sm:text-sm line-clamp-2 leading-relaxed">
            {dish.description}
          </p>
        </div>

        {/* Action Bottom Bar */}
        <div className="mt-5 pt-4 border-t border-zinc-800/80 flex items-center justify-between">
          <span className="text-xs text-zinc-400 font-medium flex items-center gap-1.5">
            {isAvailable ? (
              <>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true"></span>
                Fresh to order
              </>
            ) : (
              <>
                <span className="w-2 h-2 rounded-full bg-zinc-500" aria-hidden="true"></span>
                Sold out
              </>
            )}
          </span>

          {isAvailable && (
            <div>
              {quantityInCart > 0 ? (
                <div className="flex items-center gap-1.5 bg-black border border-amber-500/40 rounded-xl p-1 shadow-xs">
                  <button
                    type="button"
                    onClick={() => onUpdateQuantity(dish.id, quantityInCart - 1)}
                    className="w-8 h-8 sm:w-7 sm:h-7 flex items-center justify-center rounded-lg bg-zinc-800 text-zinc-200 hover:bg-zinc-700 transition-colors focus-visible:ring-2 focus-visible:ring-amber-400 touch-manipulation"
                    title={`Decrease quantity of ${dish.name}`}
                    aria-label={`Decrease quantity of ${dish.name}`}
                  >
                    <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <span className="w-6 text-center text-xs font-black text-amber-300 font-mono" aria-label={`Quantity: ${quantityInCart}`}>
                    {quantityInCart}
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdateQuantity(dish.id, quantityInCart + 1)}
                    className="w-8 h-8 sm:w-7 sm:h-7 flex items-center justify-center rounded-lg bg-gradient-to-r from-amber-400 to-yellow-500 text-zinc-950 hover:from-amber-300 hover:to-yellow-400 font-bold transition-colors shadow-xs focus-visible:ring-2 focus-visible:ring-amber-400 touch-manipulation"
                    title={`Increase quantity of ${dish.name}`}
                    aria-label={`Increase quantity of ${dish.name}`}
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onAddToCart(dish)}
                  className="px-4 py-2.5 min-h-[42px] rounded-xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 hover:from-amber-300 hover:to-yellow-400 text-zinc-950 text-xs font-black transition-all flex items-center gap-2 shadow-md shadow-amber-500/20 active:scale-95 focus-visible:ring-2 focus-visible:ring-amber-400 touch-manipulation"
                  aria-label={`Add ${dish.name} to order for ₹${Number(dish.price).toFixed(2)}`}
                >
                  <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add to Order</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
