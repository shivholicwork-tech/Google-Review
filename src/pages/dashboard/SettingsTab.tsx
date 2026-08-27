import React, { useState } from 'react';
import { 
  Building2, 
  Globe, 
  Phone, 
  MapPin, 
  Star, 
  Upload, 
  ExternalLink, 
  Check, 
  AlertCircle, 
  Key, 
  ShieldCheck, 
  HelpCircle,
  Sparkles,
  Search,
  CheckCircle2,
  Info,
  Wand2,
  Compass
} from 'lucide-react';
import { Business } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { cleanAndNormalizeGoogleReviewUrl } from '../../lib/googleLinkHelper';

interface SettingsTabProps {
  business: Business;
  onRefresh: () => void;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({ business, onRefresh }) => {
  const { updateBusiness } = useAuth();

  // Business Details State
  const [name, setName] = useState(business.name || '');
  const [slug, setSlug] = useState(business.slug || '');
  const [logoUrl, setLogoUrl] = useState(business.logo_url || '');
  const [address, setAddress] = useState(business.address || '');
  const [phone, setPhone] = useState(business.phone || '');
  const [website, setWebsite] = useState(business.website || '');
  const [googleReviewUrl, setGoogleReviewUrl] = useState(business.google_review_url || '');
  const [placeId, setPlaceId] = useState(business.place_id || '');
  const [customHeadline, setCustomHeadline] = useState(business.custom_headline || 'How was your experience with us?');
  const [customSubtext, setCustomSubtext] = useState(
    business.custom_subtext || 'We value your genuine feedback. Please share your experience with our business on Google.'
  );

  // Status & Feedback
  const [isSaving, setIsSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showGuide, setShowGuide] = useState(false);

  // Password Change State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Realtime URL analysis
  const urlAnalysis = cleanAndNormalizeGoogleReviewUrl(googleReviewUrl, name, address);

  // Place ID Builder helper
  const handleApplyPlaceIdOrCID = () => {
    if (!placeId.trim()) return;
    const cleanId = placeId.trim();
    const result = cleanAndNormalizeGoogleReviewUrl(cleanId, name, address);
    setGoogleReviewUrl(result.cleanedUrl);
  };

  // Generate Google Maps Search Link
  const handleGenerateMapsSearchLink = () => {
    const query = [name, address].filter(Boolean).join(' ');
    if (!query) return;
    const searchUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
    setGoogleReviewUrl(searchUrl);
  };

  // Auto-apply clean URL
  const handleApplyNormalizedUrl = () => {
    if (urlAnalysis.cleanedUrl) {
      setGoogleReviewUrl(urlAnalysis.cleanedUrl);
    }
  };

  // Handle Logo file upload conversion
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setErrorMessage('Logo image size should be less than 2MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setLogoUrl(event.target.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSuccessMessage(null);
    setErrorMessage(null);

    // Ensure we save the sanitized, non-404 URL
    const sanitizedUrl = urlAnalysis.cleanedUrl || googleReviewUrl.trim();

    const res = await updateBusiness({
      name: name.trim(),
      slug: slug.trim(),
      logo_url: logoUrl.trim(),
      address: address.trim(),
      phone: phone.trim(),
      website: website.trim(),
      google_review_url: sanitizedUrl,
      place_id: placeId.trim(),
      custom_headline: customHeadline.trim(),
      custom_subtext: customSubtext.trim()
    });

    setIsSaving(false);
    if (res.success) {
      setSuccessMessage('Business profile and review link updated successfully!');
      setGoogleReviewUrl(sanitizedUrl);
      onRefresh();
      setTimeout(() => setSuccessMessage(null), 3500);
    } else {
      setErrorMessage(res.error || 'Failed to update business profile.');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      setPasswordMsg({ type: 'error', text: 'New password must be at least 8 characters long.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMsg({ type: 'error', text: 'New passwords do not match.' });
      return;
    }

    setIsChangingPassword(true);
    setPasswordMsg(null);

    const token = localStorage.getItem('g_review_token');
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ currentPassword, newPassword })
      });

