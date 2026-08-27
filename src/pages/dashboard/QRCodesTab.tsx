import React, { useState, useRef, useEffect } from 'react';
import { 
  Plus, 
  QrCode, 
  Search, 
  Copy, 
  Check, 
  Download, 
  Printer, 
  Smartphone, 
  ExternalLink, 
  Edit3, 
  Trash2, 
  Power, 
  Sparkles,
  Filter,
  Eye
} from 'lucide-react';
import { Business, QRCodeItem } from '../../types';
import { renderQRToCanvas, downloadQRPNG, downloadQRSVG } from '../../lib/qrHelper';

interface QRCodesTabProps {
  business: Business;
  qrCodes: QRCodeItem[];
  onRefresh: () => void;
  onOpenCreate: () => void;
  onOpenEdit: (qr: QRCodeItem) => void;
  onOpenSimulator: (qr: QRCodeItem) => void;
  onOpenStandee: (qr: QRCodeItem) => void;
}

// Mini thumbnail component that renders canvas for each QR
const QRThumbnail: React.FC<{ business: Business; qr: QRCodeItem }> = ({ business, qr }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fullUrl = `${window.location.origin}/r/${business.slug}/${qr.slug}`;

  useEffect(() => {
    if (canvasRef.current) {
      renderQRToCanvas(canvasRef.current, {
        url: fullUrl,
        styling: qr.styling,
        logoUrl: business.logo_url,
        size: 200
      });
    }
  }, [business, qr, fullUrl]);

  return (
    <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 p-1 flex items-center justify-center shadow-2xs overflow-hidden shrink-0">
      <canvas ref={canvasRef} className="w-full h-full" />
    </div>
  );
};

