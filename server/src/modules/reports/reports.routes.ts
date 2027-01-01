import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { requireAuth, requireRole } from '../../middleware/auth';
import { contactLimit } from '../../middleware/limits';
import { requireVerified } from '../../middleware/verified';
import { logAdmin } from '../../utils/adminLog';
import { notifyAdmins } from '../../utils/notify';
import { asyncHandler } from '../../utils/asyncHandler';
import { AppError } from '../../utils/AppError';

const router = Router();
router.use(requireAuth);

router.post('/', contactLimit, requireVerified, asyncHandler(async (req, res) => {
  const data = z.object({
    propertyId: z.string().uuid(),
    reason: z.enum(['FRAUD', 'WRONG_INFO', 'TAKEN', 'OTHER']),
    details: z.string().trim().max(1000).optional(),
  }).parse(req.body);
  const property = await prisma.property.findUnique({ where: { id: data.propertyId } });
  if (!property || (property.status !== 'AVAILABLE' && property.status !== 'RENTED')) {
    throw new AppError(404, 'House not found');
  }
  if (property.ownerId === req.user!.id) throw new AppError(400, 'This is your own house');

  // One report per person per house; reporting again updates it.
  await prisma.report.upsert({
    where: { propertyId_userId: { propertyId: data.propertyId, userId: req.user!.id } },
    update: { reason: data.reason, details: data.details, status: 'OPEN' },
    create: { ...data, userId: req.user!.id },
  });
  void notifyAdmins('REPORT_NEW', property.title, '/admin/reports');
  res.status(201).json({ message: 'Report sent' });
}));

router.get('/', requireRole('ADMIN'), asyncHandler(async (_req, res) => {
  const items = await prisma.report.findMany({
    where: { status: 'OPEN' },
    orderBy: { createdAt: 'desc' },
    include: {
      property: { select: { id: true, title: true, area: true, city: true } },
      user: { select: { id: true, name: true } },
    },
  });
  res.json({ items });
}));

router.patch('/:id', requireRole('ADMIN'), asyncHandler(async (req, res) => {
  const { status } = z.object({ status: z.enum(['DISMISSED', 'ACTIONED']) }).parse(req.body);
  const report = await prisma.report.update({
    where: { id: req.params.id }, data: { status }, include: { property: { select: { title: true } } },
  });
  await logAdmin(req, 'REPORT', report.property.title, status);
  res.json({ message: 'Updated' });
}));

export default router;
