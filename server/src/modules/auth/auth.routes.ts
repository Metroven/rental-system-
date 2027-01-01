import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { env, isProd } from '../../config/env';
import { signToken, requireAuth } from '../../middleware/auth';
import { asyncHandler } from '../../utils/asyncHandler';
import { AppError } from '../../utils/AppError';
import { normalizePhone, phoneSchema } from '../../utils/phone';
import { newPassword } from '../../utils/password';
import { loginAccountLimit, loginIpLimit, loginPairLimit, passwordLimit, registerLimit } from '../../middleware/limits';
import { rememberDevice } from '../../utils/device';
import verifyRoutes from './verify.routes';

const router = Router();

const cookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: (isProd ? 'none' : 'lax') as 'none' | 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email(),
  phone: phoneSchema.optional(),
  password: newPassword,
  // Users can sign up as a client or an owner. Admins are created by seed or by another admin.
  role: z.enum(['CLIENT', 'OWNER']).default('CLIENT'),
});

const loginSchema = z.object({
  identifier: z.string().trim().min(3).max(200), // email or phone
  password: z.string().min(1).max(200),
});

// Compared against when no account matches, so the reply takes as long either way.
const DUMMY_HASH = bcrypt.hashSync('no-such-account', 10);

const publicUser = {
  id: true, name: true, email: true, phone: true, avatarUrl: true, role: true, createdAt: true,
} as const;

router.post('/register', registerLimit, asyncHandler(async (req, res) => {
  const data = registerSchema.parse(req.body);
  const passwordHash = await bcrypt.hash(data.password, 10);
  const user = await prisma.user.create({
    data: { name: data.name, email: data.email, phone: data.phone, role: data.role, passwordHash },
    select: { ...publicUser, passwordHash: true },
  });
  const { passwordHash: hash, ...created } = user;
  res.cookie('token', signToken({ id: created.id, passwordHash: hash }), cookieOptions);
  rememberDevice(req, res, [created.email, created.phone]);
  res.status(201).json({ user: created });
}));

router.post('/login', loginIpLimit, loginPairLimit, loginAccountLimit, asyncHandler(async (req, res) => {
  const { identifier, password } = loginSchema.parse(req.body);
  const isEmail = identifier.includes('@');
  const found = await prisma.user.findUnique({
    where: isEmail ? { email: identifier.toLowerCase() } : { phone: normalizePhone(identifier) },
  });
  const ok = await bcrypt.compare(password, found?.passwordHash ?? DUMMY_HASH);
  if (!found || !ok) throw new AppError(401, 'Wrong email/phone or password');
  const { passwordHash: _omit, ...user } = found;
  res.cookie('token', signToken(found), cookieOptions);
  rememberDevice(req, res, [found.email, found.phone]);
  res.json({ user });
}));

router.post('/logout', requireAuth, (_req, res) => {
  res.clearCookie('token', { ...cookieOptions, maxAge: undefined });
  res.json({ message: 'Logged out' });
});

// Change my password. Other devices are logged out; this one gets a fresh cookie.
router.post('/password', requireAuth, passwordLimit, asyncHandler(async (req, res) => {
  const data = z.object({ current: z.string().min(1).max(200), next: newPassword }).parse(req.body);
  const user = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id } });
  if (!(await bcrypt.compare(data.current, user.passwordHash))) throw new AppError(400, 'Wrong password');
  const passwordHash = await bcrypt.hash(data.next, 10);
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });
  res.cookie('token', signToken({ id: user.id, passwordHash }), cookieOptions);
  res.json({ message: 'Password changed' });
}));

router.get('/me', requireAuth, asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: publicUser });
  res.json({ user });
}));

router.use('/verify', verifyRoutes);

export default router;
