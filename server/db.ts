import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { User, Business, QRCodeItem, QRCodeStyling, AnalyticsEvent, AuditLog, AnalyticsSummary } from '../src/types';

interface DatabaseSchema {
  users: (User & { password_hash: string })[];
  businesses: Business[];
  qr_codes: QRCodeItem[];
  analytics_events: AnalyticsEvent[];
  audit_logs: AuditLog[];
  password_resets: {
    id: string;
    user_id: string;
    token: string;
    expires_at: string;
  }[];
}

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'database.json');

export function sanitizeReviewUrl(url: string | undefined): string {
  if (!url) return '';
  let u = url.trim();
  if (/^\d{10,25}$/.test(u)) {
    return `https://search.google.com/local/writereview?ludocid=${u}`;
  }
  if (/^ChIJ[A-Za-z0-9_-]{20,}$/.test(u)) {
    return `https://search.google.com/local/writereview?placeid=${u}`;
  }
  if (u && !u.startsWith('http://') && !u.startsWith('https://')) {
    u = `https://${u}`;
  }
  // Auto-fix invalid numeric placeid parameters (which return Google 404) to ludocid
  const numMatch = u.match(/[?&]placeid=(\d{10,25})(?:&|$)/i);
  if (numMatch) {
    u = `https://search.google.com/local/writereview?ludocid=${numMatch[1]}`;
  }
  return u;
}

class DatabaseManager {
  private data: DatabaseSchema = {
    users: [],
    businesses: [],
    qr_codes: [],
    analytics_events: [],
    audit_logs: [],
    password_resets: []
  };

  constructor() {
    this.init();
  }

