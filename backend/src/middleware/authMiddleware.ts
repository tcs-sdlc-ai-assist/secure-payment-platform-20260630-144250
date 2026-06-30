import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { logger } from '../utils/logger';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email?: string;
    [key: string]: any;
  };
}

/**
 * Middleware to ensure the user is authenticated via JWT.
 * Redirects unauthorized or expired sessions to login.
 */
export const authMiddleware = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      logger.error('JWT_SECRET not set in environment.');
      res.status(500).json({ error: 'Server misconfiguration.' });
      return;
    }

    jwt.verify(token, jwtSecret, (err, decoded) => {
      if (err) {
        logger.warn('JWT verification failed:', err);
        res.status(401).json({ error: 'Session expired or invalid. Please log in again.' });
        return;
      }
      req.user = decoded as { id: string; email?: string };
      next();
    });
  } catch (err) {
    logger.error('Authentication middleware error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};