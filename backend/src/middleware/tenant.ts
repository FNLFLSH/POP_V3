import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth.js';

export function requireBusiness(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  if (!req.user.business_id) {
    return res.status(403).json({ error: 'Business association required' });
  }

  next();
}

// Middleware to automatically add business_id to query params
export function addBusinessScope(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  if (req.user?.business_id) {
    // Add business_id to query for automatic scoping
    req.businessId = req.user.business_id;
  }
  next();
}

// Extend Request type to include businessId
declare global {
  namespace Express {
    interface Request {
      businessId?: string;
    }
  }
}

