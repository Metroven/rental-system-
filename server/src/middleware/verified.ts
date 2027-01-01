import { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import { emailReady } from '../utils/mail';
import { smsReady } from '../utils/sms';

/**
 * Blocks unverified accounts, but only once REQUIRE_VERIFICATION=true and a way to send codes is set up,
 * so nobody is locked out by a code that can never arrive.
 */
const check = (needPhone: boolean) => async (req: Request, _res: Response, next: NextFunction) => {
  if (env.REQUIRE_VERIFICATION !== 'true' || req.user!.role === 'ADMIN') return next();
  try {
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: req.user!.id }, select: { emailVerifiedAt: true, phoneVerifiedAt: true },
    });
    if (emailReady() && !user.emailVerifiedAt) throw new AppError(403, 'Verify your email in your Profile first');
    if (needPhone && smsReady() && !user.phoneVerifiedAt) throw new AppError(403, 'Verify your phone number in your Profile first');
    next();
  } catch (err) {
    next(err);
  }
};

export const requireVerified = check(false);
/** For publishing a house: tenants will be calling this number. */
export const requireVerifiedPhone = check(true);
