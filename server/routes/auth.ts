import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db';
import { generateToken, requireAuth, AuthRequest, rateLimiter } from '../auth';

const router = Router();

// Register
router.post('/register', rateLimiter(8, 60000), async (req: Request, res: Response) => {
  try {
    const { name, email, password, businessName, googleReviewUrl } = req.body;

    if (!name || !email || !password || !businessName) {
      return res.status(400).json({ error: 'Please provide full name, email, password, and business name.' });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    const existing = db.findUserByEmail(email);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists. Please log in.' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = db.createUser(name, email, passwordHash);
    const business = db.createBusiness(user.id, businessName, googleReviewUrl || '');

    // Create default starter QR code
    db.createQRCode(business.id, 'Main Counter', 'main-counter', {
      frameStyle: 'standee-card',
      frameText: 'Scan to Review Us on Google'
    });

    db.addAuditLog(user.id, 'REGISTER', `Account and business "${businessName}" created.`);

    const token = generateToken(user);
    res.cookie('auth_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 30 * 24 * 3600 * 1000
    });

    return res.status(201).json({
      message: 'Account successfully registered.',
      token,
      user,
      business
    });
  } catch (err: any) {
    console.error('Registration error:', err);
    return res.status(500).json({ error: 'Internal server error during registration.' });
  }
});

// Login
router.post('/login', rateLimiter(15, 60000), async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Please provide both email and password.' });
    }

    const userRecord = db.findUserByEmail(email);
    if (!userRecord) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const isMatch = await bcrypt.compare(password, userRecord.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const { password_hash, ...user } = userRecord;
    const business = db.getBusinessByOwnerId(user.id);

    db.addAuditLog(user.id, 'LOGIN', 'User logged in successfully.');

    const token = generateToken(user);
    res.cookie('auth_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 30 * 24 * 3600 * 1000
    });

    return res.json({
      message: 'Logged in successfully.',
      token,
      user,
      business
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Internal server error during login.' });
  }
});

// Current User
router.get('/me', requireAuth, (req: AuthRequest, res: Response) => {
  return res.json({
    user: req.user,
    business: req.business
  });
});

// Logout
router.post('/logout', (req: Request, res: Response) => {
  res.clearCookie('auth_token');
  return res.json({ message: 'Logged out successfully.' });
});

// Request Password Reset
router.post('/forgot-password', rateLimiter(5, 60000), (req: Request, res: Response) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: 'Please enter your account email address.' });
  }

  const user = db.findUserByEmail(email);
  if (!user) {
    // Return friendly generic response for privacy
    return res.json({ message: 'If an account exists with that email, a password reset link has been issued.' });
  }

  const resetToken = db.createPasswordResetToken(user.id);
  db.addAuditLog(user.id, 'PASSWORD_RESET_REQUEST', 'Password reset requested.');

  return res.json({
    message: 'Password reset token generated.',
    // For demo convenience in preview, we provide the reset link/token directly in response
    resetToken,
    resetLink: `/reset-password?token=${resetToken}`
  });
});

// Submit Password Reset
router.post('/reset-password', rateLimiter(5, 60000), async (req: Request, res: Response) => {
  const { token, newPassword } = req.body;
  if (!token || !newPassword) {
    return res.status(400).json({ error: 'Please provide both reset token and new password.' });
  }

  if (newPassword.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
  }

  const resetRecord = db.findPasswordReset(token);
  if (!resetRecord) {
    return res.status(400).json({ error: 'Invalid or expired password reset token.' });
  }

  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(newPassword, salt);

  db.updateUserPassword(resetRecord.user_id, passwordHash);
  db.deletePasswordReset(token);
  db.addAuditLog(resetRecord.user_id, 'PASSWORD_RESET_COMPLETED', 'Password was successfully reset.');

  return res.json({ message: 'Password has been successfully updated. You can now log in.' });
});

// Change Password (while authenticated)
router.post('/change-password', requireAuth, async (req: AuthRequest, res: Response) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Please provide both current and new password.' });
  }

  if (newPassword.length < 8) {
    return res.status(400).json({ error: 'New password must be at least 8 characters long.' });
  }

  const userRecord = db.findUserById(req.user!.id);
  if (!userRecord) {
    return res.status(404).json({ error: 'User not found.' });
  }

  const isMatch = await bcrypt.compare(currentPassword, (userRecord as any).password_hash);
  if (!isMatch) {
    return res.status(400).json({ error: 'Current password is incorrect.' });
  }

  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(newPassword, salt);

  db.updateUserPassword(req.user!.id, passwordHash);
  db.addAuditLog(req.user!.id, 'PASSWORD_CHANGED', 'User changed their password.');

  return res.json({ message: 'Password updated successfully.' });
});

export default router;
