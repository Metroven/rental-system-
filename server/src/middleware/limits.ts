import rateLimit, { Options } from 'express-rate-limit';
import { normalizePhone } from '../utils/phone';

// Counters live in memory, so they restart with the server. That is enough for one instance.
const limiter = (minutes: number, limit: number, extra: Partial<Options> = {}) => rateLimit({
  windowMs: minutes * 60 * 1000, limit, standardHeaders: true, legacyHeaders: false,
  message: { message: 'Too many attempts. Please wait a while and try again.' }, ...extra,
});

// Generous, because many phones in Tanzania share one address through their network.
export const apiLimit = limiter(15, 1500);

// Password guessing: only failed attempts count.
export const loginIpLimit = limiter(15, 30, { skipSuccessfulRequests: true });
export const loginAccountLimit = limiter(15, 10, {
  skipSuccessfulRequests: true,
  keyGenerator: (req) => {
    const id = String(req.body?.identifier ?? '').trim().toLowerCase().slice(0, 200);
    return id.includes('@') ? id : normalizePhone(id);
  },
});
export const registerLimit = limiter(60, 30);

// These run after requireAuth, so they count per user.
const byUser = { keyGenerator: (req: Parameters<Options['keyGenerator']>[0]) => req.user!.id };
export const passwordLimit = limiter(15, 10, { ...byUser, skipSuccessfulRequests: true });
export const uploadLimit = limiter(60, 60, byUser);
export const contactLimit = limiter(60, 30, byUser);
