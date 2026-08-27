import React, { useRef, useEffect } from 'react';
import { X, Printer, Download, Star, ShieldCheck, Sparkles } from 'lucide-react';
import { Business, QRCodeItem } from '../types';
import { renderQRToCanvas } from '../lib/qrHelper';

interface PrintableStandeeModalProps {
  business: Business;
  qrCode: QRCodeItem;
  isOpen: boolean;
  onClose: () => void;
}

export const PrintableStandeeModal: React.FC<PrintableStandeeModalProps> = ({
  business,
  qrCode,
  isOpen,
  onClose
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const fullUrl = `${window.location.origin}/r/${business.slug}/${qrCode.slug}`;

  useEffect(() => {
    if (isOpen && canvasRef.current) {
      renderQRToCanvas(canvasRef.current, {
        url: fullUrl,
        styling: qrCode.styling,
        logoUrl: business.logo_url,
        size: 800
      });
    }
  }, [isOpen, business, qrCode, fullUrl]);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs overflow-y-auto print:p-0 print:bg-white">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 print:border-none print:shadow-none print:p-0">
        {/* Modal Header (hidden during print) */}
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-200 print:hidden">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Printable Table Standee / Tent Card</h2>
            <p className="text-xs text-slate-500">
              Print and place on counters, dining tables, or reception desks.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors shadow-sm"
            >
              <Printer className="w-4 h-4" />
              <span>Print Signage</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Standee Sheet */}
        <div className="p-8 border-2 border-dashed border-slate-300 rounded-2xl bg-white max-w-md mx-auto text-center print:border-none print:p-4">
          {/* Top Decorative Google Accent Line */}
          <div className="h-1.5 w-24 mx-auto rounded-full bg-gradient-to-r from-blue-500 via-red-500 via-amber-400 to-emerald-500 mb-6" />

          {/* Business Logo */}
          {business.logo_url ? (
            <img
              src={business.logo_url}
              alt={business.name}
              className="w-16 h-16 object-cover rounded-xl mx-auto mb-3 shadow-xs border border-slate-200"
            />
          ) : (
            <div className="w-16 h-16 rounded-xl bg-slate-900 text-white font-bold text-2xl flex items-center justify-center mx-auto mb-3">
              {business.name.charAt(0)}
            </div>
          )}

          <h3 className="text-xl font-bold text-slate-900 mb-1">{business.name}</h3>

          <div className="flex items-center justify-center gap-1 my-2">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star key={s} className="w-5 h-5 fill-amber-400 text-amber-400" />
            ))}
          </div>

          <h4 className="text-base font-semibold text-slate-800 mt-3 mb-1">
            Enjoyed Your Visit?
          </h4>
          <p className="text-xs text-slate-600 max-w-xs mx-auto mb-5 leading-relaxed">
            Please scan this QR code with your phone camera to share your review on Google.
          </p>

          {/* Rendered QR Canvas */}
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 inline-block shadow-inner mb-4">
            <canvas ref={canvasRef} className="w-48 h-48 mx-auto" />
          </div>

          {/* Action Badge */}
          <div className="inline-flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-xl text-xs font-bold tracking-wide mb-4">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            <span>SCAN TO REVIEW US ON GOOGLE</span>
          </div>

          <div className="text-[10px] text-slate-400 space-y-0.5">
            <p>Direct Link: {fullUrl}</p>
            <p>Campaign: {qrCode.name} • High Error Correction QR</p>
          </div>
        </div>

        {/* Instructions footer (hidden in print) */}
        <div className="mt-4 pt-4 border-t border-slate-200 text-xs text-slate-500 flex items-center justify-between print:hidden">
          <span>Tip: Use A4 / Letter paper with high-quality color printing for best results.</span>
          <button onClick={onClose} className="text-slate-600 hover:text-slate-900 font-medium">
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
