import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { requireAuth, requireRole } from '../../middleware/auth';
import { asyncHandler } from '../../utils/asyncHandler';
import { requireVerified } from '../../middleware/verified';
import { openAndRecent } from '../../utils/lists';
import { notify } from '../../utils/notify';
import { AppError } from '../../utils/AppError';

const router = Router();
router.use(requireAuth);

const createSchema = z.object({
  propertyId: z.string().uuid(),
  moveInDate: z.coerce.date(),
  checkOutDate: z.coerce.date().optional(),
  message: z.string().trim().max(1000).optional(),
});

const include = {
  property: { select: { id: true, title: true, area: true, city: true, status: true, rentPeriod: true, ownerId: true } },
  user: { select: { id: true, name: true, phone: true, email: true } },
} as const;

const list = (where: Prisma.BookingWhereInput) => openAndRecent(
  () => prisma.booking.findMany({ where: { ...where, status: 'PENDING' }, include }),
  (take) => prisma.booking.findMany({ where: { ...where, status: { not: 'PENDING' } }, orderBy: { createdAt: 'desc' }, take, include }),
);

// A tenant asks to rent a house from a given date.
router.post('/', requireVerified, asyncHandler(async (req, res) => {
  const data = createSchema.parse(req.body);
  const startOfYesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
  if (data.moveInDate < startOfYesterday) throw new AppError(400, 'The move-in date cannot be in the past');

  const property = await prisma.property.findUnique({ where: { id: data.propertyId } });
  if (!property || property.status !== 'AVAILABLE') throw new AppError(404, 'This house is not available');
  if (property.ownerId === req.user!.id) throw new AppError(400, 'This is your own house');

  const nightly = property.rentPeriod === 'NIGHTLY';
  if (nightly) {
    if (!data.checkOutDate || data.checkOutDate <= data.moveInDate) {
      throw new AppError(400, 'Check-out must be after check-in');
    }
    const clash = await prisma.booking.count({
      where: {
        propertyId: property.id, status: 'APPROVED',
        moveInDate: { lt: data.checkOutDate }, checkOutDate: { gt: data.moveInDate },
      },
    });
    if (clash > 0) throw new AppError(409, 'Those nights are already booked');
  } else {
    data.checkOutDate = undefined;
  }

  const waiting = await prisma.booking.count({
    where: { propertyId: data.propertyId, userId: req.user!.id, status: 'PENDING' },
  });
  if (waiting > 0) throw new AppError(409, 'You already have a request waiting for this house');

  const booking = await prisma.booking.create({ data: { ...data, userId: req.user!.id } });
  void notify(property.ownerId, 'BOOKING_NEW', property.title, '/bookings');
  res.status(201).json({ booking });
}));

// Requests I have sent
router.get('/mine', asyncHandler(async (req, res) => {
  const items = await list({ userId: req.user!.id });
  res.json({ items });
}));

// How many requests for my own houses still need an answer
router.get('/pending-count', asyncHandler(async (req, res) => {
  const count = await prisma.booking.count({ where: { status: 'PENDING', property: { ownerId: req.user!.id } } });
  res.json({ count });
}));

// Requests for my houses (admin sees all)
router.get('/received', requireRole('OWNER', 'ADMIN'), asyncHandler(async (req, res) => {
  const where = req.user!.role === 'ADMIN' ? {} : { property: { ownerId: req.user!.id } };
  const items = await list(where);
  res.json({ items });
}));

// Owner or admin approves / rejects; the person who asked can cancel.
router.patch('/:id', asyncHandler(async (req, res) => {
  const { status } = z.object({ status: z.enum(['APPROVED', 'REJECTED', 'CANCELLED']) }).parse(req.body);
  const booking = await prisma.booking.findUnique({
    where: { id: req.params.id },
    include: { property: { select: { ownerId: true, title: true } } },
  });
  if (!booking) throw new AppError(404, 'Request not found');

  const allowed = status === 'CANCELLED'
    ? booking.userId === req.user!.id
    : req.user!.role === 'ADMIN' || booking.property.ownerId === req.user!.id;
  if (!allowed) throw new AppError(403, 'You do not have permission to do this');

  // Other people whose requests are turned down because this one was accepted.
  let passedOver: string[] = [];
  await prisma.$transaction(async (tx) => {
    // Only a request that is still waiting can change.
    const changed = await tx.booking.updateMany({ where: { id: booking.id, status: 'PENDING' }, data: { status } });
    if (changed.count === 0) throw new AppError(409, 'This request has already been answered');

    if (status !== 'APPROVED') return;

    const property = await tx.property.findUniqueOrThrow({ where: { id: booking.propertyId } });
    if (property.status !== 'AVAILABLE') throw new AppError(409, 'This house is not available');

    if (property.rentPeriod === 'NIGHTLY' && booking.checkOutDate) {
      // Short stay: the house stays listed; only the same nights are blocked.
      const overlap = {
        propertyId: property.id, id: { not: booking.id },
        moveInDate: { lt: booking.checkOutDate }, checkOutDate: { gt: booking.moveInDate },
      };
      if (await tx.booking.count({ where: { ...overlap, status: 'APPROVED' } })) {
        throw new AppError(409, 'Those nights are already booked');
      }
      passedOver = (await tx.booking.findMany({ where: { ...overlap, status: 'PENDING' }, select: { userId: true } })).map((b) => b.userId);
      await tx.booking.updateMany({ where: { ...overlap, status: 'PENDING' }, data: { status: 'REJECTED' } });
    } else {
      // Monthly rental: take the house off the market.
      await tx.property.update({ where: { id: property.id }, data: { status: 'RENTED' } });
      const others = { propertyId: property.id, status: 'PENDING' as const };
      passedOver = (await tx.booking.findMany({ where: others, select: { userId: true } })).map((b) => b.userId);
      await tx.booking.updateMany({ where: others, data: { status: 'REJECTED' } });
    }
  }, { isolationLevel: 'Serializable' });
  const { title, ownerId } = booking.property;
  if (status === 'CANCELLED') void notify(ownerId, 'BOOKING_CANCELLED', title, '/bookings');
  else void notify(booking.userId, status === 'APPROVED' ? 'BOOKING_APPROVED' : 'BOOKING_REJECTED', title, '/bookings');
  void notify(passedOver.filter((id) => id !== booking.userId), 'BOOKING_REJECTED', title, '/bookings');
  res.json({ message: 'Updated' });
}));

export default router;
