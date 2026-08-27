import React, { useState, useEffect } from 'react';
import { Star, ExternalLink, ShieldCheck, MapPin, Phone, Globe, Sparkles, CheckCircle2, ArrowRight, AlertCircle, Compass } from 'lucide-react';
import { PublicReviewPageData } from '../types';
import { InactiveQRPage } from './InactiveQRPage';
import { cleanAndNormalizeGoogleReviewUrl } from '../lib/googleLinkHelper';

interface CustomerReviewPageProps {
  businessSlug: string;
  qrSlug: string;
  isSimulatorPreview?: boolean;
  mockData?: PublicReviewPageData;
}

export const CustomerReviewPage: React.FC<CustomerReviewPageProps> = ({
  businessSlug,
  qrSlug,
  isSimulatorPreview = false,
  mockData
}) => {
  const [data, setData] = useState<PublicReviewPageData | null>(mockData || null);
  const [loading, setLoading] = useState(!mockData);
  const [errorStatus, setErrorStatus] = useState<'inactive' | 'not_found' | 'no_url' | null>(null);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [selectedRating, setSelectedRating] = useState<number>(5);
  const [resolvedReviewUrl, setResolvedReviewUrl] = useState<string>('');

  useEffect(() => {
    if (mockData) {
      setData(mockData);
      const clean = cleanAndNormalizeGoogleReviewUrl(
        mockData.business.google_review_url,
        mockData.business.name,
        mockData.business.address
      );
      setResolvedReviewUrl(clean.cleanedUrl);
      setLoading(false);
      return;
    }

    const fetchData = async () => {
      try {
        setLoading(true);
        const res = await fetch(`/api/public/data/${businessSlug}/${qrSlug}?scan=1`);
        if (!res.ok) {
          if (res.status === 404) {
            setErrorStatus('not_found');
          } else {
            setErrorStatus('inactive');
          }
          return;
        }

        const json: PublicReviewPageData = await res.json();
        if (!json.qr_code.active) {
          setErrorStatus('inactive');
        } else {
          // Resolve and sanitize the Google URL so that invalid numeric placeids don't 404
          const clean = cleanAndNormalizeGoogleReviewUrl(
            json.business.google_review_url,
            json.business.name,
            json.business.address
          );
          setResolvedReviewUrl(clean.cleanedUrl);
          setData(json);
        }
      } catch (err) {
        console.error('Error fetching review portal data:', err);
        setErrorStatus('not_found');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [businessSlug, qrSlug, mockData]);

  const handleWriteGoogleReview = (directUrlOverride?: string) => {
    if (!data) return;

    // Use sanitized URL or compute fallback
    const targetUrl = directUrlOverride || resolvedReviewUrl || cleanAndNormalizeGoogleReviewUrl(
      data.business.google_review_url,
      data.business.name,
      data.business.address
    ).cleanedUrl;

    if (!targetUrl) return;

    setIsRedirecting(true);

    // Track click event asynchronously
    if (!isSimulatorPreview) {
      try {
        fetch('/api/public/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            qrCodeId: data.qr_code.id,
            businessId: '',
            eventType: 'review_button_click'
          }),
          keepalive: true
        });
      } catch (err) {
        console.error('Error reporting click event:', err);
      }
    }

    // Direct user to Google's official review page
    setTimeout(() => {
      if (isSimulatorPreview) {
        window.open(targetUrl, '_blank');
        setIsRedirecting(false);
      } else {
        window.location.href = targetUrl;
      }
    }, 250);
  };

  const handleStarSelect = (star: number) => {
    setSelectedRating(star);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3 text-slate-500">
          <div className="w-8 h-8 border-3 border-slate-300 border-t-blue-600 rounded-full animate-spin" />
          <span className="text-sm font-medium">Connecting to review portal...</span>
        </div>
      </div>
    );
  }

  if (errorStatus) {
    return <InactiveQRPage reason={errorStatus} businessName={data?.business.name} />;
  }

  if (!data) return null;

  const { business, qr_code } = data;
  const mapsSearchFallback = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([business.name, business.address].filter(Boolean).join(' '))}`;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col justify-between selection:bg-blue-100 font-sans antialiased">
      {/* Top Banner / Verification Header */}
      <div className="bg-white border-b border-slate-200 py-2.5 px-4 sticky top-0 z-10 shadow-xs">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200/80">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>Verified Google Review Page</span>
          </div>
          <span className="text-[11px] text-slate-500 font-mono tracking-tight">{qr_code.name}</span>
        </div>
      </div>

      {/* Main Review Card Container */}
      <main className="flex-1 max-w-md w-full mx-auto p-4 sm:p-6 flex flex-col justify-center">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 text-center relative overflow-hidden">
          {/* Subtle Google Top Color Accent */}
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-500 via-red-500 via-amber-400 to-emerald-500" />

          {/* Business Logo */}
          <div className="mb-5 flex justify-center">
            {business.logo_url ? (
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border border-slate-200 shadow-xs overflow-hidden bg-slate-50 flex items-center justify-center p-1">
                <img
                  src={business.logo_url}
                  alt={business.name}
                  className="w-full h-full object-cover rounded-xl"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    (e.currentTarget as HTMLElement).style.display = 'none';
                  }}
                />
              </div>
            ) : (
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 text-white font-bold text-3xl flex items-center justify-center shadow-xs border border-slate-200">
                {business.name.charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          {/* Business Name & Details */}
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mb-1.5 tracking-tight">
            {business.name}
          </h1>

          {business.address && (
            <p className="text-xs text-slate-500 flex items-center justify-center gap-1 mb-4 max-w-xs mx-auto">
              <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400" />
              <span className="truncate">{business.address}</span>
            </p>
          )}

          {/* Interactive Star Rating Selector */}
          <div className="my-5 py-4 px-3 bg-slate-50 rounded-xl border border-slate-200">
            <h2 className="text-sm sm:text-base font-semibold text-slate-800 mb-2.5">
              {business.custom_headline || 'How was your experience with us?'}
            </h2>

            <div className="flex items-center justify-center gap-2 mb-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => handleStarSelect(star)}
                  className="p-1 rounded-lg hover:scale-110 active:scale-95 transition-transform focus:outline-none cursor-pointer"
                  aria-label={`Rate ${star} star`}
                >
                  <Star
                    className={`w-8 h-8 sm:w-9 sm:h-9 transition-colors ${
                      star <= selectedRating
                        ? 'fill-amber-400 text-amber-400 drop-shadow-xs'
                        : 'fill-slate-200 text-slate-200'
                    }`}
                  />
                </button>
              ))}
            </div>

            <p className="text-xs font-semibold text-amber-800 mt-1">
              {selectedRating === 5 && '★★★★★ Excellent Experience'}
              {selectedRating === 4 && '★★★★☆ Great Experience'}
              {selectedRating === 3 && '★★★☆☆ Good Experience'}
              {selectedRating === 2 && '★★☆☆☆ Average Experience'}
              {selectedRating === 1 && '★☆☆☆☆ Needs Improvement'}
            </p>
          </div>

          {/* Supportive Text */}
          <p className="text-xs sm:text-sm text-slate-600 mb-6 leading-relaxed px-2">
            {business.custom_subtext ||
              'We value your genuine feedback. Please share your experience with our business on Google.'}
          </p>

          {/* Primary Call to Action Button */}
          <div className="space-y-2.5">
            <button
              onClick={() => handleWriteGoogleReview()}
              disabled={isRedirecting}
              id="write-google-review-btn"
              className="w-full group relative flex items-center justify-center gap-2.5 py-4 px-6 rounded-xl bg-slate-900 hover:bg-slate-800 active:bg-slate-950 text-white font-semibold text-base sm:text-lg shadow-sm hover:shadow-md transition-all duration-150 transform active:scale-[0.99] cursor-pointer"
            >
              {isRedirecting ? (
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Opening Google Review Form...</span>
                </div>
              ) : (
                <>
                  <Star className="w-5 h-5 fill-amber-400 text-amber-400 shrink-0" />
                  <span>WRITE A GOOGLE REVIEW</span>
                  <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-white transition-colors shrink-0" />
                </>
              )}
            </button>

            {/* Direct fallback option to Google Maps listing */}
            <button
              type="button"
              onClick={() => handleWriteGoogleReview(mapsSearchFallback)}
              className="w-full py-2 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 text-xs font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5 text-slate-400" />
              <span>Or Open on Google Maps Directly</span>
            </button>
          </div>

          {/* Genuine Review Reassurance Badge */}
          <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-center gap-1.5 text-xs text-slate-500">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Opens official Google page for your review</span>
          </div>
        </div>

        {/* Contact Links if provided */}
        {(business.phone || business.website) && (
          <div className="mt-4 flex items-center justify-center gap-4 text-xs text-slate-500">
            {business.phone && (
              <a
                href={`tel:${business.phone}`}
                className="flex items-center gap-1 hover:text-slate-900 transition-colors font-medium"
              >
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                <span>{business.phone}</span>
              </a>
            )}
            {business.website && (
              <a
                href={business.website}
                target="_blank"
                rel="noreferrer noopener"
                className="flex items-center gap-1 hover:text-slate-900 transition-colors font-medium"
              >
                <Globe className="w-3.5 h-3.5 text-slate-400" />
                <span>Visit Website</span>
              </a>
            )}
          </div>
        )}
      </main>

      {/* Trust & Genuine Policy Footer */}
      <footer className="py-4 px-4 text-center text-xs text-slate-400 border-t border-slate-200 bg-white/70 backdrop-blur-xs">
        <div className="max-w-md mx-auto space-y-1">
          <p className="font-semibold text-slate-600">
            Genuine Feedback Portal • Direct to Google Business
          </p>
          <p className="text-[11px] text-slate-500 leading-tight">
            We adhere strictly to Google’s review guidelines. Customers write and submit their genuine feedback directly on Google.
          </p>
        </div>
      </footer>
    </div>
  );
};