      const data = await res.json();
      if (!res.ok) {
        setPasswordMsg({ type: 'error', text: data.error || 'Password update failed.' });
      } else {
        setPasswordMsg({ type: 'success', text: 'Password changed successfully!' });
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch (err: any) {
      setPasswordMsg({ type: 'error', text: err.message || 'Network error.' });
    } finally {
      setIsChangingPassword(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl font-sans">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-slate-900">Business Profile & Integration</h1>
        <p className="text-xs text-slate-500">
          Configure business details, Google Business Review links, and customer landing page copy.
        </p>
      </div>

      {successMessage && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-semibold flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-600" />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleSaveProfile} className="space-y-6">
        {/* Section 1: Business Identity */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Building2 className="w-4 h-4 text-slate-700" />
            <h2 className="text-sm font-bold text-slate-900">Business Identity & Contact</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Business Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Artisan Roastery & Kitchen"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                URL Identifier / Slug
              </label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                placeholder="artisan-roastery"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-slate-900"
                required
              />
            </div>
          </div>

          {/* Logo Uploader */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Business Logo
            </label>
            <div className="flex items-center gap-4">
              {logoUrl ? (
                <div className="w-16 h-16 rounded-xl border border-slate-200 overflow-hidden bg-slate-50 shrink-0">
                  <img src={logoUrl} alt="Logo" className="w-full h-full object-cover" />
                </div>
              ) : (
                <div className="w-16 h-16 rounded-xl bg-slate-100 text-slate-400 font-bold flex items-center justify-center border border-slate-200 shrink-0 text-xl">
                  {name.charAt(0) || 'B'}
                </div>
              )}
              <div className="flex-1 space-y-2">
                <input
                  type="text"
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  placeholder="https://example.com/logo.png or upload image below"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-medium cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Image File</span>
                  <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                </label>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Address
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="742 Evergreen Terrace"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Phone Number
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 (555) 019-2834"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Website
              </label>
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Google Review URL Integration */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
              <h2 className="text-sm font-bold text-slate-900">Google Business Review Link</h2>
            </div>
            {googleReviewUrl && (
              <a
                href={urlAnalysis.cleanedUrl || googleReviewUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold border border-blue-200 transition-colors"
              >
                <span>Test Live Review Link</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>

          {/* URL Input */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                Configured Google Review URL *
              </label>
              <button
                type="button"
                onClick={() => setShowGuide(!showGuide)}
                className="text-xs font-medium text-slate-500 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>How to get your exact review link?</span>
              </button>
            </div>

            <input
              type="text"
              value={googleReviewUrl}
              onChange={(e) => setGoogleReviewUrl(e.target.value)}
              placeholder="https://g.page/r/.../review or https://search.google.com/local/writereview?placeid=... or CID"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-slate-900"
              required
            />

            {/* URL Status & Auto-Fix Banner */}
            <div className="mt-2.5 space-y-2">
              {googleReviewUrl && (
                <div className={`p-3 rounded-xl border text-xs flex items-start justify-between gap-3 ${
                  urlAnalysis.isAutoFixed
                    ? 'bg-amber-50/90 border-amber-200 text-amber-900'
                    : urlAnalysis.isValid
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}>
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold">
                      {urlAnalysis.isValid ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <Info className="w-4 h-4 text-amber-600 shrink-0" />
                      )}
                      <span>Format: {urlAnalysis.typeLabel}</span>
                    </div>
                    <p className="text-[11px] leading-relaxed opacity-90">{urlAnalysis.statusMessage}</p>
                    {urlAnalysis.isAutoFixed && (
                      <p className="text-[11px] font-mono font-medium text-amber-950 bg-amber-100/60 p-1.5 rounded-lg break-all">
                        Zero-404 Safe URL: {urlAnalysis.cleanedUrl}
                      </p>
                    )}
                  </div>

                  {urlAnalysis.isAutoFixed && urlAnalysis.cleanedUrl !== googleReviewUrl && (
                    <button
                      type="button"
                      onClick={handleApplyNormalizedUrl}
                      className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold shrink-0 transition-colors cursor-pointer"
                    >
                      Apply Fix
                    </button>
                  )}
                </div>
              )}

              <p className="text-[11px] text-slate-500">
                This is the exact destination URL where customers write their review. You can change this anytime without reprinting your QR codes!
              </p>
            </div>
          </div>

          {/* Guide Accordion */}
          {showGuide && (
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <Info className="w-4 h-4 text-blue-600" />
                <span>How to get your official Google Review Link in 3 steps:</span>
              </div>
              <ol className="list-decimal list-inside text-xs text-slate-600 space-y-2 leading-relaxed">
                <li>
                  <span className="font-semibold text-slate-800">Open Google:</span> Search for your business name on Google while logged into your Google Business account.
                </li>
                <li>
                  <span className="font-semibold text-slate-800">Click &quot;Ask for reviews&quot;:</span> In your Business Profile manager card, click the <span className="font-medium text-slate-800">&quot;Ask for reviews&quot;</span> button.
                </li>
                <li>
                  <span className="font-semibold text-slate-800">Copy & Paste:</span> Copy the review link provided by Google (e.g. <code>https://g.page/r/.../review</code>) and paste it into the field above!
                </li>
              </ol>
            </div>
          )}

          {/* Place ID or Numeric CID Helper */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                <Wand2 className="w-3.5 h-3.5 text-slate-700" />
                <span>Google Place ID or Numeric CID Quick Helper</span>
              </div>
              <button
                type="button"
                onClick={handleGenerateMapsSearchLink}
                className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1 underline underline-offset-2 cursor-pointer"
              >
                <Search className="w-3 h-3" />
                <span>Auto-generate from Business Name & Address</span>
              </button>
            </div>

            <p className="text-[11px] text-slate-500 leading-relaxed">
              Enter your Google Place ID (e.g. <code>ChIJN1t_tDeuEmsRUsoyG83frY4</code>) or numeric CID (e.g. <code>10314025878877269257</code>) to build the zero-404 review link:
            </p>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={placeId}
                onChange={(e) => setPlaceId(e.target.value)}
                placeholder="e.g. ChIJN1t_tDeuEmsRUsoyG83frY4 or 10314025878877269257"
                className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
              <button
                type="button"
                onClick={handleApplyPlaceIdOrCID}
                className="px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
              >
                Generate Link
              </button>
            </div>
          </div>
        </div>

        {/* Section 3: Customer Landing Page Copy */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Sparkles className="w-4 h-4 text-slate-700" />
            <h2 className="text-sm font-bold text-slate-900">Customer Landing Page Content</h2>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Main Headline
            </label>
            <input
              type="text"
              value={customHeadline}
              onChange={(e) => setCustomHeadline(e.target.value)}
              placeholder="How was your experience with us?"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Supporting Body Text
            </label>
            <textarea
              rows={2}
              value={customSubtext}
              onChange={(e) => setCustomSubtext(e.target.value)}
              placeholder="We value your genuine feedback. Please share your experience with our business on Google."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSaving}
            className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer flex items-center gap-2"
          >
            {isSaving ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Saving Profile...</span>
              </>
            ) : (
              <span>Save Business Settings</span>
            )}
          </button>
        </div>
      </form>

      {/* Section 4: Security & Password */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <Key className="w-4 h-4 text-slate-700" />
          <h2 className="text-sm font-bold text-slate-900">Security & Account Password</h2>
        </div>

        {passwordMsg && (
          <div
            className={`p-3 rounded-xl text-xs font-medium flex items-center gap-2 ${
              passwordMsg.type === 'success'
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                : 'bg-red-50 border border-red-200 text-red-800'
            }`}
          >
            {passwordMsg.type === 'success' ? (
              <Check className="w-4 h-4 text-emerald-600" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-600" />
            )}
            <span>{passwordMsg.text}</span>
          </div>
        )}

        <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Current Password
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                New Password
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 8 characters"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Confirm New Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat new password"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isChangingPassword}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition-colors cursor-pointer"
          >
            {isChangingPassword ? 'Updating Password...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
};
