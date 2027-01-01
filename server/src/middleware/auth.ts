import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { createHmac } from 'crypto';
import { Role } from '@prisma/client';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';

export interface AuthUser {
  id: string;
  role: Role;
  name: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

// Ties a token to the current password, so changing the password ends every other session.
const stamp = (passwordHash: string) =>
  createHmac('sha256', env.JWT_SECRET).update(passwordHash).digest('base64url').slice(0, 22);

export const signToken = (user: { id: string; passwordHash: string }) =>
  jwt.sign({ sub: user.id, pv: stamp(user.passwordHash) }, env.JWT_SECRET, { expiresIn: '7d' });

function readToken(req: Request): string | undefined {
  if (req.cookies?.token) return req.cookies.token;
  const header = req.headers.authorization;
  return header?.startsWith('Bearer ') ? header.slice(7) : undefined;
}

async function loadUser(req: Request): Promise<AuthUser | undefined> {
  const token = readToken(req);
  if (!token) return undefined;
  try {
    const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] }) as { sub: string; pv?: string };
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, role: true, name: true, passwordHash: true },
    });
    if (!user || payload.pv !== stamp(user.passwordHash)) return undefined;
    return { id: user.id, role: user.role, name: user.name };
  } catch {
    return undefined;
  }
}

/** Attaches req.user when a valid token exists, but never blocks the request. */
export const optionalAuth = async (req: Request, _res: Response, next: NextFunction) => {
  req.user = await loadUser(req);
  next();
};

export const requireAuth = async (req: Request, _res: Response, next: NextFunction) => {
  const user = await loadUser(req);
  if (!user) return next(new AppError(401, 'Please log in to continue'));
  req.user = user;
  next();
};

export const requireRole =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new AppError(403, 'You do not have permission to do this'));
    }
    next();
  };
