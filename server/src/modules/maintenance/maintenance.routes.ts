import { Router } from 'express';
import { MaintenanceStatus } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { uploadBuffer } from '../../config/cloudinary';
import { requireAuth } from '../../middleware/auth';
import { uploadLimit } from '../../middleware/limits';
import { upload } from '../../middleware/upload';
import { asyncHandler } from '../../utils/asyncHandler';
import { AppError } from '../../utils/AppError';
import { openAndRecent } from '../../utils/lists';
import { notify } from '../../utils/notify';

const router = Router();
router.use(requireAuth);

const include = {
  property: { select: { id: true, title: true, ownerId: true } },
  user: { select: { id: true, name: true, phone: true } },
};

// My own requests, plus the requests for houses I manage
router.get('/', asyncHandler(async (req, res) => {
  const me = req.user!;
  const where = me.role === 'ADMIN' ? {} : { OR: [{ userId: me.id }, { property: { ownerId: me.id } }] };
  const items = await openAndRecent(
    () => prisma.maintenanceRequest.findMany({ where: { ...where, status: { not: 'DONE' } }, include }),
    (take) => prisma.maintenanceRequest.findMany({ where: { ...where, status: 'DONE' }, orderBy: { createdAt: 'desc' }, take, include }),
  );
  res.json({ items });
}));

router.post('/', uploadLimit, upload.single('photo'), asyncHandler(async (req, res) => {
  const data = z.object({
    propertyId: z.string().uuid(),
    title: z.string().trim().min(3).max(100),
    description: z.string().trim().min(5).max(2000),
  }).parse(req.body);
  const lease = await prisma.lease.findFirst({
    where: { propertyId: data.propertyId, tenantId: req.user!.id, status: 'ACTIVE' },
    include: { property: { select: { ownerId: true, title: true } } },
  });
  if (!lease) throw new AppError(403, 'Only the current tenant can report a problem');

  const imageUrl = req.file ? await uploadBuffer(req.file.buffer, 'taggi/maintenance') : undefined;
  const request = await prisma.maintenanceRequest.create({ data: { ...data, imageUrl, userId: req.user!.id } });
  void notify(lease.property.ownerId, 'REPAIR_NEW', lease.property.title, '/maintenance');
  res.status(201).json({ request });
}));

router.patch('/:id', asyncHandler(async (req, res) => {
  const { status } = z.object({ status: z.nativeEnum(MaintenanceStatus) }).parse(req.body);
  const request = await prisma.maintenanceRequest.findUnique({ where: { id: req.params.id }, include });
  if (!request) throw new AppError(404, 'Request not found');
  if (req.user!.role !== 'ADMIN' && request.property.ownerId !== req.user!.id) {
    throw new AppError(403, 'You do not have permission to do this');
  }
  await prisma.maintenanceRequest.update({ where: { id: request.id }, data: { status } });
  if (status !== request.status) void notify(request.userId, `REPAIR_${status}`, request.property.title, '/maintenance');
  res.json({ message: 'Updated' });
}));

export default router;
