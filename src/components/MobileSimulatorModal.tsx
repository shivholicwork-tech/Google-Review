import React from 'react';
import { X, Smartphone, ExternalLink } from 'lucide-react';
import { CustomerReviewPage } from '../pages/CustomerReviewPage';
import { Business, QRCodeItem } from '../types';

interface MobileSimulatorModalProps {
  business: Business;
  qrCode: QRCodeItem;
  isOpen: boolean;
  onClose: () => void;
}

export const MobileSimulatorModal: React.FC<MobileSimulatorModalProps> = ({
  business,
  qrCode,
  isOpen,
  onClose
}) => {
  if (!isOpen) return null;

  const mockData = {
    business: {
      name: business.name,
      logo_url: business.logo_url,
      address: business.address,
      phone: business.phone,
      website: business.website,
      custom_headline: business.custom_headline,
      custom_subtext: business.custom_subtext,
      google_review_url: business.google_review_url
    },
    qr_code: {
      id: qrCode.id,
      name: qrCode.name,
      slug: qrCode.slug,
      active: qrCode.active
    }
  };

  const previewUrl = `/r/${business.slug}/${qrCode.slug}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs">
      <div className="bg-slate-900 rounded-3xl p-4 sm:p-6 max-w-lg w-full flex flex-col items-center shadow-2xl border border-slate-700">
        {/* Modal Top Bar */}
        <div className="w-full flex items-center justify-between text-white mb-4 px-2">
          <div className="flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-blue-400" />
            <span className="font-semibold text-sm">Mobile Customer Preview</span>
            <span className="text-xs text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full">
              {qrCode.name}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={previewUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="text-xs text-slate-300 hover:text-white flex items-center gap-1 bg-slate-800 px-2.5 py-1 rounded-lg hover:bg-slate-700 transition-colors"
            >
              <span>Open Tab</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mobile Phone Mockup Device Frame */}
        <div className="w-full max-w-[360px] h-[640px] bg-black rounded-[40px] p-3 shadow-2xl ring-4 ring-slate-800 flex flex-col relative overflow-hidden">
          {/* Top Speaker / Camera Notch */}
          <div className="w-28 h-4 bg-black rounded-full mx-auto mb-1 flex items-center justify-center z-20">
            <div className="w-3 h-3 rounded-full bg-slate-900 mr-2" />
            <div className="w-10 h-1 bg-slate-800 rounded-full" />
          </div>

          {/* Screen Content */}
          <div className="w-full h-full bg-slate-50 rounded-[30px] overflow-y-auto overflow-x-hidden border border-slate-800 text-slate-900 relative">
            <CustomerReviewPage
              businessSlug={business.slug}
              qrSlug={qrCode.slug}
              isSimulatorPreview={true}
              mockData={mockData}
            />
          </div>

          {/* Bottom Home Indicator */}
          <div className="w-28 h-1 bg-slate-600 rounded-full mx-auto mt-2 shrink-0" />
        </div>
      </div>
    </div>
  );
};
