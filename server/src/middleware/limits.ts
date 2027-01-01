import rateLimit, { Options } from 'express-rate-limit';
import { accountKey, isKnownDevice } from '../utils/device';

// Counters live in memory, so they restart with the server. That is enough for one instance.
const limiter = (minutes: number, limit: number, extra: Partial<Options> = {}) => rateLimit({
  windowMs: minutes * 60 * 1000, limit, standardHeaders: true, legacyHeaders: false,
  message: { message: 'Too many attempts. Please wait a while and try again.' }, ...extra,
});

// Generous, because many phones in Tanzania share one address through their network.
export const apiLimit = limiter(15, 1500);

// One home or phone often holds a whole block of IPv6 addresses, so count by the block.
const address = (ip = '') => (ip.includes(':') && !ip.includes('.') ? ip.split(':').slice(0, 4).join(':') : ip);

// Password guessing: only failed attempts count. The tight limit is per address and account, so a
// stranger's wrong guesses do not block the real owner.
export const loginIpLimit = limiter(15, 30, { skipSuccessfulRequests: true });
export const loginPairLimit = limiter(15, 10, {
  skipSuccessfulRequests: true,
  keyGenerator: (req) => `${address(req.ip)}|${accountKey(req.body?.identifier)}`,
});
// Stops guessing spread over many addresses. Browsers that have logged in before are not affected.
export const loginAccountLimit = limiter(60, 100, {
  skipSuccessfulRequests: true,
  skip: isKnownDevice,
  keyGenerator: (req) => accountKey(req.body?.identifier),
});
export const registerLimit = limiter(60, 30);

// These run after requireAuth, so they count per user.
const byUser = { keyGenerator: (req: Parameters<Options['keyGenerator']>[0]) => req.user!.id };
export const passwordLimit = limiter(15, 10, { ...byUser, skipSuccessfulRequests: true });
export const uploadLimit = limiter(60, 60, byUser);
export const contactLimit = limiter(60, 30, byUser);
export const codeLimit = limiter(60, 5, byUser); // each SMS costs money
