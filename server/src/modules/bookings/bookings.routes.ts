import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { requireAuth, requireRole } from '../../middleware/auth';
import { asyncHandler } from '../../utils/asyncHandler';
import { AppError } from '../../utils/AppError';

const router = Router();
router.use(requireAuth);

const createSchema = z.object({
  propertyId: z.string().uuid(),
  moveInDate: z.coerce.date(),
  message: z.string().trim().max(1000).optional(),
});

const include = {
  property: { select: { id: true, title: true, area: true, city: true, status: true } },
  user: { select: { id: true, name: true, phone: true, email: true } },
} as const;

// A tenant asks to rent a house from a given date.
router.post('/', asyncHandler(async (req, res) => {
  const data = createSchema.parse(req.body);
  const startOfYesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
  if (data.moveInDate < startOfYesterday) throw new AppError(400, 'The move-in date cannot be in the past');

  const property = await prisma.property.findUnique({ where: { id: data.propertyId } });
  if (!property || property.status !== 'AVAILABLE') throw new AppError(404, 'This house is not available');
  if (property.ownerId === req.user!.id) throw new AppError(400, 'This is your own house');

  const waiting = await prisma.booking.count({
    where: { propertyId: data.propertyId, userId: req.user!.id, status: 'PENDING' },
  });
  if (waiting > 0) throw new AppError(409, 'You already have a request waiting for this house');

  const booking = await prisma.booking.create({ data: { ...data, userId: req.user!.id } });
  res.status(201).json({ booking });
}));

// Requests I have sent
router.get('/mine', asyncHandler(async (req, res) => {
  const items = await prisma.booking.findMany({
    where: { userId: req.user!.id }, orderBy: { createdAt: 'desc' }, include,
  });
  res.json({ items });
}));

// Requests for my houses (admin sees all)
router.get('/received', requireRole('OWNER', 'ADMIN'), asyncHandler(async (req, res) => {
  const where = req.user!.role === 'ADMIN' ? {} : { property: { ownerId: req.user!.id } };
  const items = await prisma.booking.findMany({ where, orderBy: { createdAt: 'desc' }, include });
  res.json({ items });
}));

// Owner or admin approves / rejects; the person who asked can cancel.
router.patch('/:id', asyncHandler(async (req, res) => {
  const { status } = z.object({ status: z.enum(['APPROVED', 'REJECTED', 'CANCELLED']) }).parse(req.body);
  const booking = await prisma.booking.findUnique({
    where: { id: req.params.id },
    include: { property: { select: { ownerId: true } } },
  });
  if (!booking) throw new AppError(404, 'Request not found');

  const allowed = status === 'CANCELLED'
    ? booking.userId === req.user!.id
    : req.user!.role === 'ADMIN' || booking.property.ownerId === req.user!.id;
  if (!allowed) throw new AppError(403, 'You do not have permission to do this');

  await prisma.$transaction(async (tx) => {
    // Only a request that is still waiting can change.
    const changed = await tx.booking.updateMany({ where: { id: booking.id, status: 'PENDING' }, data: { status } });
    if (changed.count === 0) throw new AppError(409, 'This request has already been answered');

    if (status === 'APPROVED') {
      // Take the house off the market; fails if it was already taken.
      const taken = await tx.property.updateMany({
        where: { id: booking.propertyId, status: 'AVAILABLE' }, data: { status: 'RENTED' },
      });
      if (taken.count === 0) throw new AppError(409, 'This house is not available');
      await tx.booking.updateMany({
        where: { propertyId: booking.propertyId, status: 'PENDING' }, data: { status: 'REJECTED' },
      });
    }
  });
  res.json({ message: 'Updated' });
}));

export default router;
