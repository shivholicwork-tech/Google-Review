import React, { useState, useEffect, useRef } from 'react';
import { X, Download, Copy, Check, Sparkles, Image as ImageIcon, QrCode as QrIcon, Shield } from 'lucide-react';
import { Business, QRCodeItem, QRCodeStyling } from '../types';
import { renderQRToCanvas, downloadQRPNG, downloadQRSVG } from '../lib/qrHelper';

interface QRCodeCustomizerModalProps {
  business: Business;
  qrCode?: QRCodeItem | null;
  isOpen: boolean;
  onClose: () => void;
  onSaved: (qr: QRCodeItem) => void;
}

const COLOR_PRESETS = [
  { name: 'Dark Slate', fg: '#0f172a', bg: '#ffffff' },
  { name: 'Pure Black', fg: '#000000', bg: '#ffffff' },
  { name: 'Navy Blue', fg: '#1e3a8a', bg: '#ffffff' },
  { name: 'Forest Green', fg: '#064e3b', bg: '#ffffff' },
  { name: 'Deep Purple', fg: '#3b0764', bg: '#ffffff' },
  { name: 'Rich Crimson', fg: '#881337', bg: '#ffffff' }
];

export const QRCodeCustomizerModal: React.FC<QRCodeCustomizerModalProps> = ({
  business,
  qrCode,
  isOpen,
  onClose,
  onSaved
}) => {
  const isEditing = Boolean(qrCode);

  const [name, setName] = useState(qrCode?.name || '');
  const [slug, setSlug] = useState(qrCode?.slug || '');
  const [styling, setStyling] = useState<QRCodeStyling>(
    qrCode?.styling || {
      fgColor: '#0f172a',
      bgColor: '#ffffff',
      isTransparentBg: false,
      includeLogo: true,
      errorCorrectionLevel: 'H',
      frameStyle: 'standee-card',
      frameText: 'Scan to Review Us on Google'
    }
  );

  const [copied, setCopied] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const currentSlug = slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'new-qr';
  const fullReviewUrl = `${window.location.origin}/r/${business.slug}/${currentSlug}`;

  useEffect(() => {
    if (qrCode) {
      setName(qrCode.name);
      setSlug(qrCode.slug);
      setStyling(qrCode.styling);
    } else {
      setName('');
      setSlug('');
      setStyling({
        fgColor: '#0f172a',
        bgColor: '#ffffff',
        isTransparentBg: false,
        includeLogo: true,
        errorCorrectionLevel: 'H',
        frameStyle: 'standee-card',
        frameText: 'Scan to Review Us on Google'
      });
    }
    setError(null);
  }, [qrCode, isOpen]);

  // Re-render canvas preview on styling or URL change
  useEffect(() => {
    if (isOpen && canvasRef.current) {
      renderQRToCanvas(canvasRef.current, {
        url: fullReviewUrl,
        styling,
        logoUrl: business.logo_url,
        size: 600
      });
    }
  }, [isOpen, fullReviewUrl, styling, business.logo_url]);

  if (!isOpen) return null;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(fullReviewUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadPNG = async (res: number = 2048) => {
    await downloadQRPNG(
      `${business.slug}-${currentSlug}`,
      {
        url: fullReviewUrl,
        styling,
        logoUrl: business.logo_url
      },
      res
    );
  };

  const handleDownloadSVG = async () => {
    await downloadQRSVG(`${business.slug}-${currentSlug}`, fullReviewUrl, styling);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please provide a campaign name (e.g. Reception Desk, Billing Counter)');
      return;
    }

    setIsSaving(true);
    setError(null);

    const token = localStorage.getItem('g_review_token');
    try {
      const url = isEditing ? `/api/qrcodes/${qrCode!.id}` : '/api/qrcodes';
      const method = isEditing ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: name.trim(),
          slug: slug.trim() || undefined,
          styling
        })
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to save QR Code');
        return;
      }

      onSaved(data.qrCode);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Network error occurred while saving.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-4xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 mb-6 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center">
              <QrIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {isEditing ? `Edit QR Code: ${qrCode?.name}` : 'Create New QR Campaign'}
              </h2>
              <p className="text-xs text-slate-500">
                Generate high-resolution printable QR code linked to customer review portal
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mb-6 p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-medium">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Form & Customizer */}
          <form onSubmit={handleSave} className="lg:col-span-7 space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Campaign / Location Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!isEditing && !slug) {
                    setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
                  }
                }}
                placeholder="e.g. Reception Desk, Billing Counter, Takeout Bags"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                required
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Examples: Reception, Dining Tables, Billing Counter, Product Packaging, Business Card.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                URL Identifier / Slug
              </label>
              <div className="flex items-center rounded-xl border border-slate-300 bg-slate-50 overflow-hidden text-xs text-slate-600 focus-within:ring-2 focus-within:ring-slate-900 focus-within:border-transparent">
                <span className="px-3 py-2.5 bg-slate-100 border-r border-slate-300 text-slate-500 font-mono">
                  /r/{business.slug}/
                </span>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                  placeholder="reception-01"
                  className="flex-1 px-3 py-2.5 bg-white text-slate-900 text-xs font-mono focus:outline-none"
                />
              </div>
            </div>

            {/* QR Styling Options */}
            <div className="pt-2 border-t border-slate-200">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
                Visual Styling & Format
              </h3>

              {/* Color Presets */}
              <div className="mb-4">
                <label className="block text-xs text-slate-600 mb-2">Color Scheme</label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {COLOR_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => setStyling({ ...styling, fgColor: preset.fg, bgColor: preset.bg })}
                      className={`p-2 rounded-xl border text-left text-[11px] flex flex-col items-center gap-1.5 transition-all ${
                        styling.fgColor === preset.fg
                          ? 'border-slate-900 ring-2 ring-slate-900/20 bg-slate-50 font-semibold'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div
                        className="w-5 h-5 rounded-full border border-slate-300 shadow-xs"
                        style={{ backgroundColor: preset.fg }}
                      />
                      <span className="truncate w-full text-center">{preset.name.split(' ')[0]}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Toggles */}
              <div className="space-y-3">
                <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={styling.includeLogo}
                    onChange={(e) => setStyling({ ...styling, includeLogo: e.target.checked })}
                    className="w-4 h-4 text-slate-900 rounded focus:ring-slate-900"
                  />
                  <div>
                    <span className="text-xs font-medium text-slate-800 block">Embed Business Logo in Center</span>
                    <span className="text-[11px] text-slate-500">
                      Places your business logo or Google star in the center with protective white boundary
                    </span>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={styling.isTransparentBg}
                    onChange={(e) => setStyling({ ...styling, isTransparentBg: e.target.checked })}
                    className="w-4 h-4 text-slate-900 rounded focus:ring-slate-900"
                  />
                  <div>
                    <span className="text-xs font-medium text-slate-800 block">Transparent Background</span>
                    <span className="text-[11px] text-slate-500">
                      Export with alpha transparency for printing on tinted or textured marketing cards
                    </span>
                  </div>
                </label>
              </div>
            </div>

            {/* Save & Cancel buttons */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors shadow-sm disabled:opacity-60"
              >
                {isSaving ? 'Saving Campaign...' : isEditing ? 'Save Changes' : 'Create Campaign'}
              </button>
            </div>
          </form>

          {/* Right Column: Live High-Def Preview & Downloads */}
          <div className="lg:col-span-5 bg-slate-50 rounded-2xl p-6 border border-slate-200 flex flex-col items-center justify-between">
            <div className="w-full flex flex-col items-center">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
                Live High-Def Preview
              </span>

              {/* QR Canvas Container */}
              <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm mb-4">
                <canvas ref={canvasRef} className="w-52 h-52 sm:w-60 sm:h-60 mx-auto" />
              </div>

              {/* Direct Link Bar */}
              <div className="w-full bg-white rounded-xl border border-slate-200 p-2 flex items-center justify-between mb-4">
                <span className="text-[11px] text-slate-600 font-mono truncate px-2">
                  {fullReviewUrl}
                </span>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-medium transition-colors shrink-0"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Link</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Quick Export Downloads */}
            <div className="w-full space-y-2 pt-2 border-t border-slate-200">
              <span className="text-[11px] font-semibold text-slate-500 block mb-1">
                Print & Digital Exports:
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadPNG(2048)}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-medium transition-colors shadow-xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PNG (2K)</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadSVG}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-medium transition-colors shadow-xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download SVG</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
