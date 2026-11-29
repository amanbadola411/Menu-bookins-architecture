import React from 'react';
import { UtensilsCrossed, ArrowLeft, Home } from 'lucide-react';

export default function NotFoundView({ onBackToMenu }) {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16 text-center text-zinc-100">
      <div className="max-w-md w-full bg-zinc-900/90 rounded-3xl border border-amber-500/30 p-8 shadow-2xl shadow-black/80 animate-in zoom-in-95 duration-200">
        <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-amber-400 via-yellow-500 to-amber-600 text-zinc-950 flex items-center justify-center mx-auto mb-5 shadow-lg shadow-amber-500/20" aria-hidden="true">
          <UtensilsCrossed className="w-8 h-8" />
        </div>

        <span className="text-xs font-mono font-bold uppercase tracking-widest text-amber-400 bg-amber-500/10 border border-amber-500/30 px-3 py-1 rounded-full inline-block mb-3">
          Error 404
        </span>

        <h1 className="font-serif text-3xl font-extrabold text-white mb-2">
          Page Not Found
        </h1>

        <p className="text-zinc-400 text-xs sm:text-sm leading-relaxed mb-6">
          The culinary page, receipt, or view you are searching for does not exist or has been relocated.
        </p>

        <button
          type="button"
          onClick={onBackToMenu}
          className="w-full py-3 px-5 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-zinc-950 font-black text-sm transition-all shadow-lg shadow-amber-500/25 active:scale-98 flex items-center justify-center gap-2"
        >
          <Home className="w-4 h-4" aria-hidden="true" />
          <span>Return to Restaurant Menu</span>
        </button>
      </div>
    </div>
  );
}
