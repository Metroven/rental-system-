import { Router } from 'express';
import { Prisma, PropertyStatus, PropertyType, RentPeriod } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { env } from '../../config/env';
import { deleteByUrl, uploadBuffer } from '../../config/cloudinary';
import { optionalAuth, requireAuth, requireRole } from '../../middleware/auth';
import { uploadLimit } from '../../middleware/limits';
import { requireVerifiedPhone } from '../../middleware/verified';
import { logAdmin } from '../../utils/adminLog';
import { notify, notifyAdmins } from '../../utils/notify';
import { upload } from '../../middleware/upload';
import { asyncHandler } from '../../utils/asyncHandler';
import { AppError } from '../../utils/AppError';
import { getOwnedProperty } from '../../utils/ownership';

const router = Router();

const imagesCover = { orderBy: { isCover: 'desc' as const }, select: { id: true, url: true, isCover: true } };

// ---------- validation ----------
const propertySchema = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(10).max(4000),
  type: z.nativeEnum(PropertyType),
  rooms: z.coerce.number().int().min(1).max(50),
  bathrooms: z.coerce.number().int().min(0).max(20).default(1),
  rent: z.coerce.number().positive().max(1_000_000_000),
  address: z.string().trim().min(3).max(200),
  city: z.string().trim().min(2).max(80),
  area: z.string().trim().min(2).max(80),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  rentPeriod: z.nativeEnum(RentPeriod).optional(),
  water: z.enum(['INCLUDED', 'SEPARATE', 'SHARED']).nullable().optional(),
  electricity: z.enum(['INCLUDED', 'OWN_METER', 'SHARED']).nullable().optional(),
});

const num = z.coerce.number();
const listSchema = z.object({
  q: z.string().trim().max(100).optional(),
  type: z.nativeEnum(PropertyType).optional(),
  area: z.string().trim().max(80).optional(),
  rentPeriod: z.nativeEnum(RentPeriod).optional(),
  city: z.string().trim().max(80).optional(),
  minPrice: num.optional(),
  maxPrice: num.optional(),
  rooms: num.int().optional(),
  north: num.optional(), south: num.optional(), east: num.optional(), west: num.optional(),
  page: num.int().min(1).max(1000).default(1),
  limit: num.int().min(1).max(50).default(20),
});

// ---------- GET /properties  (Nyumbani: search and list) ----------
router.get('/', asyncHandler(async (req, res) => {
  const f = listSchema.parse(req.query);
  const where: Prisma.PropertyWhereInput = { status: 'AVAILABLE' };

  if (f.q) {
    where.OR = [
      { title: { contains: f.q, mode: 'insensitive' } },
      { area: { contains: f.q, mode: 'insensitive' } },
      { city: { contains: f.q, mode: 'insensitive' } },
      { address: { contains: f.q, mode: 'insensitive' } },
    ];
  }
  if (f.type) where.type = f.type;
  if (f.rentPeriod) where.rentPeriod = f.rentPeriod;
  if (f.area) where.area = { contains: f.area, mode: 'insensitive' };
  if (f.city) where.city = { equals: f.city, mode: 'insensitive' };
  if (f.rooms) where.rooms = f.rooms;
  if (f.minPrice !== undefined || f.maxPrice !== undefined) {
    where.rent = { gte: f.minPrice, lte: f.maxPrice };
  }
  if (f.north !== undefined && f.south !== undefined && f.east !== undefined && f.west !== undefined) {
    where.lat = { gte: f.south, lte: f.north };
    where.lng = { gte: f.west, lte: f.east };
  }

  // Promoted houses (paid for, not yet expired) come first. Both groups respect the search filters.
  const now = new Date();
  const promoted: Prisma.PropertyWhereInput = { AND: [where, { featuredUntil: { gt: now } }] };
  const ordinary: Prisma.PropertyWhereInput = { AND: [where, { OR: [{ featuredUntil: null }, { featuredUntil: { lte: now } }] }] };
  const select = {
    id: true, title: true, type: true, rooms: true, rent: true, area: true, city: true,
    lat: true, lng: true, status: true, rentPeriod: true, createdAt: true, featuredUntil: true,
    owner: { select: { verified: true } },
    images: { ...imagesCover, take: 1 },
  };
  const skip = (f.page - 1) * f.limit;
  const [promotedCount, total] = await Promise.all([
    prisma.property.count({ where: promoted }),
    prisma.property.count({ where }),
  ]);
  const first = await prisma.property.findMany({
    where: promoted, orderBy: { featuredUntil: 'desc' }, skip, take: f.limit, select,
  });
  const rest = first.length < f.limit
    ? await prisma.property.findMany({
        where: ordinary, orderBy: { createdAt: 'desc' },
        skip: Math.max(skip - promotedCount, 0), take: f.limit - first.length, select,
      })
    : [];
  const items = [...first, ...rest];

  res.json({ items, total, page: f.page, pages: Math.ceil(total / f.limit) });
}));

