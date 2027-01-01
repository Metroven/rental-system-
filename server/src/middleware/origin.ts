import { NextFunction, Request, Response } from 'express';
import { allowedOrigins } from '../config/env';
import { AppError } from '../utils/AppError';

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * The login cookie is sent with requests from any website, so changes are only accepted from our own.
 * Browsers always state the origin on cross-site changes; tools without one carry no stolen cookie.
 */
export function sameOrigin(req: Request, _res: Response, next: NextFunction) {
  const origin = req.headers.origin;
  if (SAFE.has(req.method) || !origin || allowedOrigins.includes(origin)) return next();
  next(new AppError(403, 'This request came from another website'));
}