  private init() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }

      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        this.data = JSON.parse(raw);
        // Normalize any business review URLs on boot
        if (this.data.businesses && Array.isArray(this.data.businesses)) {
          let modified = false;
          this.data.businesses.forEach(b => {
            if (b.google_review_url) {
              const sanitized = sanitizeReviewUrl(b.google_review_url);
              if (sanitized !== b.google_review_url) {
                b.google_review_url = sanitized;
                modified = true;
              }
            }
          });
          if (modified) {
            this.persist();
          }
        }
      } else {
        this.seedDemoData();
        this.persist();
      }
    } catch (err) {
      console.error('Error initializing database, seeding fallback:', err);
      this.seedDemoData();
    }
  }

  private persist() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to persist database to file:', err);
    }
  }

  private seedDemoData() {
    const demoUserId = 'usr_demo_001';
    const demoBusinessId = 'biz_roastery_001';
    const salt = bcrypt.genSaltSync(10);
    const passwordHash = bcrypt.hashSync('Password123!', salt);

    const now = new Date();
    const isoNow = now.toISOString();

    const demoUser: User & { password_hash: string } = {
      id: demoUserId,
      name: 'Elena Vance',
      email: 'demo@example.com',
      password_hash: passwordHash,
      created_at: new Date(now.getTime() - 30 * 24 * 3600 * 1000).toISOString(),
      updated_at: isoNow,
    };

    const demoBusiness: Business = {
      id: demoBusinessId,
      owner_id: demoUserId,
      name: 'Artisan Roastery & Kitchen',
      slug: 'artisan-roastery',
      logo_url: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=240&auto=format&fit=crop&q=80',
      address: '742 Evergreen Terrace, Downtown District',
      phone: '+1 (555) 382-9100',
      website: 'https://artisanroastery.example.com',
      // High-grade official Google review link format (works seamlessly)
      google_review_url: 'https://search.google.com/local/writereview?placeid=ChIJN1t_tDeuEmsRUsoyG83frY4',
      place_id: 'ChIJN1t_tDeuEmsRUsoyG83frY4',
      custom_headline: 'How was your experience with us?',
      custom_subtext: 'We value your genuine feedback. Please share your experience with our business on Google.',
      created_at: new Date(now.getTime() - 30 * 24 * 3600 * 1000).toISOString(),
      updated_at: isoNow,
    };

    const qrCodes: QRCodeItem[] = [
      {
        id: 'qr_reception_01',
        business_id: demoBusinessId,
        name: 'Main Reception & Host Desk',
        slug: 'reception',
        active: true,
        styling: {
          fgColor: '#0f172a',
          bgColor: '#ffffff',
          isTransparentBg: false,
          includeLogo: true,
          errorCorrectionLevel: 'H',
          frameStyle: 'standee-card',
          frameText: 'Scan to Review Us on Google'
        },
        created_at: new Date(now.getTime() - 25 * 24 * 3600 * 1000).toISOString(),
        updated_at: isoNow
      },
      {
        id: 'qr_billing_02',
        business_id: demoBusinessId,
        name: 'Billing Counter & POS',
        slug: 'billing-counter',
        active: true,
        styling: {
          fgColor: '#1e293b',
          bgColor: '#ffffff',
          isTransparentBg: false,
          includeLogo: true,
          errorCorrectionLevel: 'H',
          frameStyle: 'simple-badge',
          frameText: 'Rate Us On Google ★'
        },
        created_at: new Date(now.getTime() - 20 * 24 * 3600 * 1000).toISOString(),
        updated_at: isoNow
      },
      {
        id: 'qr_tables_03',
        business_id: demoBusinessId,
        name: 'Dining Table Tent Cards',
        slug: 'table-tents',
        active: true,
        styling: {
          fgColor: '#09090b',
          bgColor: '#ffffff',
          isTransparentBg: false,
          includeLogo: true,
          errorCorrectionLevel: 'H',
          frameStyle: 'standee-card',
          frameText: 'Enjoying your meal? Leave a Review'
        },
        created_at: new Date(now.getTime() - 15 * 24 * 3600 * 1000).toISOString(),
        updated_at: isoNow
      },
      {
        id: 'qr_packaging_04',
        business_id: demoBusinessId,
        name: 'Takeout Packaging Stickers',
        slug: 'takeout-packaging',
        active: true,
        styling: {
          fgColor: '#18181b',
          bgColor: '#ffffff',
          isTransparentBg: false,
          includeLogo: true,
          errorCorrectionLevel: 'H',
          frameStyle: 'simple-badge',
          frameText: 'Share Your Experience'
        },
        created_at: new Date(now.getTime() - 10 * 24 * 3600 * 1000).toISOString(),
        updated_at: isoNow
      },
      {
        id: 'qr_whatsapp_05',
        business_id: demoBusinessId,
        name: 'WhatsApp E-Receipt Campaign',
        slug: 'receipt-campaign',
        active: false,
        styling: {
          fgColor: '#0f172a',
          bgColor: '#ffffff',
          isTransparentBg: false,
          includeLogo: false,
          errorCorrectionLevel: 'H',
          frameStyle: 'none',
          frameText: ''
        },
        created_at: new Date(now.getTime() - 5 * 24 * 3600 * 1000).toISOString(),
        updated_at: isoNow
      }
    ];

    // Seed realistic legitimate analytics events over past 14 days
    const events: AnalyticsEvent[] = [];
    const devices: ('mobile' | 'desktop' | 'tablet')[] = ['mobile', 'mobile', 'mobile', 'mobile', 'desktop', 'tablet'];
    const qrMap = [
      { id: 'qr_reception_01', weight: 0.35 },
      { id: 'qr_billing_02', weight: 0.30 },
      { id: 'qr_tables_03', weight: 0.25 },
      { id: 'qr_packaging_04', weight: 0.10 },
    ];

    // Generate ~450 events across the past 14 days
    for (let day = 13; day >= 0; day--) {
      const dayDate = new Date(now.getTime() - day * 24 * 3600 * 1000);
      const dayBase = 22 + Math.floor(Math.sin(day) * 8);
      for (let i = 0; i < dayBase; i++) {
        const randQR = qrMap[Math.floor(Math.random() * qrMap.length)].id;
        const device = devices[Math.floor(Math.random() * devices.length)];
        const eventTime = new Date(dayDate.getTime() + Math.random() * 86400000).toISOString();
        
        // Scan event
        events.push({
          id: `evt_s_${day}_${i}`,
          qr_code_id: randQR,
          business_id: demoBusinessId,
          event_type: 'qr_scan',
          timestamp: eventTime,
          device_type: device,
          browser: 'Mobile Safari',
          os: 'iOS',
          referrer: 'QR Scan Camera'
        });

        // 90% view landing page
        if (Math.random() > 0.1) {
          events.push({
            id: `evt_v_${day}_${i}`,
            qr_code_id: randQR,
            business_id: demoBusinessId,
            event_type: 'landing_view',
            timestamp: new Date(new Date(eventTime).getTime() + 1200).toISOString(),
            device_type: device,
            browser: 'Mobile Safari',
            os: 'iOS',
            referrer: 'Direct'
          });

          // ~72% click Write a Google Review button
          if (Math.random() > 0.28) {
            events.push({
              id: `evt_c_${day}_${i}`,
              qr_code_id: randQR,
              business_id: demoBusinessId,
              event_type: 'review_button_click',
              timestamp: new Date(new Date(eventTime).getTime() + 4500).toISOString(),
              device_type: device,
              browser: 'Mobile Safari',
              os: 'iOS',
              referrer: 'Landing Page'
            });
          }
        }
      }
    }

    const auditLogs: AuditLog[] = [
      {
        id: 'aud_001',
        user_id: demoUserId,
        action: 'ACCOUNT_CREATED',
        details: 'Initial system demo setup created.',
        timestamp: new Date(now.getTime() - 30 * 24 * 3600 * 1000).toISOString()
      },
      {
        id: 'aud_002',
        user_id: demoUserId,
        action: 'BUSINESS_CONFIGURED',
        details: 'Google Review URL verified and activated.',
        timestamp: new Date(now.getTime() - 29 * 24 * 3600 * 1000).toISOString()
      },
      {
        id: 'aud_003',
        user_id: demoUserId,
        action: 'QR_CREATED',
        details: 'Created QR code for Main Reception & Host Desk.',
        timestamp: new Date(now.getTime() - 25 * 24 * 3600 * 1000).toISOString()
      }
    ];

    this.data = {
      users: [demoUser],
      businesses: [demoBusiness],
      qr_codes: qrCodes,
      analytics_events: events,
      audit_logs: auditLogs,
      password_resets: []
    };
  }

  // --- Users ---
  findUserByEmail(email: string) {
    const clean = email.trim().toLowerCase();
    return this.data.users.find(u => u.email.toLowerCase() === clean);
  }

  findUserById(id: string) {
    return this.data.users.find(u => u.id === id);
  }

  createUser(name: string, email: string, passwordHash: string): User {
    const newUser: User & { password_hash: string } = {
      id: `usr_${crypto.randomBytes(8).toString('hex')}`,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password_hash: passwordHash,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    this.data.users.push(newUser);
    this.persist();

    const { password_hash, ...user } = newUser;
    return user;
  }

  updateUserPassword(userId: string, newPasswordHash: string) {
    const user = this.data.users.find(u => u.id === userId);
    if (!user) return false;
    user.password_hash = newPasswordHash;
    user.updated_at = new Date().toISOString();
    this.persist();
    return true;
  }

  // --- Password Reset ---
  createPasswordResetToken(userId: string): string {
    const token = crypto.randomBytes(24).toString('hex');
    const expires_at = new Date(Date.now() + 3600000).toISOString(); // 1 hour
    this.data.password_resets.push({
      id: `pr_${crypto.randomBytes(6).toString('hex')}`,
      user_id: userId,
      token,
      expires_at
    });
    this.persist();
    return token;
  }

  findPasswordReset(token: string) {
    const now = new Date().toISOString();
    return this.data.password_resets.find(pr => pr.token === token && pr.expires_at > now);
  }

  deletePasswordReset(token: string) {
    this.data.password_resets = this.data.password_resets.filter(pr => pr.token !== token);
    this.persist();
  }

  // --- Businesses ---
  getBusinessByOwnerId(ownerId: string): Business | undefined {
    return this.data.businesses.find(b => b.owner_id === ownerId);
  }

  getBusinessById(id: string): Business | undefined {
    return this.data.businesses.find(b => b.id === id);
  }

  getBusinessBySlug(slug: string): Business | undefined {
    const clean = slug.toLowerCase().trim();
    return this.data.businesses.find(b => b.slug.toLowerCase() === clean);
  }

  createBusiness(ownerId: string, name: string, googleReviewUrl: string = ''): Business {
    const baseSlug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'my-business';
    let slug = baseSlug;
    let counter = 1;
    while (this.data.businesses.some(b => b.slug === slug)) {
      slug = `${baseSlug}-${counter++}`;
    }

    const cleanReviewUrl = sanitizeReviewUrl(googleReviewUrl);

    const business: Business = {
      id: `biz_${crypto.randomBytes(8).toString('hex')}`,
      owner_id: ownerId,
      name,
      slug,
      logo_url: '',
      address: '',
      phone: '',
      website: '',
      google_review_url: cleanReviewUrl,
      custom_headline: 'How was your experience with us?',
      custom_subtext: 'We value your genuine feedback. Please share your experience with our business on Google.',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    this.data.businesses.push(business);
    this.persist();
    return business;
  }

  updateBusiness(id: string, updates: Partial<Business>): Business | null {
    const idx = this.data.businesses.findIndex(b => b.id === id);
    if (idx === -1) return null;

    const current = this.data.businesses[idx];
    const sanitizedUpdates = { ...updates };
    if (sanitizedUpdates.google_review_url !== undefined) {
      sanitizedUpdates.google_review_url = sanitizeReviewUrl(sanitizedUpdates.google_review_url);
    }

    const updated: Business = {
      ...current,
      ...sanitizedUpdates,
      id: current.id,
      owner_id: current.owner_id,
      updated_at: new Date().toISOString()
    };

    // If slug changed, ensure uniqueness
    if (updates.slug && updates.slug !== current.slug) {
      const cleanSlug = updates.slug.toLowerCase().replace(/[^a-z0-9-]+/g, '-');
      const conflict = this.data.businesses.find(b => b.slug === cleanSlug && b.id !== id);
      if (!conflict) {
        updated.slug = cleanSlug;
      }
    }

    this.data.businesses[idx] = updated;
    this.persist();
    return updated;
  }

  // --- QR Codes ---
  getQRCodesByBusinessId(businessId: string): QRCodeItem[] {
    return this.data.qr_codes
      .filter(qr => qr.business_id === businessId)
      .map(qr => {
        const scans = this.data.analytics_events.filter(e => e.qr_code_id === qr.id && e.event_type === 'qr_scan').length;
        const clicks = this.data.analytics_events.filter(e => e.qr_code_id === qr.id && e.event_type === 'review_button_click').length;
        const rate = scans > 0 ? Math.round((clicks / scans) * 1000) / 10 : 0;
        return {
          ...qr,
          total_scans: scans,
          total_clicks: clicks,
          click_rate: rate
        };
      });
  }

  getQRCodeById(id: string): QRCodeItem | undefined {
    return this.data.qr_codes.find(qr => qr.id === id);
  }

  getQRCodeByBusinessAndSlug(businessId: string, slug: string): QRCodeItem | undefined {
    const clean = slug.toLowerCase().trim();
    return this.data.qr_codes.find(qr => qr.business_id === businessId && qr.slug.toLowerCase() === clean);
  }

  createQRCode(businessId: string, name: string, slugInput?: string, stylingInput?: Partial<QRCodeStyling>): QRCodeItem {
    const baseSlug = (slugInput || name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || `qr-${Date.now().toString(36)}`;
    let slug = baseSlug;
    let counter = 1;
    while (this.data.qr_codes.some(qr => qr.business_id === businessId && qr.slug === slug)) {
      slug = `${baseSlug}-${counter++}`;
    }

    const defaultStyling: QRCodeStyling = {
      fgColor: '#0f172a',
      bgColor: '#ffffff',
      isTransparentBg: false,
      includeLogo: true,
      errorCorrectionLevel: 'H',
      frameStyle: 'standee-card',
      frameText: 'Scan to Review Us on Google'
    };

    const qr: QRCodeItem = {
      id: `qr_${crypto.randomBytes(8).toString('hex')}`,
      business_id: businessId,
      name,
      slug,
      active: true,
      styling: {
        ...defaultStyling,
        ...stylingInput
      },
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    this.data.qr_codes.push(qr);
    this.persist();
    return qr;
  }

  updateQRCode(id: string, updates: Partial<QRCodeItem>): QRCodeItem | null {
    const idx = this.data.qr_codes.findIndex(qr => qr.id === id);
    if (idx === -1) return null;

    const current = this.data.qr_codes[idx];
    const updated: QRCodeItem = {
      ...current,
      ...updates,
      id: current.id,
      business_id: current.business_id,
      updated_at: new Date().toISOString()
    };

    if (updates.styling) {
      updated.styling = {
        ...current.styling,
        ...updates.styling
      };
    }

    this.data.qr_codes[idx] = updated;
    this.persist();
    return updated;
  }

  deleteQRCode(id: string, businessId: string): boolean {
    const initialLen = this.data.qr_codes.length;
    this.data.qr_codes = this.data.qr_codes.filter(qr => !(qr.id === id && qr.business_id === businessId));
    if (this.data.qr_codes.length !== initialLen) {
      this.persist();
      return true;
    }
    return false;
  }

  // --- Analytics Events ---
  recordEvent(event: Omit<AnalyticsEvent, 'id' | 'timestamp'>): AnalyticsEvent {
    const newEvent: AnalyticsEvent = {
      id: `evt_${crypto.randomBytes(8).toString('hex')}`,
      ...event,
      timestamp: new Date().toISOString()
    };

    this.data.analytics_events.push(newEvent);
    // Keep max 50,000 events to prevent unbounded growth in storage
    if (this.data.analytics_events.length > 50000) {
      this.data.analytics_events = this.data.analytics_events.slice(-40000);
    }
    this.persist();
    return newEvent;
  }

  getAnalyticsSummary(businessId: string): AnalyticsSummary {
    const qrCodes = this.data.qr_codes.filter(qr => qr.business_id === businessId);
    const qrIds = new Set(qrCodes.map(qr => qr.id));
    const events = this.data.analytics_events.filter(e => e.business_id === businessId || qrIds.has(e.qr_code_id));

    const scans = events.filter(e => e.event_type === 'qr_scan').length;
    const views = events.filter(e => e.event_type === 'landing_view').length;
    const clicks = events.filter(e => e.event_type === 'review_button_click').length;
    const clickRate = scans > 0 ? Math.round((clicks / scans) * 10000) / 100 : 0;

    // Daily stats (last 14 days)
    const dailyMap = new Map<string, { scans: number; clicks: number }>();
    const now = new Date();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 3600 * 1000);
      const key = d.toISOString().split('T')[0];
      dailyMap.set(key, { scans: 0, clicks: 0 });
    }

    // Monthly stats (last 6 months)
    const monthlyMap = new Map<string, { scans: number; clicks: number }>();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = d.toLocaleString('en-US', { month: 'short', year: 'numeric' });
      monthlyMap.set(key, { scans: 0, clicks: 0 });
    }

    // Device breakdown
    const deviceCounts: Record<string, number> = { mobile: 0, desktop: 0, tablet: 0, unknown: 0 };

    for (const evt of events) {
      const dateKey = evt.timestamp.split('T')[0];
      if (dailyMap.has(dateKey)) {
        const item = dailyMap.get(dateKey)!;
        if (evt.event_type === 'qr_scan') item.scans++;
        if (evt.event_type === 'review_button_click') item.clicks++;
      }

      const evtDate = new Date(evt.timestamp);
      const monthKey = evtDate.toLocaleString('en-US', { month: 'short', year: 'numeric' });
      if (monthlyMap.has(monthKey)) {
        const item = monthlyMap.get(monthKey)!;
        if (evt.event_type === 'qr_scan') item.scans++;
        if (evt.event_type === 'review_button_click') item.clicks++;
      }

      const dev = evt.device_type || 'mobile';
      deviceCounts[dev] = (deviceCounts[dev] || 0) + 1;
    }

    const totalDevEvents = Object.values(deviceCounts).reduce((a, b) => a + b, 0) || 1;
    const device_breakdown = [
      { device: 'Mobile', count: deviceCounts.mobile || 0, percentage: Math.round(((deviceCounts.mobile || 0) / totalDevEvents) * 100) },
      { device: 'Desktop', count: deviceCounts.desktop || 0, percentage: Math.round(((deviceCounts.desktop || 0) / totalDevEvents) * 100) },
      { device: 'Tablet', count: deviceCounts.tablet || 0, percentage: Math.round(((deviceCounts.tablet || 0) / totalDevEvents) * 100) },
    ];

    const qr_performance = qrCodes.map(qr => {
      const qScans = events.filter(e => e.qr_code_id === qr.id && e.event_type === 'qr_scan').length;
      const qClicks = events.filter(e => e.qr_code_id === qr.id && e.event_type === 'review_button_click').length;
      const ctr = qScans > 0 ? Math.round((qClicks / qScans) * 1000) / 10 : 0;
      return {
        id: qr.id,
        name: qr.name,
        slug: qr.slug,
        active: qr.active,
        scans: qScans,
        clicks: qClicks,
        ctr
      };
    });

    return {
      total_scans: scans,
      total_landing_views: views,
      total_review_clicks: clicks,
      click_through_rate: clickRate,
      active_qr_count: qrCodes.filter(q => q.active).length,
      total_qr_count: qrCodes.length,
      daily_stats: Array.from(dailyMap.entries()).map(([date, data]) => ({
        date: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        scans: data.scans,
        clicks: data.clicks
      })),
      monthly_stats: Array.from(monthlyMap.entries()).map(([month, data]) => ({
        month,
        scans: data.scans,
        clicks: data.clicks
      })),
      device_breakdown,
      qr_performance
    };
  }

  // --- Audit Logs ---
  addAuditLog(userId: string, action: string, details: string) {
    const log: AuditLog = {
      id: `aud_${crypto.randomBytes(8).toString('hex')}`,
      user_id: userId,
      action,
      details,
      timestamp: new Date().toISOString()
    };
    this.data.audit_logs.unshift(log);
    if (this.data.audit_logs.length > 500) {
      this.data.audit_logs = this.data.audit_logs.slice(0, 500);
    }
    this.persist();
    return log;
  }

  getAuditLogs(userId: string): AuditLog[] {
    return this.data.audit_logs.filter(l => l.user_id === userId);
  }
}

export const db = new DatabaseManager();
