import { Router, Request, Response } from 'express';
import { db } from '../db';
import { EventType } from '../../src/types';

const router = Router();

function parseUserAgent(ua: string = ''): { device_type: 'mobile' | 'desktop' | 'tablet'; browser: string; os: string } {
  const lower = ua.toLowerCase();
  let device_type: 'mobile' | 'desktop' | 'tablet' = 'desktop';

  if (/tablet|ipad|playbook|silk/i.test(lower)) {
    device_type = 'tablet';
  } else if (/mobile|iphone|ipod|android.*mobile|blackberry|phone/i.test(lower)) {
    device_type = 'mobile';
  }

  let browser = 'Unknown';
  if (/chrome|crios/i.test(lower) && !/edg|opr/i.test(lower)) browser = 'Chrome';
  else if (/safari/i.test(lower) && !/chrome|crios/i.test(lower)) browser = 'Safari';
  else if (/firefox|fxios/i.test(lower)) browser = 'Firefox';
  else if (/edg/i.test(lower)) browser = 'Edge';
  else if (/opera|opr/i.test(lower)) browser = 'Opera';

  let os = 'Unknown';
  if (/iphone|ipad|ipod/i.test(lower)) os = 'iOS';
  else if (/android/i.test(lower)) os = 'Android';
  else if (/macintosh|mac os x/i.test(lower)) os = 'macOS';
  else if (/windows/i.test(lower)) os = 'Windows';
  else if (/linux/i.test(lower)) os = 'Linux';

  return { device_type, browser, os };
}

// Get public review landing page data and auto-log visit
router.get('/data/:businessSlug/:qrSlug', (req: Request, res: Response) => {
  const { businessSlug, qrSlug } = req.params;
  const isDirectScan = req.query.scan === '1';

  const business = db.getBusinessBySlug(businessSlug);
  if (!business) {
    return res.status(404).json({ error: 'Business not found. Please verify the URL.' });
  }

  const qrCode = db.getQRCodeByBusinessAndSlug(business.id, qrSlug);
  if (!qrCode) {
    return res.status(404).json({ error: 'QR Code not found or removed.', businessName: business.name });
  }

  // Parse UA & Privacy-safe metadata
  const ua = req.headers['user-agent'] || '';
  const { device_type, browser, os } = parseUserAgent(ua);
  const referrer = (req.headers['referer'] || req.headers['referrer'] || 'Direct / QR') as string;

  // If QR is active, log the view
  if (qrCode.active) {
    // Log scan event if scan param present, else landing view
    if (isDirectScan) {
      db.recordEvent({
        qr_code_id: qrCode.id,
        business_id: business.id,
        event_type: 'qr_scan',
        device_type,
        browser,
        os,
        referrer: 'QR Code Scanner'
      });
    }

    db.recordEvent({
      qr_code_id: qrCode.id,
      business_id: business.id,
      event_type: 'landing_view',
      device_type,
      browser,
      os,
      referrer
    });
  }

  return res.json({
    business: {
      name: business.name,
      logo_url: business.logo_url,
      address: business.address,
      phone: business.phone,
      website: business.website,
      custom_headline: business.custom_headline,
      custom_subtext: business.custom_subtext,
      google_review_url: business.google_review_url,
    },
    qr_code: {
      id: qrCode.id,
      name: qrCode.name,
      slug: qrCode.slug,
      active: qrCode.active
    }
  });
});

// Record customer click event on "Write a Google Review"
router.post('/track', (req: Request, res: Response) => {
  const { qrCodeId, businessId, eventType } = req.body;

  if (!qrCodeId || !eventType) {
    return res.status(400).json({ error: 'Missing qrCodeId or eventType' });
  }

  const ua = req.headers['user-agent'] || '';
  const { device_type, browser, os } = parseUserAgent(ua);
  const referrer = (req.headers['referer'] || req.headers['referrer'] || 'Landing Page') as string;

  const validTypes: EventType[] = ['qr_scan', 'landing_view', 'review_button_click'];
  const typeToRecord: EventType = validTypes.includes(eventType) ? eventType : 'review_button_click';

  db.recordEvent({
    qr_code_id: qrCodeId,
    business_id: businessId || '',
    event_type: typeToRecord,
    device_type,
    browser,
    os,
    referrer
  });

  return res.json({ success: true, recorded: typeToRecord });
});

export default router;