export const QRCodesTab: React.FC<QRCodesTabProps> = ({
  business,
  qrCodes,
  onRefresh,
  onOpenCreate,
  onOpenEdit,
  onOpenSimulator,
  onOpenStandee
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'paused'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isToggling, setIsToggling] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  const filteredQRs = qrCodes.filter((qr) => {
    const matchesSearch =
      qr.name.toLowerCase().includes(search.toLowerCase()) ||
      qr.slug.toLowerCase().includes(search.toLowerCase());
    const matchesStatus =
      statusFilter === 'all'
        ? true
        : statusFilter === 'active'
        ? qr.active
        : !qr.active;
    return matchesSearch && matchesStatus;
  });

  const handleCopy = (url: string, id: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleToggleActive = async (qr: QRCodeItem) => {
    setIsToggling(qr.id);
    const token = localStorage.getItem('g_review_token');
    try {
      const res = await fetch(`/api/qrcodes/${qr.id}/toggle-active`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        onRefresh();
      }
    } catch (err) {
      console.error('Error toggling active status:', err);
    } finally {
      setIsToggling(null);
    }
  };

  const handleDelete = async (qr: QRCodeItem) => {
    if (!window.confirm(`Are you sure you want to delete the QR campaign "${qr.name}"?`)) {
      return;
    }

    setIsDeleting(qr.id);
    const token = localStorage.getItem('g_review_token');
    try {
      const res = await fetch(`/api/qrcodes/${qr.id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        onRefresh();
      }
    } catch (err) {
      console.error('Error deleting QR:', err);
    } finally {
      setIsDeleting(null);
    }
  };

  const handleDownloadPNG = async (qr: QRCodeItem) => {
    const fullUrl = `${window.location.origin}/r/${business.slug}/${qr.slug}`;
    await downloadQRPNG(
      `${business.slug}-${qr.slug}-2048px`,
      {
        url: fullUrl,
        styling: qr.styling,
        logoUrl: business.logo_url
      },
      2048
    );
  };

  const handleDownloadSVG = async (qr: QRCodeItem) => {
    const fullUrl = `${window.location.origin}/r/${business.slug}/${qr.slug}`;
    await downloadQRSVG(`${business.slug}-${qr.slug}`, fullUrl, qr.styling);
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Search Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">QR Code Campaigns</h1>
          <p className="text-xs text-slate-500">
            Generate and manage location-specific QR codes with dynamic landing page redirects.
          </p>
        </div>

        <button
          onClick={onOpenCreate}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors shadow-xs shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New QR Campaign</span>
        </button>
      </div>

      {/* Filter & Search Controls */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search campaigns (Reception, Billing, Packaging)..."
            className="w-full pl-9 pr-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900 bg-slate-50/50"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1 rounded-lg font-medium transition-colors ${
                statusFilter === 'all' ? 'bg-white text-slate-900 shadow-2xs font-semibold' : 'text-slate-600'
              }`}
            >
              All ({qrCodes.length})
            </button>
            <button
              onClick={() => setStatusFilter('active')}
              className={`px-3 py-1 rounded-lg font-medium transition-colors ${
                statusFilter === 'active' ? 'bg-white text-emerald-700 shadow-2xs font-semibold' : 'text-slate-600'
              }`}
            >
              Active ({qrCodes.filter((q) => q.active).length})
            </button>
            <button
              onClick={() => setStatusFilter('paused')}
              className={`px-3 py-1 rounded-lg font-medium transition-colors ${
                statusFilter === 'paused' ? 'bg-white text-slate-900 shadow-2xs font-semibold' : 'text-slate-600'
              }`}
            >
              Paused ({qrCodes.filter((q) => !q.active).length})
            </button>
          </div>
        </div>
      </div>

      {/* QR Campaigns List */}
      {filteredQRs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <QrCode className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900 mb-1">No QR Codes Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mb-5">
            {search ? 'No campaigns match your search criteria.' : 'Create your first QR code campaign for a counter or location.'}
          </p>
          <button
            onClick={onOpenCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Create Campaign</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredQRs.map((qr) => {
            const url = `${window.location.origin}/r/${business.slug}/${qr.slug}`;
            return (
              <div
                key={qr.id}
                className={`bg-white rounded-2xl border transition-all duration-150 p-5 flex flex-col justify-between shadow-xs ${
                  qr.active ? 'border-slate-200' : 'border-slate-200/60 opacity-85 bg-slate-50/40'
                }`}
              >
                <div>
                  {/* Top Row: Thumbnail + Title + Status */}
                  <div className="flex items-start gap-3.5 mb-4">
                    <QRThumbnail business={business} qr={qr} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <h3 className="text-sm font-bold text-slate-900 truncate">{qr.name}</h3>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                            qr.active
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {qr.active ? 'Active' : 'Paused'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 font-mono truncate">
                        /r/{business.slug}/{qr.slug}
                      </p>
                    </div>
                  </div>

                  {/* Analytics Stats Box */}
                  <div className="grid grid-cols-3 gap-2 p-2.5 bg-slate-50 rounded-xl border border-slate-200/70 text-center mb-4">
                    <div>
                      <div className="text-[10px] text-slate-400 uppercase tracking-tight">Scans</div>
                      <div className="text-sm font-bold text-slate-800">{qr.total_scans || 0}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 uppercase tracking-tight">Clicks</div>
                      <div className="text-sm font-bold text-slate-800">{qr.total_clicks || 0}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 uppercase tracking-tight">CTR</div>
                      <div className="text-sm font-bold text-emerald-700">{qr.click_rate || 0}%</div>
                    </div>
                  </div>
                </div>

                {/* Bottom Action Toolbars */}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  {/* Row 1: Copy Link & Simulator & Standee */}
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleCopy(url, qr.id)}
                      className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition-colors"
                    >
                      {copiedId === qr.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Copied URL</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy URL</span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => onOpenSimulator(qr)}
                      title="Preview on mobile frame"
                      className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                    >
                      <Smartphone className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => onOpenStandee(qr)}
                      title="Print Table Tent Card"
                      className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                    >
                      <Printer className="w-4 h-4" />
                    </button>

                    <a
                      href={url}
                      target="_blank"
                      rel="noreferrer noopener"
                      title="Open direct customer link in tab"
                      className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>

                  {/* Row 2: Downloads & Admin controls */}
                  <div className="flex items-center justify-between text-xs pt-1">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleDownloadPNG(qr)}
                        title="Download High-Res 2048px PNG"
                        className="px-2 py-1 rounded-md text-[11px] font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors flex items-center gap-1"
                      >
                        <Download className="w-3 h-3" />
                        <span>PNG</span>
                      </button>
                      <button
                        onClick={() => handleDownloadSVG(qr)}
                        title="Download Vector SVG"
                        className="px-2 py-1 rounded-md text-[11px] font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors flex items-center gap-1"
                      >
                        <Download className="w-3 h-3" />
                        <span>SVG</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleToggleActive(qr)}
                        disabled={isToggling === qr.id}
                        title={qr.active ? 'Pause Campaign' : 'Activate Campaign'}
                        className={`p-1 rounded-md text-[11px] transition-colors ${
                          qr.active
                            ? 'text-slate-500 hover:text-amber-600 hover:bg-amber-50'
                            : 'text-emerald-600 hover:bg-emerald-50'
                        }`}
                      >
                        <Power className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => onOpenEdit(qr)}
                        title="Edit Campaign Settings"
                        className="p-1 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => handleDelete(qr)}
                        disabled={isDeleting === qr.id}
                        title="Delete QR Campaign"
                        className="p-1 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