// ---------- GET /properties/mine  (Nyumba Zangu) ----------
router.get('/mine', requireAuth, requireRole('OWNER', 'ADMIN'), asyncHandler(async (req, res) => {
  const items = await prisma.property.findMany({
    where: { ownerId: req.user!.id },
    orderBy: { createdAt: 'desc' },
    include: { images: { ...imagesCover, take: 1 } },
  });
  res.json({ items });
}));

// ---------- GET /properties/:id  (Maelezo Nyumba) ----------
router.get('/:id', optionalAuth, asyncHandler(async (req, res) => {
  const property = await prisma.property.findUnique({
    where: { id: req.params.id },
    include: {
      images: imagesCover,
      owner: { select: { id: true, name: true, avatarUrl: true, phone: true, verified: true } },
    },
  });
  if (!property) throw new AppError(404, 'House not found');

  const viewer = req.user;
  const isOwnerOrAdmin = viewer && (viewer.role === 'ADMIN' || viewer.id === property.ownerId);
  const visible = property.status === 'AVAILABLE' || property.status === 'RENTED';
  if (!visible && !isOwnerOrAdmin) throw new AppError(404, 'House not found');

  // Owner phone is shown only to logged-in users, to reduce spam.
  const owner = viewer ? property.owner : { ...property.owner, phone: null };
  const isSaved = viewer
    ? Boolean(await prisma.favorite.findUnique({
        where: { userId_propertyId: { userId: viewer.id, propertyId: property.id } },
      }))
    : false;

  res.json({ property: { ...property, owner }, isSaved });
}));

// ---------- POST /properties  (Ongeza Nyumba -> Weka Nyumba) ----------
router.post('/', requireAuth, requireRole('OWNER', 'ADMIN'), requireVerifiedPhone, asyncHandler(async (req, res) => {
  const data = propertySchema.parse(req.body);
  const needsApproval = env.LISTING_MODERATION === 'true' && req.user!.role !== 'ADMIN';
  const property = await prisma.property.create({
    data: { ...data, ownerId: req.user!.id, status: needsApproval ? 'PENDING' : 'AVAILABLE' },
  });
  if (needsApproval) void notifyAdmins('HOUSE_PENDING', property.title, '/admin');
  res.status(201).json({ property });
}));

// ---------- PUT / DELETE own house ----------
router.put('/:id', requireAuth, requireRole('OWNER', 'ADMIN'), asyncHandler(async (req, res) => {
  const current = await getOwnedProperty(req, req.params.id);
  const data = propertySchema.partial().parse(req.body);
  const property = await prisma.property.update({ where: { id: req.params.id }, data });
  if (current.ownerId !== req.user!.id) await logAdmin(req, 'HOUSE_EDIT', property.title);
  res.json({ property });
}));

router.delete('/:id', requireAuth, requireRole('OWNER', 'ADMIN'), asyncHandler(async (req, res) => {
  const current = await getOwnedProperty(req, req.params.id);
  if (await prisma.lease.count({ where: { propertyId: req.params.id, status: { in: ['ACTIVE', 'ENDED'] } } })) {
    throw new AppError(409, 'This house has lease and payment records, so it cannot be deleted');
  }
  const images = await prisma.propertyImage.findMany({ where: { propertyId: req.params.id }, select: { url: true } });
  await prisma.property.delete({ where: { id: req.params.id } });
  await Promise.all(images.map((i) => deleteByUrl(i.url)));
  if (current.ownerId !== req.user!.id) await logAdmin(req, 'HOUSE_DELETE', current.title);
  res.json({ message: 'House deleted' });
}));

// ---------- owner marks own house rented / available ----------
router.patch('/:id/availability', requireAuth, requireRole('OWNER', 'ADMIN'), asyncHandler(async (req, res) => {
  const current = await getOwnedProperty(req, req.params.id);
  const { status } = z.object({ status: z.enum(['AVAILABLE', 'RENTED']) }).parse(req.body);
  // PENDING and HIDDEN are admin decisions, so an owner cannot switch them back on.
  if (current.status !== 'AVAILABLE' && current.status !== 'RENTED') {
    throw new AppError(403, 'Only the admin can change the status of this house');
  }
  const property = await prisma.property.update({ where: { id: req.params.id }, data: { status } });
  res.json({ property });
}));

