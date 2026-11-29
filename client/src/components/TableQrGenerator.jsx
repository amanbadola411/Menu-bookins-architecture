import React, { useState, useEffect } from 'react';
import { QrCode, Printer, Download, ExternalLink, RefreshCw, Sparkles, Utensils, Check, Copy } from 'lucide-react';
import QRCode from 'qrcode';
import { api } from '../api';

export default function TableQrGenerator() {
  const [tableCount, setTableCount] = useState(12);
  const [baseUrl, setBaseUrl] = useState('');
  const [qrCodes, setQrCodes] = useState({});
  const [loading, setLoading] = useState(true);
  const [copiedTable, setCopiedTable] = useState(null);

  // Load server LAN IP / mobile base URL
  useEffect(() => {
    api.getNetworkInfo()
      .then(res => {
        if (res && res.mobileBaseUrl) {
          setBaseUrl(res.mobileBaseUrl);
        } else {
          setBaseUrl(window.location.origin);
        }
      })
      .catch(() => {
        setBaseUrl(window.location.origin);
      });
  }, []);

  // Generate QR codes for all tables whenever baseUrl or tableCount changes
  useEffect(() => {
    if (!baseUrl) return;
    setLoading(true);

    const generated = {};
    const promises = [];

    for (let i = 1; i <= tableCount; i++) {
      const tableUrl = `${baseUrl}/?table=${i}`;
      const p = QRCode.toDataURL(tableUrl, {
        width: 340,
        margin: 2,
        errorCorrectionLevel: 'H',
        color: {
          dark: '#09090b',
          light: '#ffffff'
        }
      }).then(url => {
        generated[i] = { url, target: tableUrl };
      });
      promises.push(p);
    }

    Promise.all(promises)
      .then(() => {
        setQrCodes(generated);
        setLoading(false);
      })
      .catch(err => {
        console.error('Batch QR code generation failed:', err);
        setLoading(false);
      });
  }, [baseUrl, tableCount]);

  const handlePrintAll = () => {
    window.print();
  };

  const handleDownloadSingle = (tableNum) => {
    const entry = qrCodes[tableNum];
    if (!entry) return;
    const link = document.createElement('a');
    link.href = entry.url;
    link.download = `BistroBella_Table_${tableNum}_QR.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopyLink = async (tableNum) => {
    const entry = qrCodes[tableNum];
    if (!entry) return;
    try {
      await navigator.clipboard.writeText(entry.target);
      setCopiedTable(tableNum);
      setTimeout(() => setCopiedTable(null), 2000);
    } catch (e) {
      console.warn('Copy failed:', e);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Screen Controls Header (Hidden during physical print) */}
      <div className="print:hidden bg-zinc-900/90 rounded-3xl p-6 border border-zinc-800 shadow-xl shadow-black/20 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
                <QrCode className="w-5 h-5" />
              </span>
              <h2 className="font-serif text-2xl font-bold text-white tracking-tight">
                Table QR Cards & Table Tent Generator
              </h2>
            </div>
            <p className="text-xs text-zinc-400 max-w-2xl leading-relaxed">
              Place these scannable QR stands on your dining tables. Diners scan with any mobile camera to view the menu, select dishes, and order directly to their table with live kitchen tracking.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handlePrintAll}
              disabled={loading}
              className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-zinc-950 font-black text-xs flex items-center gap-2 shadow-lg shadow-amber-500/20 transition-all active:scale-95 disabled:opacity-50"
            >
              <Printer className="w-4 h-4" />
              <span>Print All Table Stands</span>
            </button>
          </div>
        </div>

        {/* Configuration Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-3 border-t border-zinc-800 text-xs">
          <div>
            <label className="block text-zinc-400 font-semibold mb-1">
              Network Base URL (Resolved for Mobile Wi-Fi):
            </label>
            <input
              type="text"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="e.g. http://192.168.1.100:5000"
              className="w-full px-3 py-1.5 rounded-xl bg-zinc-950 border border-zinc-700 text-amber-300 font-mono text-xs focus:ring-1 focus:ring-amber-400 outline-none"
            />
            <span className="text-[10px] text-zinc-500 mt-0.5 block">
              Auto-detected your local IP so mobile devices on the same Wi-Fi can connect.
            </span>
          </div>

          <div>
            <label className="block text-zinc-400 font-semibold mb-1">
              Number of Dining Tables:
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="1"
                max="50"
                value={tableCount}
                onChange={(e) => setTableCount(Math.max(1, Math.min(50, parseInt(e.target.value) || 1)))}
                className="w-24 px-3 py-1.5 rounded-xl bg-zinc-950 border border-zinc-700 text-white font-mono text-xs focus:ring-1 focus:ring-amber-400 outline-none"
              />
              <span className="text-xs text-zinc-400">tables (1 to 50)</span>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end pb-1 text-zinc-400">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span className="text-xs">Level H Error Correction (scans in low restaurant lighting).</span>
          </div>
        </div>
      </div>

      {/* Table Cards Grid (Screen Mode) */}
      <div className="print:hidden">
        {loading ? (
          <div className="py-20 text-center text-zinc-400 text-sm">
            <RefreshCw className="w-8 h-8 animate-spin text-amber-400 mx-auto mb-3" />
            <p>Rendering scannable table QR cards...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: tableCount }, (_, i) => i + 1).map((tableNum) => {
              const entry = qrCodes[tableNum];
              if (!entry) return null;

              return (
                <div
                  key={tableNum}
                  className="bg-zinc-900/90 rounded-3xl p-5 border border-zinc-800 hover:border-amber-500/40 shadow-xl shadow-black/20 flex flex-col justify-between space-y-3.5 transition-all group"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-serif font-black text-amber-400 text-lg tracking-wider">
                      TABLE #{tableNum}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[10px] font-bold">
                      Dine-In
                    </span>
                  </div>

                  {/* QR Image Box */}
                  <div className="p-3 bg-white rounded-2xl flex items-center justify-center border-2 border-amber-500/30 shadow-md group-hover:scale-[1.02] transition-transform">
                    <img
                      src={entry.url}
                      alt={`QR code for Table ${tableNum}`}
                      className="w-44 h-44 block"
                    />
                  </div>

                  <div className="font-mono text-[10px] text-zinc-400 bg-zinc-950 p-2 rounded-xl border border-zinc-800/80 truncate text-center select-all">
                    {entry.target}
                  </div>

                  {/* Actions */}
                  <div className="grid grid-cols-3 gap-1.5 pt-1 text-xs">
                    <button
                      type="button"
                      onClick={() => handleCopyLink(tableNum)}
                      className="py-1.5 px-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold flex items-center justify-center gap-1 transition-colors border border-zinc-700"
                      title="Copy URL"
                    >
                      {copiedTable === tableNum ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-amber-400" />}
                      <span className="text-[11px]">{copiedTable === tableNum ? 'Copied' : 'Copy'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDownloadSingle(tableNum)}
                      className="py-1.5 px-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold flex items-center justify-center gap-1 transition-colors border border-zinc-700"
                      title="Download PNG image"
                    >
                      <Download className="w-3.5 h-3.5 text-amber-400" />
                      <span className="text-[11px]">PNG</span>
                    </button>

                    <a
                      href={entry.target}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-1.5 px-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold flex items-center justify-center gap-1 transition-colors border border-zinc-700"
                      title="Test live link"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-amber-400" />
                      <span className="text-[11px]">Test</span>
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* PRINT-ONLY VIEW: Royal Black & Gold Printable Table Tent Cards */}
      <div className="hidden print:block text-black bg-white">
        <style dangerouslySetInnerHTML={{ __html: `
          @media print {
            body { background: white !important; color: black !important; }
            .print\\:break-after-page { page-break-after: always; break-after: page; }
            @page { size: A5 landscape; margin: 10mm; }
          }
        ` }} />

        {Array.from({ length: tableCount }, (_, i) => i + 1).map((tableNum) => {
          const entry = qrCodes[tableNum];
          if (!entry) return null;

          return (
            <div
              key={tableNum}
              className="print:break-after-page min-h-[90vh] flex flex-col items-center justify-center p-8 border-4 border-amber-600 rounded-3xl m-4 bg-zinc-950 text-white relative shadow-none"
              style={{ borderColor: '#d97706', backgroundColor: '#09090b', color: '#f4f4f5' }}
            >
              {/* Inner Decorative Golden Inset Border */}
              <div
                className="absolute inset-3 border border-amber-400/60 rounded-2xl pointer-events-none"
                style={{ borderColor: '#f59e0b' }}
              />

              <div className="text-center space-y-2 z-10 max-w-md">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-500/20 border border-amber-400 flex items-center justify-center text-amber-300 font-serif font-black text-xl mb-2">
                  BB
                </div>
                
                <h1 className="font-serif text-3xl font-black text-amber-300 tracking-wider">
                  BISTRO BELLA
                </h1>
                
                <p className="text-xs uppercase tracking-widest text-amber-200/80 font-semibold font-sans">
                  Artisanal Royal Indian Kitchen & Dining
                </p>

                <div className="my-4 py-2 px-6 bg-gradient-to-r from-amber-500/10 via-amber-500/25 to-amber-500/10 border-y border-amber-500/40 rounded-xl">
                  <span className="font-serif text-3xl font-black text-amber-300 tracking-widest block">
                    TABLE #{tableNum}
                  </span>
                </div>

                {/* High Contrast QR Code for Instant Camera Acquisition */}
                <div className="p-4 bg-white rounded-2xl inline-block shadow-2xl border-4 border-amber-500 my-2">
                  <img
                    src={entry.url}
                    alt={`Scan QR Code for Table ${tableNum}`}
                    className="w-56 h-56 block mx-auto"
                  />
                </div>

                <div className="space-y-1 pt-2">
                  <h3 className="font-bold text-sm text-white uppercase tracking-wider">
                    SCAN TO BROWSE & ORDER
                  </h3>
                  <p className="text-xs text-zinc-300 max-w-sm mx-auto leading-relaxed">
                    Point your smartphone camera at this code. Browse our authentic dishes, order directly to Table #{tableNum}, and track preparation live.
                  </p>
                  <p className="text-[10px] text-amber-400 font-mono pt-1">
                    No App Download Required • Contactless & Fast
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
}
