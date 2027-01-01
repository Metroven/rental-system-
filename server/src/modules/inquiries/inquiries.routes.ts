import { Router } from 'express';
import { InquiryChannel } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { requireAuth, requireRole } from '../../middleware/auth';
import { contactLimit } from '../../middleware/limits';
import { requireVerified } from '../../middleware/verified';
import { notify } from '../../utils/notify';
import { asyncHandler } from '../../utils/asyncHandler';
import { AppError } from '../../utils/AppError';

const router = Router();
router.use(requireAuth);

const schema = z.object({
  propertyId: z.string().uuid(),
  message: z.string().trim().max(1000).optional(),
  channel: z.nativeEnum(InquiryChannel).default('APP'),
});

// Wasiliana na Mmiliki: logs an in-app message, or a call / WhatsApp tap.
router.post('/', contactLimit, requireVerified, asyncHandler(async (req, res) => {
  const data = schema.parse(req.body);
  if (data.channel === 'APP' && !data.message) throw new AppError(400, 'Write a message to the owner');

  const property = await prisma.property.findUnique({
    where: { id: data.propertyId },
    select: { id: true, title: true, status: true, ownerId: true, owner: { select: { phone: true } } },
  });
  if (!property || property.status !== 'AVAILABLE') throw new AppError(404, 'House not found');
  if (property.ownerId === req.user!.id) throw new AppError(400, 'This is your own house');

  const inquiry = await prisma.inquiry.create({ data: { ...data, userId: req.user!.id } });
  // Call and WhatsApp taps reach the owner directly; only written messages need an alert.
  if (data.channel === 'APP') void notify(property.ownerId, 'INQUIRY_NEW', property.title, '/owner/inquiries');
  res.status(201).json({ inquiry, ownerPhone: property.owner.phone });
}));

// Owner inbox (admin sees all)
router.get('/received', requireRole('OWNER', 'ADMIN'), asyncHandler(async (req, res) => {
  const where = req.user!.role === 'ADMIN' ? {} : { property: { ownerId: req.user!.id } };
  const items = await prisma.inquiry.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: 200,
    include: {
      property: { select: { id: true, title: true } },
      user: { select: { id: true, name: true, phone: true, email: true } },
    },
  });
  res.json({ items });
}));

export default router;
