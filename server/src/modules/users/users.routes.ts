import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { deleteByUrl, uploadBuffer } from '../../config/cloudinary';
import { requireAuth } from '../../middleware/auth';
import { passwordLimit, uploadLimit } from '../../middleware/limits';
import { upload } from '../../middleware/upload';
import { asyncHandler } from '../../utils/asyncHandler';
import { AppError } from '../../utils/AppError';
import { phoneSchema } from '../../utils/phone';

const router = Router();
router.use(requireAuth);

const select = { id: true, name: true, email: true, phone: true, avatarUrl: true, role: true } as const;

router.get('/me', asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select });
  res.json({ user });
}));

const updateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: phoneSchema.optional(),
});

router.put('/me', asyncHandler(async (req, res) => {
  const data = updateSchema.parse(req.body);
  // A new number has to be confirmed again.
  const current = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id }, select: { phone: true } });
  const changed = data.phone !== undefined && data.phone !== current.phone;
  const user = await prisma.user.update({
    where: { id: req.user!.id }, data: { ...data, ...(changed ? { phoneVerifiedAt: null } : {}) }, select,
  });
  res.json({ user });
}));

router.post('/me/avatar', uploadLimit, upload.single('avatar'), asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError(400, 'Choose a photo to upload');
  const avatarUrl = await uploadBuffer(req.file.buffer, 'taggi/avatars');
  const user = await prisma.user.update({ where: { id: req.user!.id }, data: { avatarUrl }, select });
  res.json({ user });
}));

// Permanently deletes my account and everything that belongs to it.
router.delete('/me', passwordLimit, asyncHandler(async (req, res) => {
  const { password } = z.object({ password: z.string().min(1).max(100) }).parse(req.body);
  const user = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id } });
  if (!(await bcrypt.compare(password, user.passwordHash))) throw new AppError(400, 'Wrong password');
  if (user.role === 'ADMIN') throw new AppError(403, 'Admin accounts cannot be deleted here');

  // Rent records also belong to the other person in the lease, so an admin has to handle these.
  const leases = await prisma.lease.count({
    where: { status: { in: ['ACTIVE', 'ENDED'] }, OR: [{ tenantId: user.id }, { property: { ownerId: user.id } }] },
  });
  if (leases > 0) throw new AppError(409, 'You have rent records. Message the admin to delete your account.');

  const images = await prisma.propertyImage.findMany({ where: { property: { ownerId: user.id } }, select: { url: true } });
  await prisma.user.delete({ where: { id: user.id } });
  const urls = [...images.map((i) => i.url), ...(user.avatarUrl ? [user.avatarUrl] : [])];
  await Promise.all(urls.map(deleteByUrl));
  res.json({ message: 'Account deleted' });
}));

export default router;
