export interface User {
  id: string;
  name: string;
  email: string;
  created_at: string;
  updated_at: string;
}

export interface Business {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  logo_url: string;
  address: string;
  phone: string;
  website: string;
  google_review_url: string;
  place_id?: string;
  custom_headline: string;
  custom_subtext: string;
  created_at: string;
  updated_at: string;
}

export interface QRCodeStyling {
  fgColor: string;
  bgColor: string;
  isTransparentBg: boolean;
  includeLogo: boolean;
  errorCorrectionLevel: 'L' | 'M' | 'Q' | 'H';
  frameStyle: 'none' | 'simple-badge' | 'standee-card' | 'modern-dark';
  frameText: string;
}

export interface QRCodeItem {
  id: string;
  business_id: string;
  name: string;
  slug: string;
  active: boolean;
  styling: QRCodeStyling;
  created_at: string;
  updated_at: string;
  // Computed fields
  total_scans?: number;
  total_clicks?: number;
  click_rate?: number;
}

export type EventType = 'qr_scan' | 'landing_view' | 'review_button_click';

export interface AnalyticsEvent {
  id: string;
  qr_code_id: string;
  business_id: string;
  event_type: EventType;
  timestamp: string;
  device_type: 'mobile' | 'desktop' | 'tablet' | 'unknown';
  browser: string;
  os: string;
  referrer: string;
  privacy_ip_hash?: string;
}

export interface AuditLog {
  id: string;
  user_id: string;
  action: string;
  details: string;
  timestamp: string;
}

export interface AnalyticsSummary {
  total_scans: number;
  total_landing_views: number;
  total_review_clicks: number;
  click_through_rate: number;
  active_qr_count: number;
  total_qr_count: number;
  daily_stats: {
    date: string;
    scans: number;
    clicks: number;
  }[];
  monthly_stats: {
    month: string;
    scans: number;
    clicks: number;
  }[];
  device_breakdown: {
    device: string;
    count: number;
    percentage: number;
  }[];
  qr_performance: {
    id: string;
    name: string;
    slug: string;
    active: boolean;
    scans: number;
    clicks: number;
    ctr: number;
  }[];
}

export interface PublicReviewPageData {
  business: {
    name: string;
    logo_url: string;
    address: string;
    phone: string;
    website: string;
    custom_headline: string;
    custom_subtext: string;
    google_review_url: string;
  };
  qr_code: {
    id: string;
    name: string;
    slug: string;
    active: boolean;
  };
}
