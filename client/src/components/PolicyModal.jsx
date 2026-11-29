import React, { useEffect } from 'react';
import { X, Shield, FileText, RefreshCw, Cookie } from 'lucide-react';

export default function PolicyModal({ isOpen, onClose, policyType = 'privacy' }) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 overflow-y-auto bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="policy-dialog-title"
    >
      <div className="bg-zinc-900 rounded-3xl max-w-2xl w-full border border-amber-500/30 shadow-2xl overflow-hidden flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="p-6 bg-black border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-amber-300 flex items-center justify-center font-bold" aria-hidden="true">
              {policyType === 'privacy' && <Shield className="w-5 h-5 text-amber-400" />}
              {policyType === 'terms' && <FileText className="w-5 h-5 text-amber-400" />}
              {policyType === 'refund' && <RefreshCw className="w-5 h-5 text-amber-400" />}
              {policyType === 'cookie' && <Cookie className="w-5 h-5 text-amber-400" />}
            </div>
            <div>
              <h2 id="policy-dialog-title" className="font-serif font-bold text-xl text-white">
                {policyType === 'privacy' && 'Privacy Policy'}
                {policyType === 'terms' && 'Terms & Conditions'}
                {policyType === 'refund' && 'Refund & Cancellation Policy'}
                {policyType === 'cookie' && 'Cookie & Storage Policy'}
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">Bistro Bella Artisanal Kitchen & Dining</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close policy dialog"
            className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-zinc-300 text-xs sm:text-sm leading-relaxed">
          
          {/* PRIVACY POLICY */}
          {policyType === 'privacy' && (
            <>
              <p className="text-zinc-400 text-xs">
                Last updated: <strong>November 2026</strong>. Compliant with India's Digital Personal Data Protection (DPDP) Act 2023 and global data protection standards.
              </p>

              <div>
                <h3 className="font-serif font-bold text-base text-amber-300 mb-1.5">1. Information We Collect</h3>
                <p>When you place an order or register on Bistro Bella, we collect:</p>
                <ul className="list-disc pl-5 mt-1 space-y-1 text-zinc-400">
                  <li><strong>Contact Details:</strong> Your name, phone number, and email address for order notifications and fulfillment.</li>
                  <li><strong>Order Information:</strong> Items ordered, special cooking instructions, scheduled pickup/dine-in time, and order type.</li>
                  <li><strong>Account Credentials:</strong> If registered, securely hashed passwords (passwords are never stored in plain text).</li>
                </ul>
              </div>

              <div>
                <h3 className="font-serif font-bold text-base text-amber-300 mb-1.5">2. How We Use Your Data</h3>
                <p>Your personal data is used solely for:</p>
                <ul className="list-disc pl-5 mt-1 space-y-1 text-zinc-400">
                  <li>Transmitting cooking orders to the kitchen expeditor.</li>
                  <li>Sending real-time order status updates via email and receipt lookups.</li>
                  <li>Maintaining your order history for registered accounts.</li>
                  <li>We <strong>do not</strong> sell, rent, or share your personal data with third-party advertising brokers.</li>
                </ul>
              </div>

              <div>
                <h3 className="font-serif font-bold text-base text-amber-300 mb-1.5">3. Data Retention & Right to Erasure</h3>
                <p>
                  We retain order records for operational and accounting compliance. Registered customers have the absolute right to request account and personal data deletion at any time directly through their account settings or by emailing <a href="mailto:privacy@bistrobella.com" className="text-amber-400 underline">privacy@bistrobella.com</a>.
                </p>
              </div>

              <div>
                <h3 className="font-serif font-bold text-base text-amber-300 mb-1.5">4. Security Safeguards</h3>
                <p>
                  All data communications are encrypted in transit. Passwords are salted and hashed using bcrypt. Public order lookup screens mask your email and phone number to safeguard customer privacy.
                </p>
              </div>
            </>
          )}

          {/* TERMS & CONDITIONS */}
          {policyType === 'terms' && (
            <>
              <p className="text-zinc-400 text-xs">
                Please read these terms carefully before placing an order with Bistro Bella.
              </p>

              <div>
                <h3 className="font-serif font-bold text-base text-amber-300 mb-1.5">1. Order Placement & Acceptance</h3>
                <p>
                  Orders submitted through our website constitute a request to prepare fresh culinary dishes. You will receive an immediate order reference code (e.g. <code>PCK-YYYYMMDD-XXXX</code> or <code>DIN-YYYYMMDD-XXXX</code>) confirming receipt by the kitchen.
                </p>
              </div>

              <div>
                <h3 className="font-serif font-bold text-base text-amber-300 mb-1.5">2. Order Types: Takeaway & Dine-In</h3>
                <ul className="list-disc pl-5 mt-1 space-y-1 text-zinc-400">
                  <li><strong>Takeaway / Pickup:</strong> Orders are packaged fresh and held at our pickup counter. Please arrive within 20 minutes of your notification to ensure food is enjoyed at peak temperature.</li>
                  <li><strong>Dine-In Table:</strong> Orders placed for dine-in are served directly to your designated table upon arrival.</li>
                </ul>
              </div>

              <div>
                <h3 className="font-serif font-bold text-base text-amber-300 mb-1.5">3. Currency & Pricing</h3>
                <p>
                  All menu prices are displayed in Indian Rupees (₹ INR) inclusive of applicable taxes. Prices and dish availability are snapshotted at the moment of order placement.
                </p>
              </div>

              <div>
                <h3 className="font-serif font-bold text-base text-amber-300 mb-1.5">4. Food Allergies & Special Dietary Requests</h3>
                <p>
                  Please inform our kitchen of any food allergies or specific dietary restrictions in the "Special Cooking Notes" box. While we exercise extreme care, our kitchen handles dairy, nuts, and gluten.
                </p>
              </div>
            </>
          )}

          {/* REFUND POLICY */}
          {policyType === 'refund' && (
            <>
              <div>
                <h3 className="font-serif font-bold text-base text-amber-300 mb-1.5">1. Fresh Food Cancellation Window</h3>
                <p>
                  Because all dishes are freshly prepared to order upon receipt, orders may only be cancelled while in the <strong>"New / Received"</strong> status. Once our chefs begin preparation (<strong>"Preparing"</strong>), orders cannot be cancelled.
                </p>
              </div>

              <div>
                <h3 className="font-serif font-bold text-base text-amber-300 mb-1.5">2. Quality Disputes & Missing Items</h3>
                <p>
                  If any item is missing, incorrect, or does not meet our artisanal quality standards, notify our manager immediately at the counter or call <a href="tel:+919876543210" className="text-amber-400 underline">+91 98765 43210</a>. We will gladly re-cook the dish or provide a full refund / store credit.
                </p>
              </div>

              <div>
                <h3 className="font-serif font-bold text-base text-amber-300 mb-1.5">3. Refund Processing</h3>
                <p>
                  Approved refunds for card or UPI payments are initiated immediately and reflect in your original payment method within 3–5 business days, in accordance with standard bank timelines.
                </p>
              </div>
            </>
          )}

          {/* COOKIE & STORAGE POLICY */}
          {policyType === 'cookie' && (
            <>
              <div>
                <h3 className="font-serif font-bold text-base text-amber-300 mb-1.5">1. How We Use Storage</h3>
                <p>
                  Bistro Bella does <strong>not</strong> use invasive third-party tracking cookies or ad-retargeting pixels. We utilize standard browser local storage strictly for essential operational functionality:
                </p>
                <ul className="list-disc pl-5 mt-1 space-y-1 text-zinc-400">
                  <li><strong>Shopping Cart:</strong> Retaining your selected dishes so your order is not lost during navigation.</li>
                  <li><strong>Authentication Session:</strong> Keeping you securely signed into your customer or staff account.</li>
                  <li><strong>Preferences:</strong> Remembering your order mode selection (takeaway or dine-in).</li>
                </ul>
              </div>

              <div>
                <h3 className="font-serif font-bold text-base text-amber-300 mb-1.5">2. Managing Your Preferences</h3>
                <p>
                  You can clear your local storage at any time via your browser settings or by clicking "Clear All" in your shopping cart drawer.
                </p>
              </div>
            </>
          )}

        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-black border-t border-zinc-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-zinc-950 font-bold text-xs tracking-wide"
          >
            Understood & Close
          </button>
        </div>

      </div>
    </div>
  );
}
