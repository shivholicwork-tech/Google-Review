import { Router, Response } from 'express';
import { db } from '../db';
import { requireAuth, AuthRequest } from '../auth';

const router = Router();

// Get full dashboard analytics
router.get('/summary', requireAuth, (req: AuthRequest, res: Response) => {
  if (!req.business) {
    return res.status(404).json({ error: 'Business profile not found.' });
  }

  const summary = db.getAnalyticsSummary(req.business.id);
  return res.json(summary);
});

export default router;
