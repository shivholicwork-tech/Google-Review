import React from 'react';
import { 
  QrCode, 
  Eye, 
  Star, 
  TrendingUp, 
  Plus, 
  ExternalLink, 
  Copy, 
  Check, 
  Smartphone, 
  Printer, 
  ShieldCheck, 
  ArrowUpRight,
  Sparkles,
  MapPin
} from 'lucide-react';
import { Business, QRCodeItem, AnalyticsSummary } from '../../types';
import { cleanAndNormalizeGoogleReviewUrl } from '../../lib/googleLinkHelper';

interface OverviewTabProps {
  business: Business;
  qrCodes: QRCodeItem[];
  analytics: AnalyticsSummary | null;
  onOpenCreateQR: () => void;
  onOpenSimulator: (qr: QRCodeItem) => void;
  onOpenStandee: (qr: QRCodeItem) => void;
  onNavigateToTab: (tab: string) => void;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({
  business,
  qrCodes,
  analytics,
  onOpenCreateQR,
  onOpenSimulator,
  onOpenStandee,
  onNavigateToTab
}) => {
  const [copiedLink, setCopiedLink] = React.useState<string | null>(null);

  const handleCopy = (url: string, id: string) => {
    navigator.clipboard.writeText(url);
    setCopiedLink(id);
    setTimeout(() => setCopiedLink(null), 2000);
  };

  const primaryQR = qrCodes[0] || null;
  const primaryUrl = primaryQR ? `${window.location.origin}/r/${business.slug}/${primaryQR.slug}` : '';

  const totalScans = analytics?.total_scans ?? qrCodes.reduce((acc, q) => acc + (q.total_scans || 0), 0);
  const totalViews = analytics?.total_landing_views ?? Math.round(totalScans * 0.92);
  const totalClicks = analytics?.total_review_clicks ?? qrCodes.reduce((acc, q) => acc + (q.total_clicks || 0), 0);
  const ctr = totalScans > 0 ? ((totalClicks / totalScans) * 100).toFixed(1) : '0.0';

  return (
    <div className="space-y-8">
      {/* Top Banner / Business Quick Profile */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {business.logo_url ? (
            <img
              src={business.logo_url}
              alt={business.name}
              className="w-14 h-14 rounded-2xl object-cover border border-slate-200 shadow-xs"
            />
          ) : (
            <div className="w-14 h-14 rounded-2xl bg-slate-900 text-white font-bold text-xl flex items-center justify-center shadow-xs">
              {business.name.charAt(0)}
            </div>
          )}
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900">{business.name}</h1>
              <span className="text-[11px] font-medium bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-200/70 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" />
                <span>Verified System</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
              <MapPin className="w-3.5 h-3.5 text-slate-400" />
              <span>{business.address || 'Address not configured'}</span>
              <span className="text-slate-300">•</span>
              <span className="font-mono text-slate-600">/r/{business.slug}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          {business.google_review_url ? (
            <a
              href={cleanAndNormalizeGoogleReviewUrl(business.google_review_url, business.name, business.address).cleanedUrl || business.google_review_url}
              target="_blank"
              rel="noreferrer noopener"
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
            >
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
              <span>Test Google Link</span>
              <ExternalLink className="w-3 h-3 text-slate-400" />
            </a>
          ) : (
            <button
              onClick={() => onNavigateToTab('settings')}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-medium hover:bg-amber-100 transition-colors"
            >
              <span>+ Add Google Review URL</span>
            </button>
          )}

          <button
            onClick={onOpenCreateQR}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Create New QR</span>
          </button>
        </div>
      </div>

      {/* 4 Key Performance Metric Blocks */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Total Scans */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total QR Scans
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <QrCode className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 tracking-tight">
              {totalScans.toLocaleString()}
            </span>
            <span className="text-xs font-medium text-emerald-600">Physical Scans</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            Total camera scans across all counters
          </p>
        </div>

        {/* Metric 2: Landing Page Visits */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Landing Page Visits
            </span>
            <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Eye className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 tracking-tight">
              {totalViews.toLocaleString()}
            </span>
            <span className="text-xs font-medium text-indigo-600">Page Views</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            Customers opened review prompt portal
          </p>
        </div>

        {/* Metric 3: Review Button Clicks */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Google Review Clicks
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Star className="w-4 h-4 fill-amber-500" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 tracking-tight">
              {totalClicks.toLocaleString()}
            </span>
            <span className="text-xs font-medium text-amber-600">Direct to Google</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            Clicked "Write a Google Review" button
          </p>
        </div>

        {/* Metric 4: Conversion Rate (CTR) */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Click-Through Rate (CTR)
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 tracking-tight">{ctr}%</span>
            <span className="text-xs font-medium text-emerald-600">Scan-to-Click</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            High intent conversion into genuine reviews
          </p>
        </div>
      </div>

      {/* Primary Customer Flow Explanation Card */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-2xl p-6 text-white shadow-sm">
        <div className="flex items-center gap-2 text-xs font-semibold text-blue-300 uppercase tracking-wider mb-2">
          <ShieldCheck className="w-4 h-4" />
          <span>Strict Genuine Review Architecture</span>
        </div>
        <h2 className="text-lg font-bold mb-2">
          How Customer Reviews Work (Transparent & Compliant)
        </h2>
        <p className="text-xs text-slate-300 max-w-3xl leading-relaxed mb-6">
          This system provides a dynamic review redirection link. When customers scan your counter QR codes, they land on your fast mobile review page and click through to write their own authentic review using their genuine personal Google accounts.
        </p>

        {/* Visual 4-Step Diagram */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="bg-white/10 rounded-xl p-3 border border-white/10">
            <div className="text-[10px] font-bold text-slate-400 mb-1">STEP 1</div>
            <div className="text-xs font-semibold">1. Customer Scans QR</div>
            <div className="text-[11px] text-slate-300 mt-1">At counter, table tent, packaging</div>
          </div>
          <div className="bg-white/10 rounded-xl p-3 border border-white/10">
            <div className="text-[10px] font-bold text-slate-400 mb-1">STEP 2</div>
            <div className="text-xs font-semibold">2. Fast Landing Page</div>
            <div className="text-[11px] text-slate-300 mt-1">Shows business logo & rating prompt</div>
          </div>
          <div className="bg-white/10 rounded-xl p-3 border border-white/10">
            <div className="text-[10px] font-bold text-slate-400 mb-1">STEP 3</div>
            <div className="text-xs font-semibold">3. Click "Write Review"</div>
            <div className="text-[11px] text-slate-300 mt-1">Tracks legitimate click metric</div>
          </div>
          <div className="bg-white/10 rounded-xl p-3 border border-white/10">
            <div className="text-[10px] font-bold text-slate-400 mb-1">STEP 4</div>
            <div className="text-xs font-semibold">4. Official Google Form</div>
            <div className="text-[11px] text-slate-300 mt-1">Customer submits genuine review</div>
          </div>
        </div>
      </div>

      {/* Active Campaigns Section */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-base font-bold text-slate-900">QR Code Campaigns</h2>
            <p className="text-xs text-slate-500">
              Manage locations, billing counters, table cards, and takeout stickers
            </p>
          </div>
          <button
            onClick={() => onNavigateToTab('qrcodes')}
            className="text-xs font-semibold text-slate-900 hover:text-blue-600 flex items-center gap-1"
          >
            <span>View All ({qrCodes.length})</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {qrCodes.slice(0, 3).map((qr) => {
            const url = `${window.location.origin}/r/${business.slug}/${qr.slug}`;
            return (
              <div
                key={qr.id}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="text-sm font-bold text-slate-900 truncate">{qr.name}</h3>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                        qr.active
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {qr.active ? 'Active' : 'Paused'}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-500 font-mono truncate mb-4">
                    /r/{business.slug}/{qr.slug}
                  </p>

                  <div className="grid grid-cols-3 gap-2 p-2 bg-white rounded-lg border border-slate-200 text-center mb-4">
                    <div>
                      <div className="text-[10px] text-slate-400">Scans</div>
                      <div className="text-xs font-bold text-slate-800">{qr.total_scans || 0}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Clicks</div>
                      <div className="text-xs font-bold text-slate-800">{qr.total_clicks || 0}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">CTR</div>
                      <div className="text-xs font-bold text-emerald-700">{qr.click_rate || 0}%</div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-200">
                  <button
                    onClick={() => handleCopy(url, qr.id)}
                    className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-100 transition-colors"
                  >
                    {copiedLink === qr.id ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy Link</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => onOpenSimulator(qr)}
                    title="Preview on mobile simulator"
                    className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors"
                  >
                    <Smartphone className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => onOpenStandee(qr)}
                    title="Print Table Tent Card"
                    className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors"
                  >
                    <Printer className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
