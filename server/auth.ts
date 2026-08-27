import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { db } from './db';
import { User, Business } from '../src/types';

const JWT_SECRET = process.env.JWT_SECRET || 'g-review-qr-secure-jwt-secret-key-prod-998811';

export interface AuthRequest extends Request {
  user?: User;
  business?: Business;
}

export function generateToken(user: User): string {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name },
    JWT_SECRET,
    { expiresIn: '30d' }
  );
}

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    let token = '';

    // Check Authorization header
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    } else if (req.cookies && req.cookies.auth_token) {
      token = req.cookies.auth_token;
    }

    if (!token) {
      return res.status(401).json({ error: 'Unauthorized. Please log in.' });
    }

    const decoded = jwt.verify(token, JWT_SECRET) as { id: string; email: string };
    const user = db.findUserById(decoded.id);

    if (!user) {
      return res.status(401).json({ error: 'User account not found or deactivated.' });
    }

    req.user = user;
    const business = db.getBusinessByOwnerId(user.id);
    req.business = business;

    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired session token. Please log in again.' });
  }
}

// Simple in-memory rate limiter for login/auth routes to prevent abuse
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

export function rateLimiter(limit: number = 10, windowMs: number = 60000) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.headers['x-forwarded-for'] || 'client';
    const key = `${ip}_${req.path}`;
    const now = Date.now();

    const record = rateLimitMap.get(key as string);
    if (!record || now > record.resetTime) {
      rateLimitMap.set(key as string, { count: 1, resetTime: now + windowMs });
      return next();
    }

    if (record.count >= limit) {
      return res.status(429).json({ error: 'Too many requests. Please slow down and try again shortly.' });
    }

    record.count++;
    next();
  };
}
