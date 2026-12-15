import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { env, isProd } from '../../config/env';
import { signToken, requireAuth } from '../../middleware/auth';
import { asyncHandler } from '../../utils/asyncHandler';
import { AppError } from '../../utils/AppError';
import { normalizePhone, phoneSchema } from '../../utils/phone';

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
  password: z.string().min(8, 'Password must be at least 8 characters').max(72),
  // Users can sign up as a client or an owner. Admins are created by seed or by another admin.
  role: z.enum(['CLIENT', 'OWNER']).default('CLIENT'),
});

const loginSchema = z.object({
  identifier: z.string().trim().min(3), // email or phone
  password: z.string().min(1),
});

const publicUser = {
  id: true, name: true, email: true, phone: true, avatarUrl: true, role: true, createdAt: true,
} as const;

router.post('/register', asyncHandler(async (req, res) => {
  const data = registerSchema.parse(req.body);
  const passwordHash = await bcrypt.hash(data.password, 10);
  const user = await prisma.user.create({
    data: { name: data.name, email: data.email, phone: data.phone, role: data.role, passwordHash },
    select: publicUser,
  });
  res.cookie('token', signToken(user.id), cookieOptions);
  res.status(201).json({ user });
}));

router.post('/login', asyncHandler(async (req, res) => {
  const { identifier, password } = loginSchema.parse(req.body);
  const isEmail = identifier.includes('@');
  const found = await prisma.user.findUnique({
    where: isEmail ? { email: identifier.toLowerCase() } : { phone: normalizePhone(identifier) },
  });
  const ok = found && (await bcrypt.compare(password, found.passwordHash));
  if (!found || !ok) throw new AppError(401, 'Wrong email/phone or password');
  const { passwordHash: _omit, ...user } = found;
  res.cookie('token', signToken(found.id), cookieOptions);
  res.json({ user });
}));

router.post('/logout', requireAuth, (_req, res) => {
  res.clearCookie('token', { ...cookieOptions, maxAge: undefined });
  res.json({ message: 'Logged out' });
});

router.get('/me', requireAuth, asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: publicUser });
  res.json({ user });
}));

export default router;
