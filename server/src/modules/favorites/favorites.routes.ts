import { Router } from 'express';
import { prisma } from '../../config/prisma';
import { requireAuth } from '../../middleware/auth';
import { asyncHandler } from '../../utils/asyncHandler';
import { AppError } from '../../utils/AppError';

const router = Router();
router.use(requireAuth);

// Imehifadhiwa (Saved)
router.get('/', asyncHandler(async (req, res) => {
  const favorites = await prisma.favorite.findMany({
    where: { userId: req.user!.id, property: { status: { in: ['AVAILABLE', 'RENTED'] } } },
    orderBy: { createdAt: 'desc' },
    include: {
      property: {
        select: {
          id: true, title: true, type: true, rooms: true, rent: true, area: true, city: true, status: true, rentPeriod: true,
          images: { orderBy: { isCover: 'desc' }, take: 1, select: { url: true } },
        },
      },
    },
  });
  res.json({ items: favorites.map((f) => f.property) });
}));

router.post('/:propertyId', asyncHandler(async (req, res) => {
  const property = await prisma.property.findUnique({ where: { id: req.params.propertyId } });
  if (!property || property.status === 'HIDDEN' || property.status === 'PENDING' || property.status === 'BANNED') {
    throw new AppError(404, 'House not found');
  }
  await prisma.favorite.upsert({
    where: { userId_propertyId: { userId: req.user!.id, propertyId: property.id } },
    update: {},
    create: { userId: req.user!.id, propertyId: property.id },
  });
  res.status(201).json({ saved: true });
}));

router.delete('/:propertyId', asyncHandler(async (req, res) => {
  await prisma.favorite.deleteMany({
    where: { userId: req.user!.id, propertyId: req.params.propertyId },
  });
  res.json({ saved: false });
}));

export default router;
