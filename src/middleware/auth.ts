import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';

export interface AuthUserRecord {
  id: number;
  uid: string;
  email: string;
  name: string;
  role: string;
}

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  dbUser?: AuthUserRecord;
}

const DEFAULT_ADMIN_EMAILS = ['arnabghosh9593@gmail.com'];

function getAdminEmails(): Set<string> {
  const configured = (process.env['ADMIN_EMAILS'] ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return new Set([...DEFAULT_ADMIN_EMAILS, ...configured]);
}

export async function syncUserRecord(decoded: DecodedIdToken): Promise<AuthUserRecord> {
  const email = (decoded.email ?? '').trim().toLowerCase();
  const name = typeof decoded.name === 'string' ? decoded.name : '';
  const shouldBeAdmin = Boolean(decoded.email_verified && email && getAdminEmails().has(email));

  try {
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.uid, decoded.uid))
      .limit(1);

    const role =
      shouldBeAdmin || existing[0]?.role === 'admin' ? 'admin' : 'user';

    const [upserted] = await db
      .insert(users)
      .values({
        uid: decoded.uid,
        email,
        name,
        role,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          name: name || existing[0]?.name || '',
          role,
        },
      })
      .returning();

    return {
      id: upserted.id,
      uid: upserted.uid,
      email: upserted.email,
      name: upserted.name,
      role: upserted.role,
    };
  } catch (error) {
    console.error('Database user sync failed:', error);
    throw new Error('Authentication service error. Please try again later.', { cause: error });
  }
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication token missing.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    req.dbUser = await syncUserRecord(decoded);
    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ error: 'Invalid or expired sign-in session.' });
  }
};

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  await requireAuth(req, res, () => {
    if (!req.dbUser || req.dbUser.role !== 'admin') {
      res.status(403).json({
        error: 'Access denied. Administrator privileges are required for this action.',
      });
      return;
    }
    next();
  });
};