// ---------- photos ----------
router.post('/:id/images', requireAuth, requireRole('OWNER', 'ADMIN'), uploadLimit, upload.array('images', 8),
  asyncHandler(async (req, res) => {
    await getOwnedProperty(req, req.params.id);
    const files = (req.files as Express.Multer.File[]) ?? [];
    if (files.length === 0) throw new AppError(400, 'Choose at least one photo');

    const existing = await prisma.propertyImage.count({ where: { propertyId: req.params.id } });
    if (existing + files.length > 8) throw new AppError(400, 'A house can have at most 8 photos');

    const hasCover = (await prisma.propertyImage.count({
      where: { propertyId: req.params.id, isCover: true },
    })) > 0;

    const urls = await Promise.all(files.map((f) => uploadBuffer(f.buffer, 'taggi/properties')));
    await prisma.propertyImage.createMany({
      data: urls.map((url, i) => ({ propertyId: req.params.id, url, isCover: !hasCover && i === 0 })),
    });
    const images = await prisma.propertyImage.findMany({ where: { propertyId: req.params.id }, orderBy: { isCover: 'desc' } });
    res.status(201).json({ images });
  }));

router.delete('/:id/images/:imageId', requireAuth, requireRole('OWNER', 'ADMIN'), asyncHandler(async (req, res) => {
  await getOwnedProperty(req, req.params.id);
  const image = await prisma.propertyImage.findFirst({ where: { id: req.params.imageId, propertyId: req.params.id } });
  if (!image) throw new AppError(404, 'Photo not found');
  await prisma.propertyImage.delete({ where: { id: image.id } });
  await deleteByUrl(image.url);
  if (image.isCover) {
    const next = await prisma.propertyImage.findFirst({ where: { propertyId: req.params.id } });
    if (next) await prisma.propertyImage.update({ where: { id: next.id }, data: { isCover: true } });
  }
  res.json({ message: 'Photo removed' });
}));

// ---------- admin: paid promotion ----------
router.patch('/:id/feature', requireAuth, requireRole('ADMIN'), asyncHandler(async (req, res) => {
  const { days } = z.object({ days: z.number().int().min(0).max(365) }).parse(req.body); // 0 stops it
  const current = await prisma.property.findUnique({ where: { id: req.params.id } });
  if (!current) throw new AppError(404, 'House not found');
  if (days > 0 && current.status !== 'AVAILABLE') throw new AppError(400, 'Only available houses can be promoted');

  // Paying again while still promoted adds the days on top of what is left.
  const from = Math.max(Date.now(), current.featuredUntil?.getTime() ?? 0);
  const featuredUntil = days === 0 ? null : new Date(from + days * 24 * 60 * 60 * 1000);
  const property = await prisma.property.update({ where: { id: current.id }, data: { featuredUntil } });
  await logAdmin(req, 'HOUSE_PROMOTE', current.title, `${days} days`);
  if (days > 0 && current.ownerId !== req.user!.id) void notify(current.ownerId, 'HOUSE_PROMOTED', current.title, `/properties/${current.id}`);
  res.json({ property });
}));

// ---------- admin moderation (approve, hide, ban) ----------
router.patch('/:id/status', requireAuth, requireRole('ADMIN'), asyncHandler(async (req, res) => {
  const { status, reason } = z.object({
    status: z.nativeEnum(PropertyStatus),
    reason: z.string().trim().max(500).optional(),
  }).parse(req.body);
  if (status === 'BANNED' && !reason) throw new AppError(400, 'Give a reason for the ban');

  const before = await prisma.property.findUnique({ where: { id: req.params.id }, select: { status: true } });
  let turnedDown: string[] = [];
  const property = await prisma.property.update({
    where: { id: req.params.id },
    data: {
      status, banReason: status === 'BANNED' ? reason : null,
      ...(status === 'BANNED' ? { featuredUntil: null } : {}),
    },
  });
  if (status === 'BANNED') {
    await prisma.report.updateMany({ where: { propertyId: property.id }, data: { status: 'ACTIONED' } });
    const waiting = { propertyId: property.id, status: 'PENDING' as const };
    turnedDown = (await prisma.booking.findMany({ where: waiting, select: { userId: true } })).map((b) => b.userId);
    await prisma.booking.updateMany({ where: waiting, data: { status: 'REJECTED' } });
  }
  await logAdmin(req, 'HOUSE_STATUS', property.title, status === 'BANNED' ? `${status}: ${reason}` : status);
  const news = ({ AVAILABLE: 'HOUSE_APPROVED', HIDDEN: 'HOUSE_HIDDEN', BANNED: 'HOUSE_BANNED' } as const)[status as 'AVAILABLE'];
  if (news && before?.status !== status && property.ownerId !== req.user!.id) {
    void notify(property.ownerId, news, property.title, `/properties/${property.id}`);
  }
  void notify(turnedDown, 'BOOKING_REJECTED', property.title, '/bookings');
  res.json({ property });
}));

export default router;
