import React from 'react';
import { UtensilsCrossed, Sparkles, X, QrCode } from 'lucide-react';

export default function TableBanner({ activeTable, onOpenQrModal, onClearTable }) {
  if (!activeTable) return null;

  return (
    <div className="bg-gradient-to-r from-amber-950/70 via-zinc-950 to-amber-950/70 border-b border-amber-500/30 text-zinc-100 py-2.5 px-4 sticky top-20 z-30 shadow-md">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
        
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-r from-amber-400 to-yellow-500 text-zinc-950 flex items-center justify-center font-black text-xs shadow-md shadow-amber-500/20">
            <UtensilsCrossed className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-amber-300 font-sans tracking-wide">
                DINING AT TABLE #{activeTable}
              </span>
              <span className="px-2 py-0.2 bg-amber-500/20 text-amber-300 rounded-full text-[10px] font-bold border border-amber-500/40 hidden sm:inline-flex items-center gap-1">
                <Sparkles className="w-2.5 h-2.5" /> Contactless Table QR
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 hidden md:block">
              Your selections are locked to Table #{activeTable}. Kitchen staff and waitstaff will serve dishes directly to your table.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <button
            type="button"
            onClick={onOpenQrModal}
            className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-amber-500/30 text-amber-300 text-[11px] font-bold flex items-center gap-1.5 transition-colors"
            title="View or share Table QR code"
          >
            <QrCode className="w-3 h-3" />
            <span>Table QR</span>
          </button>

          <button
            type="button"
            onClick={onClearTable}
            className="px-2.5 py-1 rounded-lg bg-zinc-900/80 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 border border-zinc-800 text-[11px] font-semibold flex items-center gap-1 transition-colors"
            title="Switch from Dine-In to Takeaway / Counter Pickup"
          >
            <X className="w-3 h-3" />
            <span>Clear Table</span>
          </button>
        </div>

      </div>
    </div>
  );
}
