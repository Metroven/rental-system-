import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { uploadBuffer } from '../../config/cloudinary';
import { requireAuth } from '../../middleware/auth';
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
  const user = await prisma.user.update({ where: { id: req.user!.id }, data, select });
  res.json({ user });
}));

router.post('/me/avatar', upload.single('avatar'), asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError(400, 'Choose a photo to upload');
  const avatarUrl = await uploadBuffer(req.file.buffer, 'taggi/avatars');
  const user = await prisma.user.update({ where: { id: req.user!.id }, data: { avatarUrl }, select });
  res.json({ user });
}));

export default router;
