import { Router, Response } from 'express';
import QRCode from 'qrcode';
import { db } from '../db';
import { requireAuth, AuthRequest } from '../auth';

const router = Router();

// List QR codes for authenticated business
router.get('/', requireAuth, (req: AuthRequest, res: Response) => {
  if (!req.business) {
    return res.status(404).json({ error: 'Business not found.' });
  }

  const qrCodes = db.getQRCodesByBusinessId(req.business.id);
  return res.json(qrCodes);
});

// Create a new QR code
router.post('/', requireAuth, (req: AuthRequest, res: Response) => {
  if (!req.business) {
    return res.status(404).json({ error: 'Business not found.' });
  }

  const { name, slug, styling } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'QR Code campaign name is required (e.g., Reception Desk, Billing Counter).' });
  }

  const newQr = db.createQRCode(req.business.id, name.trim(), slug?.trim(), styling);
  db.addAuditLog(req.user!.id, 'QR_CREATED', `Created new QR campaign: "${newQr.name}" (Slug: ${newQr.slug})`);

  return res.status(201).json({
    message: 'QR Code created successfully.',
    qrCode: newQr
  });
});

// Update QR Code
router.put('/:id', requireAuth, (req: AuthRequest, res: Response) => {
  if (!req.business) {
    return res.status(404).json({ error: 'Business not found.' });
  }

  const { id } = req.params;
  const qr = db.getQRCodeById(id);

  if (!qr || qr.business_id !== req.business.id) {
    return res.status(404).json({ error: 'QR Code not found or unauthorized.' });
  }

  const { name, slug, active, styling } = req.body;

  const updated = db.updateQRCode(id, {
    ...(name !== undefined && { name: name.trim() }),
    ...(slug !== undefined && { slug: slug.trim() }),
    ...(active !== undefined && { active: Boolean(active) }),
    ...(styling !== undefined && { styling })
  });

  db.addAuditLog(req.user!.id, 'QR_UPDATED', `Updated QR Code: "${updated?.name || id}"`);

  return res.json({
    message: 'QR Code updated successfully.',
    qrCode: updated
  });
});

// Toggle QR Active State
router.patch('/:id/toggle-active', requireAuth, (req: AuthRequest, res: Response) => {
  if (!req.business) {
    return res.status(404).json({ error: 'Business not found.' });
  }

  const { id } = req.params;
  const qr = db.getQRCodeById(id);

  if (!qr || qr.business_id !== req.business.id) {
    return res.status(404).json({ error: 'QR Code not found.' });
  }

  const nextActive = !qr.active;
  const updated = db.updateQRCode(id, { active: nextActive });

  db.addAuditLog(
    req.user!.id,
    'QR_STATUS_CHANGED',
    `QR Code "${qr.name}" is now ${nextActive ? 'ACTIVE' : 'DEACTIVATED'}.`
  );

  return res.json({
    message: `QR code ${nextActive ? 'activated' : 'deactivated'}.`,
    qrCode: updated
  });
});

// Delete QR Code
router.delete('/:id', requireAuth, (req: AuthRequest, res: Response) => {
  if (!req.business) {
    return res.status(404).json({ error: 'Business not found.' });
  }

  const { id } = req.params;
  const qr = db.getQRCodeById(id);

  if (!qr || qr.business_id !== req.business.id) {
    return res.status(404).json({ error: 'QR Code not found.' });
  }

  const deleted = db.deleteQRCode(id, req.business.id);
  if (deleted) {
    db.addAuditLog(req.user!.id, 'QR_DELETED', `Deleted QR Code campaign: "${qr.name}"`);
    return res.json({ message: 'QR Code deleted successfully.' });
  }

  return res.status(500).json({ error: 'Failed to delete QR Code.' });
});

// Generate SVG directly from server
router.get('/:id/svg', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const qr = db.getQRCodeById(id);
    if (!qr) return res.status(404).send('QR Not Found');

    const business = db.getBusinessById(qr.business_id);
    if (!business) return res.status(404).send('Business Not Found');

    const host = req.get('host') || 'localhost:3000';
    const protocol = req.protocol || 'http';
    const destinationUrl = `${protocol}://${host}/r/${business.slug}/${qr.slug}`;

    const svg = await QRCode.toString(destinationUrl, {
      type: 'svg',
      errorCorrectionLevel: qr.styling.errorCorrectionLevel || 'H',
      margin: 2,
      color: {
        dark: qr.styling.fgColor || '#000000',
        light: qr.styling.isTransparentBg ? '#00000000' : (qr.styling.bgColor || '#ffffff')
      }
    });

    res.setHeader('Content-Type', 'image/svg+xml');
    res.setHeader('Content-Disposition', `attachment; filename="${qr.slug}-qrcode.svg"`);
    return res.send(svg);
  } catch (err) {
    console.error('Error generating SVG QR:', err);
    return res.status(500).send('Error generating QR SVG');
  }
});

export default router;
