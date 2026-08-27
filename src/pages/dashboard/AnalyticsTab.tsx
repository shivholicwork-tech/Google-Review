import React, { useState } from 'react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  Legend, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts';
import { 
  QrCode, 
  Eye, 
  Star, 
  TrendingUp, 
  Smartphone, 
  Calendar, 
  ShieldCheck, 
  Info,
  CheckCircle2
} from 'lucide-react';
import { AnalyticsSummary, Business } from '../../types';

interface AnalyticsTabProps {
  business: Business;
  analytics: AnalyticsSummary | null;
  isLoading: boolean;
}

const DEVICE_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#64748b'];

export const AnalyticsTab: React.FC<AnalyticsTabProps> = ({
  business,
  analytics,
  isLoading
}) => {
  const [timeframe, setTimeframe] = useState<'daily' | 'monthly'>('daily');

  if (isLoading || !analytics) {
    return (
      <div className="p-12 text-center text-slate-500">
        <div className="w-8 h-8 border-3 border-slate-300 border-t-slate-900 rounded-full animate-spin mx-auto mb-3" />
        <p className="text-xs font-medium">Loading analytics intelligence...</p>
      </div>
    );
  }

  const chartData = timeframe === 'daily' ? analytics.daily_stats : analytics.monthly_stats;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Analytics & Conversion Tracking</h1>
          <p className="text-xs text-slate-500">
            Real-time tracking of physical QR scans, landing visits, and Google Review button clicks.
          </p>
        </div>

        {/* Timeframe selector */}
        <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs">
          <button
            onClick={() => setTimeframe('daily')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
              timeframe === 'daily' ? 'bg-white text-slate-900 shadow-2xs font-semibold' : 'text-slate-600'
            }`}
          >
            Last 14 Days
          </button>
          <button
            onClick={() => setTimeframe('monthly')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
              timeframe === 'monthly' ? 'bg-white text-slate-900 shadow-2xs font-semibold' : 'text-slate-600'
            }`}
          >
            Last 6 Months
          </button>
        </div>
      </div>

      {/* 4 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
            Total QR Scans
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {analytics.total_scans.toLocaleString()}
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">Physical camera scans</span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
            Landing Page Visits
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {analytics.total_landing_views.toLocaleString()}
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">Portal impressions</span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
            Google Review Clicks
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {analytics.total_review_clicks.toLocaleString()}
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">Directed to Google Maps</span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
            Conversion Rate (CTR)
          </div>
          <div className="text-2xl font-bold text-emerald-600">
            {analytics.click_through_rate}%
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">Scan to review intent</span>
        </div>
      </div>

      {/* Main Chart: Trend Over Time */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-base font-bold text-slate-900">Scans vs. Review Page Clicks</h2>
            <p className="text-xs text-slate-500">
              Comparing physical QR interactions with customer clicks to Google Review
            </p>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorScans" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorClicks" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey={timeframe === 'daily' ? 'date' : 'month'} tick={{ fontSize: 11, fill: '#64748b' }} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderRadius: '12px',
                  border: 'none',
                  color: '#ffffff',
                  fontSize: '12px'
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
              <Area
                type="monotone"
                dataKey="scans"
                name="QR Scans"
                stroke="#3b82f6"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colorScans)"
              />
              <Area
                type="monotone"
                dataKey="clicks"
                name="Review Clicks"
                stroke="#10b981"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colorClicks)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Grid: Device Breakdown & Location Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Device Breakdown */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 mb-1">Device Breakdown</h2>
            <p className="text-xs text-slate-500 mb-4">Traffic source distribution</p>

            <div className="h-44 w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics.device_breakdown}
                    dataKey="count"
                    nameKey="device"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={70}
                    paddingAngle={4}
                  >
                    {analytics.device_breakdown.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={DEVICE_COLORS[index % DEVICE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-2 pt-4 border-t border-slate-100">
            {analytics.device_breakdown.map((item, idx) => (
              <div key={item.device} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: DEVICE_COLORS[idx % DEVICE_COLORS.length] }}
                  />
                  <span className="text-slate-700 font-medium">{item.device}</span>
                </div>
                <div className="font-semibold text-slate-900">
                  {item.percentage}% ({item.count})
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Location & Campaign Comparison Table */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900 mb-1">Location & Counter Performance</h2>
          <p className="text-xs text-slate-500 mb-4">
            Compare conversion efficiency across physical touchpoints
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-semibold uppercase tracking-wider">
                  <th className="pb-3 pl-2">Campaign / Touchpoint</th>
                  <th className="pb-3 text-center">Status</th>
                  <th className="pb-3 text-right">Scans</th>
                  <th className="pb-3 text-right">Clicks</th>
                  <th className="pb-3 text-right pr-2">Conversion</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {analytics.qr_performance.map((qr) => (
                  <tr key={qr.id} className="hover:bg-slate-50/60">
                    <td className="py-3 pl-2">
                      <div className="font-semibold text-slate-900">{qr.name}</div>
                      <div className="text-[11px] text-slate-400 font-mono">/r/{business.slug}/{qr.slug}</div>
                    </td>
                    <td className="py-3 text-center">
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          qr.active
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {qr.active ? 'Active' : 'Paused'}
                      </span>
                    </td>
                    <td className="py-3 text-right font-medium text-slate-700">{qr.scans}</td>
                    <td className="py-3 text-right font-medium text-slate-700">{qr.clicks}</td>
                    <td className="py-3 text-right pr-2">
                      <span className="font-bold text-emerald-600">{qr.ctr}%</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Compliance & Policy Disclaimer Banner */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 flex items-start gap-3.5 text-xs text-slate-600">
        <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-semibold text-slate-900">
            About Legitimate Tracking & Google Integration
          </p>
          <p className="leading-relaxed text-slate-600 text-[11px]">
            A <strong>"Google Review Click"</strong> indicates that a customer touched the review CTA button on your mobile landing portal and was routed directly to your official Google Business Profile review form. Google does not provide a third-party webhook for private customer submission status.
          </p>
        </div>
      </div>
    </div>
  );
};
