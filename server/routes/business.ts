import { Router, Response } from 'express';
import { db } from '../db';
import { requireAuth, AuthRequest } from '../auth';

const router = Router();

// Get current user's business
router.get('/', requireAuth, (req: AuthRequest, res: Response) => {
  if (!req.business) {
    return res.status(404).json({ error: 'Business profile not found for this account.' });
  }
  return res.json(req.business);
});

// Update business details
router.put('/', requireAuth, (req: AuthRequest, res: Response) => {
  if (!req.business) {
    return res.status(404).json({ error: 'Business profile not found.' });
  }

  const {
    name,
    logo_url,
    address,
    phone,
    website,
    google_review_url,
    place_id,
    custom_headline,
    custom_subtext,
    slug
  } = req.body;

  if (name !== undefined && !name.trim()) {
    return res.status(400).json({ error: 'Business name cannot be empty.' });
  }

  // Google review URL validation if provided
  if (google_review_url) {
    try {
      const url = new URL(google_review_url);
      if (!['http:', 'https:'].includes(url.protocol)) {
        return res.status(400).json({ error: 'Google Review URL must start with http:// or https://' });
      }
    } catch {
      return res.status(400).json({ error: 'Invalid Google Review URL format. Please provide a valid link.' });
    }
  }

  const updated = db.updateBusiness(req.business.id, {
    ...(name !== undefined && { name: name.trim() }),
    ...(logo_url !== undefined && { logo_url: logo_url.trim() }),
    ...(address !== undefined && { address: address.trim() }),
    ...(phone !== undefined && { phone: phone.trim() }),
    ...(website !== undefined && { website: website.trim() }),
    ...(google_review_url !== undefined && { google_review_url: google_review_url.trim() }),
    ...(place_id !== undefined && { place_id: place_id.trim() }),
    ...(custom_headline !== undefined && { custom_headline: custom_headline.trim() }),
    ...(custom_subtext !== undefined && { custom_subtext: custom_subtext.trim() }),
    ...(slug !== undefined && { slug: slug.trim() }),
  });

  if (!updated) {
    return res.status(500).json({ error: 'Failed to update business profile.' });
  }

  db.addAuditLog(req.user!.id, 'BUSINESS_UPDATED', `Business profile updated for "${updated.name}".`);

  return res.json({
    message: 'Business profile updated successfully.',
    business: updated
  });
});

// Audit logs
router.get('/audit-logs', requireAuth, (req: AuthRequest, res: Response) => {
  const logs = db.getAuditLogs(req.user!.id);
  return res.json(logs);
});

export default router;
