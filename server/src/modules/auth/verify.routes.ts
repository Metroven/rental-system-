import { createHmac, randomInt } from 'crypto';
import { Router } from 'express';
import { z } from 'zod';
import { env } from '../../config/env';
import { prisma } from '../../config/prisma';
import { requireAuth } from '../../middleware/auth';
import { codeLimit, passwordLimit } from '../../middleware/limits';
import { asyncHandler } from '../../utils/asyncHandler';
import { AppError } from '../../utils/AppError';
import { emailReady, sendEmail } from '../../utils/mail';
import { sendSms, smsReady } from '../../utils/sms';

// Mounted under /auth/verify: proves that an email address or phone number belongs to the user.
const router = Router();
router.use(requireAuth);

const channelSchema = z.enum(['EMAIL', 'PHONE']);
const hash = (code: string) => createHmac('sha256', env.JWT_SECRET).update('code:' + code).digest('base64url');
const me = (id: string) => prisma.user.findUniqueOrThrow({
  where: { id }, select: { email: true, phone: true, emailVerifiedAt: true, phoneVerifiedAt: true },
});

router.get('/', asyncHandler(async (req, res) => {
  const user = await me(req.user!.id);
  res.json({
    required: env.REQUIRE_VERIFICATION === 'true',
    email: { available: emailReady(), verified: Boolean(user.emailVerifiedAt), value: user.email },
    phone: { available: smsReady(), verified: Boolean(user.phoneVerifiedAt), value: user.phone },
  });
}));

router.post('/send', codeLimit, asyncHandler(async (req, res) => {
  const channel = channelSchema.parse(req.body.channel);
  const user = await me(req.user!.id);
  const target = channel === 'EMAIL' ? user.email : user.phone;
  if (channel === 'EMAIL' ? !emailReady() : !smsReady()) throw new AppError(503, 'Codes cannot be sent yet');
  if (!target) throw new AppError(400, 'Add a phone number first');

  const where = { userId_channel: { userId: req.user!.id, channel } };
  const last = await prisma.verifyCode.findUnique({ where });
  if (last && Date.now() - last.sentAt.getTime() < 60_000) throw new AppError(429, 'Wait a minute before asking again');

  const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
  const data = { target, codeHash: hash(code), attempts: 0, sentAt: new Date(), expiresAt: new Date(Date.now() + 10 * 60_000) };
  await prisma.verifyCode.upsert({ where, update: data, create: { userId: req.user!.id, channel, ...data } });

  const text = `Dalali Rentals code: ${code}. It expires in 10 minutes. Do not share it.`;
  const sent = await (channel === 'EMAIL' ? sendEmail(target, 'Your Dalali Rentals code', text) : sendSms(target, text))
    .catch((err) => { console.error('Could not send code', err); return false; });
  if (!sent) throw new AppError(502, 'The code could not be sent. Try again later.');
  res.json({ message: 'Code sent' });
}));

router.post('/confirm', passwordLimit, asyncHandler(async (req, res) => {
  const { channel, code } = z.object({ channel: channelSchema, code: z.string().regex(/^\d{6}$/, 'Enter the 6 digit code') }).parse(req.body);
  const key = { userId: req.user!.id, channel };
  // Count the try first, so that many requests at once cannot get extra guesses.
  const counted = await prisma.verifyCode.updateMany({
    where: { ...key, attempts: { lt: 5 }, expiresAt: { gt: new Date() } }, data: { attempts: { increment: 1 } },
  });
  if (!counted.count) throw new AppError(400, 'This code has expired. Ask for a new one.');
  const saved = await prisma.verifyCode.findUniqueOrThrow({ where: { userId_channel: key } });
  const user = await me(req.user!.id);
  const target = channel === 'EMAIL' ? user.email : user.phone;
  if (saved.codeHash !== hash(code) || saved.target !== target) throw new AppError(400, 'Wrong code');

  await prisma.user.update({
    where: { id: req.user!.id },
    data: channel === 'EMAIL' ? { emailVerifiedAt: new Date() } : { phoneVerifiedAt: new Date() },
  });
  await prisma.verifyCode.delete({ where: { userId_channel: key } });
  res.json({ message: 'Verified' });
}));

export default router;
