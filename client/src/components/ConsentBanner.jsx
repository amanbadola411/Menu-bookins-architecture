import React, { useState, useEffect } from 'react';
import { Cookie, Check, Shield } from 'lucide-react';

export default function ConsentBanner({ onOpenPolicy }) {
  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    const choice = localStorage.getItem('bistro_consent_choice');
    if (!choice) {
      setShowBanner(true);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem('bistro_consent_choice', 'accepted');
    setShowBanner(false);
  };

  const handleEssentialOnly = () => {
    localStorage.setItem('bistro_consent_choice', 'essential_only');
    setShowBanner(false);
  };

  if (!showBanner) return null;

  return (
    <aside 
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-40 bg-zinc-900/95 backdrop-blur-md border border-amber-500/30 rounded-2xl p-4 shadow-2xl shadow-black/80 text-zinc-200 animate-in slide-in-from-bottom duration-300"
      aria-label="Storage and privacy preferences"
    >
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0 mt-0.5" aria-hidden="true">
          <Cookie className="w-4 h-4" />
        </div>
        <div className="flex-1 text-xs leading-relaxed">
          <p className="font-bold text-white mb-0.5">Privacy & Storage Notice</p>
          <p className="text-zinc-400 text-[11px]">
            We use essential local storage strictly for your active cart and sign-in session. We do not use third-party ad tracking.{' '}
            <button
              type="button"
              onClick={() => onOpenPolicy('cookie')}
              className="text-amber-400 underline hover:text-amber-300 font-medium"
            >
              Learn more
            </button>
            .
          </p>

          <div className="flex items-center gap-2 mt-3">
            <button
              type="button"
              onClick={handleAccept}
              className="flex-1 py-1.5 px-3 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 text-zinc-950 font-bold text-xs shadow-md shadow-amber-500/20 hover:from-amber-300 hover:to-amber-400 transition-all"
            >
              Accept All
            </button>
            <button
              type="button"
              onClick={handleEssentialOnly}
              className="py-1.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold border border-zinc-700 transition-colors"
            >
              Essential Only
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
