import { createHmac } from 'crypto';
import { Request, Response } from 'express';
import { env, isProd } from '../config/env';
import { normalizePhone } from './phone';

// Remembers which accounts have logged in successfully on this browser. A stranger guessing
// someone's password cannot lock the real owner out of a browser that carries this mark.
const NAME = 'known';

export const accountKey = (identifier: unknown) => {
  const id = String(identifier ?? '').trim().toLowerCase().slice(0, 200);
  return id.includes('@') ? id : normalizePhone(id);
};

const mark = (key: string) => createHmac('sha256', env.JWT_SECRET).update('device:' + key).digest('base64url');
const marks = (req: Request) => String(req.cookies?.[NAME] ?? '').split('.').filter(Boolean);

export const isKnownDevice = (req: Request) => marks(req).includes(mark(accountKey(req.body?.identifier)));

export function rememberDevice(req: Request, res: Response, identifiers: (string | null | undefined)[]) {
  const added = identifiers.filter(Boolean).map((i) => mark(accountKey(i)));
  const all = [...new Set([...added, ...marks(req)])].slice(0, 8);
  res.cookie(NAME, all.join('.'), {
    httpOnly: true, secure: isProd, sameSite: isProd ? 'none' : 'lax', maxAge: 180 * 24 * 60 * 60 * 1000,
  });
}
