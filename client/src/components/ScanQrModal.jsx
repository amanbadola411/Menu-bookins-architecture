import React, { useState, useEffect } from 'react';
import { QrCode, X, Copy, Check, Download, ExternalLink, Sparkles, Smartphone, UtensilsCrossed } from 'lucide-react';
import QRCode from 'qrcode';
import { api } from '../api';

export default function ScanQrModal({ isOpen, onClose, activeTable, onSelectTable }) {
  const [selectedTable, setSelectedTable] = useState(activeTable || '1');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [mobileBaseUrl, setMobileBaseUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  // Fetch true LAN/Wi-Fi IP for phone connectivity
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    api.getNetworkInfo()
      .then(res => {
        if (!isMounted) return;
        if (res && res.mobileBaseUrl) {
          setMobileBaseUrl(res.mobileBaseUrl);
        } else {
          setMobileBaseUrl(window.location.origin);
        }
      })
      .catch(() => {
        if (isMounted) setMobileBaseUrl(window.location.origin);
      });

    return () => { isMounted = false; };
  }, [isOpen]);

  // Sync selectedTable with activeTable when modal opens
  useEffect(() => {
    if (activeTable) {
      setSelectedTable(activeTable);
    }
  }, [activeTable, isOpen]);

  // Generate QR code data URL whenever base URL or table selection changes
  const targetUrl = selectedTable === 'none'
    ? (mobileBaseUrl || window.location.origin)
    : `${mobileBaseUrl || window.location.origin}/?table=${encodeURIComponent(selectedTable)}`;

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);

    QRCode.toDataURL(targetUrl, {
      width: 320,
      margin: 2,
      errorCorrectionLevel: 'H',
      color: {
        dark: '#09090b', // High-contrast black for rapid camera acquisition
        light: '#ffffff'
      }
    })
      .then(url => {
        setQrDataUrl(url);
        setLoading(false);
      })
      .catch(err => {
        console.error('QR code generation error:', err);
        setLoading(false);
      });
  }, [targetUrl, isOpen]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(targetUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (err) {
      console.warn('Clipboard write failed:', err);
    }
  };

  const handleDownload = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `BistroBella_Table_${selectedTable}_QR.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleApplyToCurrentDevice = () => {
    if (onSelectTable) {
      onSelectTable(selectedTable === 'none' ? null : selectedTable);
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn"
    >
      <div className="relative w-full max-w-md bg-zinc-900 border border-amber-500/40 rounded-3xl p-6 sm:p-7 shadow-2xl shadow-amber-500/10 text-zinc-100 space-y-5">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="Close QR modal"
          className="absolute top-4 right-4 p-2 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-full transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center space-y-1">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 mb-2 shadow-inner">
            <QrCode className="w-6 h-6" />
          </div>
          <h2 id="qr-modal-title" className="font-serif text-2xl font-bold text-white tracking-tight">
            Scan to Order on Phone
          </h2>
          <p className="text-xs text-zinc-400 max-w-xs mx-auto">
            Point any smartphone camera at this QR code to browse our menu & place contactless dine-in orders.
          </p>
        </div>

        {/* Table Selector */}
        <div className="bg-zinc-950/80 p-3.5 rounded-2xl border border-zinc-800 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-300">
            <span className="flex items-center gap-1.5 text-amber-300">
              <UtensilsCrossed className="w-3.5 h-3.5" />
              Dining Table Number:
            </span>
            <span className="text-[11px] text-zinc-500">
              {selectedTable === 'none' ? 'General Menu' : `Table #${selectedTable}`}
            </span>
          </div>

          <div className="grid grid-cols-5 gap-1.5 pt-1">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setSelectedTable(num)}
                className={`py-1.5 px-2 rounded-xl text-xs font-bold transition-all ${
                  selectedTable === num
                    ? 'bg-amber-400 text-zinc-950 font-black shadow-md shadow-amber-400/20 scale-105'
                    : 'bg-zinc-800/80 text-zinc-300 hover:bg-zinc-700 hover:text-white'
                }`}
              >
                T-{num}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between pt-1 text-[11px]">
            <button
              type="button"
              onClick={() => setSelectedTable('none')}
              className={`text-xs px-2.5 py-1 rounded-lg border transition-colors ${
                selectedTable === 'none'
                  ? 'border-amber-400 text-amber-300 bg-amber-500/10 font-bold'
                  : 'border-zinc-800 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              General (No Table)
            </button>
            <span className="text-zinc-500 text-[10px]">Or enter table in URL (?table=X)</span>
          </div>
        </div>

        {/* QR Code Card */}
        <div className="flex flex-col items-center justify-center p-4 bg-zinc-950 rounded-2xl border border-amber-500/30 shadow-inner">
          <div className="p-3 bg-white rounded-2xl shadow-lg border-2 border-amber-400/40 relative">
            {loading ? (
              <div className="w-52 h-52 flex items-center justify-center text-zinc-600">
                <span className="text-xs font-mono animate-pulse">Generating QR...</span>
              </div>
            ) : (
              <img
                src={qrDataUrl}
                alt={`Scannable QR code for Table ${selectedTable}`}
                className="w-52 h-52 block rounded-lg"
              />
            )}
            
            {/* Center Royal Crest Badge */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 bg-zinc-950 border-2 border-amber-400 rounded-full flex items-center justify-center shadow-md">
              <span className="text-[10px] font-black text-amber-400 font-serif">BB</span>
            </div>
          </div>

          {/* Table Indicator Badge */}
          <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>{selectedTable === 'none' ? 'Bistro Bella Digital Menu' : `Table #${selectedTable} Contactless Stand`}</span>
          </div>
        </div>

        {/* Scanned URL & Quick Actions */}
        <div className="space-y-2 text-xs">
          <div className="p-2.5 bg-zinc-950/80 rounded-xl border border-zinc-800 font-mono text-[11px] text-zinc-300 truncate text-center select-all">
            {targetUrl}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={handleCopy}
              className="py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors border border-zinc-700"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-amber-400" />}
              <span>{copied ? 'Copied URL!' : 'Copy Link'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors border border-zinc-700"
            >
              <Download className="w-4 h-4 text-amber-400" />
              <span>Download PNG</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleApplyToCurrentDevice}
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-zinc-950 font-extrabold text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition-all active:scale-95"
          >
            <Smartphone className="w-4 h-4 text-zinc-950" />
            <span>Apply Table #{selectedTable} to This Screen</span>
          </button>
        </div>

      </div>
    </div>
  );
}
