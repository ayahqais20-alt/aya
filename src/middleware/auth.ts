import { Request, Response, NextFunction } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';

export interface AuthRequest extends Request {
  user?: {
    uid: string;
    email: string;
    name?: string;
    role: string;
  };
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  // 1. Support Demo/Simulated Session Headers for easy preview and role-switching
  const demoUid = req.headers['x-demo-uid'] as string;
  const demoEmail = req.headers['x-demo-email'] as string;
  const demoRole = req.headers['x-demo-role'] as string;
  const demoName = req.headers['x-demo-name'] as string;

  if (demoUid && demoRole) {
    req.user = {
      uid: demoUid,
      email: demoEmail || 'demo@al-nadir.com',
      name: demoName || 'Demo User',
      role: demoRole,
    };
    return next();
  }

  // 2. Fallback to real Firebase Authentication
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing token' });
  }

  const token = authHeader.split('Bearer ')[1];
  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    
    // In real auth, we fetch the user's role from the database or custom claims.
    // We will default to a fallback role 'merchandiser' or check the users table in our handlers.
    req.user = {
      uid: decodedToken.uid,
      email: decodedToken.email || '',
      name: decodedToken.name || 'Firebase User',
      role: (decodedToken.role as string) || 'merchandiser', // can be customized
    };
    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    return res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }
};
