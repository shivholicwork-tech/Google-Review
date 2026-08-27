import React from 'react';
import { AlertCircle, ArrowLeft, Building2, HelpCircle } from 'lucide-react';

interface InactiveQRPageProps {
  businessName?: string;
  reason?: 'inactive' | 'not_found' | 'no_url';
  onBackToDashboard?: () => void;
}

export const InactiveQRPage: React.FC<InactiveQRPageProps> = ({
  businessName,
  reason = 'inactive',
  onBackToDashboard
}) => {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-8 shadow-sm text-center">
        <div className="w-14 h-14 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-4 border border-amber-200">
          <AlertCircle className="w-7 h-7" />
        </div>

        <h1 className="text-xl font-bold text-slate-900 mb-2">
          {reason === 'inactive' && 'Review Link Paused'}
          {reason === 'not_found' && 'QR Code Not Found'}
          {reason === 'no_url' && 'Review Link Not Configured'}
        </h1>

        <p className="text-sm text-slate-600 mb-6 leading-relaxed">
          {reason === 'inactive' && (
            <>
              This review link for <strong>{businessName || 'this business'}</strong> is currently paused or inactive. Please contact the staff or visit our store.
            </>
          )}
          {reason === 'not_found' && (
            <>
              We could not find the review campaign you are looking for. Please make sure you scanned a valid QR code.
            </>
          )}
          {reason === 'no_url' && (
            <>
              <strong>{businessName || 'The business'}</strong> has not yet linked their Google Review Profile URL.
            </>
          )}
        </p>

        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-left text-xs text-slate-500 space-y-2 mb-6">
          <div className="flex items-center gap-2 font-medium text-slate-700">
            <HelpCircle className="w-4 h-4 text-slate-400" />
            <span>Customer Notice:</span>
          </div>
          <p>
            Google reviews must be submitted directly to Google Maps / Google Business Profile by genuine visitors using their own Google accounts.
          </p>
        </div>

        {onBackToDashboard && (
          <button
            onClick={onBackToDashboard}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors w-full"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Dashboard</span>
          </button>
        )}
      </div>
    </div>
  );
};
