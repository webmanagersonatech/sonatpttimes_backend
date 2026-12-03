import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import User from '../modules/auth/auth.model';

export interface AuthRequest extends Request {
  user?: { id: string; username: string; email: string };
}

export const protect = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Not authorized' });
  }

  try {
    const decoded = jwt.verify(authHeader.split(' ')[1], env.jwtSecret) as any;

    const exists = await User.exists({ _id: decoded.id });
    if (!exists) {
      return res.status(401).json({ success: false, message: 'User not found' });
    }

    req.user = { id: decoded.id, username: decoded.username, email: decoded.email };
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Token invalid or expired' });
  }
};
