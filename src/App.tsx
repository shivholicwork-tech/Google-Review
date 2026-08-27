import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CustomerReviewPage } from './pages/CustomerReviewPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardLayout } from './components/DashboardLayout';
import { OverviewTab } from './pages/dashboard/OverviewTab';
import { QRCodesTab } from './pages/dashboard/QRCodesTab';
import { AnalyticsTab } from './pages/dashboard/AnalyticsTab';
import { SettingsTab } from './pages/dashboard/SettingsTab';
import { AuditLogsTab } from './pages/dashboard/AuditLogsTab';
import { QRCodeCustomizerModal } from './components/QRCodeCustomizerModal';
import { MobileSimulatorModal } from './components/MobileSimulatorModal';
import { PrintableStandeeModal } from './components/PrintableStandeeModal';
import { QRCodeItem, AnalyticsSummary } from './types';

// Main Router & View Orchestrator
function MainApp() {
  const { user, business, isLoading, refreshAuth } = useAuth();

  // Public Review Route Check
  const path = window.location.pathname;
  const reviewMatch = path.match(/^\/(?:r|review)\/([^/]+)\/([^/]+)/);

  if (reviewMatch) {
    const businessSlug = reviewMatch[1];
    const qrSlug = reviewMatch[2];
    return <CustomerReviewPage businessSlug={businessSlug} qrSlug={qrSlug} />;
  }

  // Auth Routing
  const [authView, setAuthView] = useState<'login' | 'register'>('login');
  const [activeTab, setActiveTab] = useState('overview');

  // Dashboard Data State
  const [qrCodes, setQrCodes] = useState<QRCodeItem[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [isDataLoading, setIsDataLoading] = useState(false);

  // Modals
  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);
  const [selectedQRForEdit, setSelectedQRForEdit] = useState<QRCodeItem | null>(null);
  const [simulatorQR, setSimulatorQR] = useState<QRCodeItem | null>(null);
  const [standeeQR, setStandeeQR] = useState<QRCodeItem | null>(null);

  const fetchDashboardData = async () => {
    if (!user || !business) return;
    setIsDataLoading(true);
    const token = localStorage.getItem('g_review_token');

    try {
      const [qrRes, analyticsRes] = await Promise.all([
        fetch('/api/qrcodes', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/analytics/summary', { headers: { 'Authorization': `Bearer ${token}` } })
      ]);

      if (qrRes.ok) {
        const qrData = await qrRes.json();
        setQrCodes(qrData);
      }

      if (analyticsRes.ok) {
        const analyticsData = await analyticsRes.json();
        setAnalytics(analyticsData);
      }
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setIsDataLoading(false);
    }
  };

  useEffect(() => {
    if (user && business) {
      fetchDashboardData();
    }
  }, [user, business]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-slate-500">
          <div className="w-8 h-8 border-3 border-slate-300 border-t-slate-900 rounded-full animate-spin" />
          <span className="text-xs font-semibold tracking-wide">Loading Review System...</span>
        </div>
      </div>
    );
  }

  // If unauthenticated, show Login or Register
  if (!user || !business) {
    if (authView === 'register') {
      return <RegisterPage onNavigateToLogin={() => setAuthView('login')} />;
    }
    return <LoginPage onNavigateToRegister={() => setAuthView('register')} />;
  }

  const primaryQR = qrCodes[0] || null;

  return (
    <>
      <DashboardLayout
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        business={business}
        primaryQR={primaryQR}
        onOpenSimulator={() => setSimulatorQR(primaryQR || null)}
      >
        {activeTab === 'overview' && (
          <OverviewTab
            business={business}
            qrCodes={qrCodes}
            analytics={analytics}
            onOpenCreateQR={() => {
              setSelectedQRForEdit(null);
              setIsCustomizerOpen(true);
            }}
            onOpenSimulator={(qr) => setSimulatorQR(qr)}
            onOpenStandee={(qr) => setStandeeQR(qr)}
            onNavigateToTab={setActiveTab}
          />
        )}

        {activeTab === 'qrcodes' && (
          <QRCodesTab
            business={business}
            qrCodes={qrCodes}
            onRefresh={fetchDashboardData}
            onOpenCreate={() => {
              setSelectedQRForEdit(null);
              setIsCustomizerOpen(true);
            }}
            onOpenEdit={(qr) => {
              setSelectedQRForEdit(qr);
              setIsCustomizerOpen(true);
            }}
            onOpenSimulator={(qr) => setSimulatorQR(qr)}
            onOpenStandee={(qr) => setStandeeQR(qr)}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsTab
            business={business}
            analytics={analytics}
            isLoading={isDataLoading}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsTab business={business} onRefresh={refreshAuth} />
        )}

        {activeTab === 'audit' && <AuditLogsTab />}
      </DashboardLayout>

      {/* QR Code Creator / Customizer Modal */}
      {isCustomizerOpen && (
        <QRCodeCustomizerModal
          business={business}
          qrCode={selectedQRForEdit}
          isOpen={isCustomizerOpen}
          onClose={() => {
            setIsCustomizerOpen(false);
            setSelectedQRForEdit(null);
          }}
          onSaved={() => {
            fetchDashboardData();
          }}
        />
      )}

      {/* Mobile Customer Simulator Modal */}
      {simulatorQR && (
        <MobileSimulatorModal
          business={business}
          qrCode={simulatorQR}
          isOpen={Boolean(simulatorQR)}
          onClose={() => setSimulatorQR(null)}
        />
      )}

      {/* Printable Standee & Tent Card Modal */}
      {standeeQR && (
        <PrintableStandeeModal
          business={business}
          qrCode={standeeQR}
          isOpen={Boolean(standeeQR)}
          onClose={() => setStandeeQR(null)}
        />
      )}
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}
