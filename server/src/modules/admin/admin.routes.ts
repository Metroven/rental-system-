import { Router } from 'express';
import { PropertyStatus, Role } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { requireAuth, requireRole } from '../../middleware/auth';
import { asyncHandler } from '../../utils/asyncHandler';
import { logAdmin } from '../../utils/adminLog';
import { notify } from '../../utils/notify';
import { AppError } from '../../utils/AppError';

const router = Router();
router.use(requireAuth, requireRole('ADMIN'));

// Dashboard numbers
router.get('/stats', asyncHandler(async (_req, res) => {
  // Months are counted in Tanzanian time (UTC+3).
  const monthOf = (d: Date) => new Date(d.getTime() + 3 * 60 * 60 * 1000).toISOString().slice(0, 7);
  const [year, month] = monthOf(new Date()).split('-').map(Number);
  const months = Array.from({ length: 6 }, (_, i) => new Date(Date.UTC(year, month - 6 + i, 1)).toISOString().slice(0, 7));
  const since = new Date(`${months[0]}-01T00:00:00+03:00`);
  const countIn = (rows: { createdAt: Date }[], key: string) => rows.filter((r) => monthOf(r.createdAt) === key).length;
  const [
    usersTotal, admins, owners, clients,
    housesTotal, available, pending, rented, hidden,
    inquiries, saved,
    newUsers, newHouses, byCity, byType,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { role: 'ADMIN' } }),
    prisma.user.count({ where: { role: 'OWNER' } }),
    prisma.user.count({ where: { role: 'CLIENT' } }),
    prisma.property.count(),
    prisma.property.count({ where: { status: 'AVAILABLE' } }),
    prisma.property.count({ where: { status: 'PENDING' } }),
    prisma.property.count({ where: { status: 'RENTED' } }),
    prisma.property.count({ where: { status: 'HIDDEN' } }),
    prisma.inquiry.count(),
    prisma.favorite.count(),
    prisma.user.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
    prisma.property.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
    prisma.property.groupBy({ by: ['city'], _count: { _all: true } }),
    prisma.property.groupBy({ by: ['type'], _count: { _all: true } }),
  ]);
  res.json({
    users: { total: usersTotal, admins, owners, clients },
    houses: { total: housesTotal, available, pending, rented, hidden },
    inquiries,
    saved,
    monthly: months.map((key) => ({ month: key, users: countIn(newUsers, key), houses: countIn(newHouses, key) })),
    byCity: byCity.map((c) => ({ label: c.city, count: c._count._all })),
    byType: byType.map((c) => ({ label: c.type, count: c._count._all })),
  });
}));

// All houses, any status (for approval and hiding)
router.get('/properties', asyncHandler(async (req, res) => {
  const { status } = z.object({ status: z.nativeEnum(PropertyStatus).optional() }).parse(req.query);
  const items = await prisma.property.findMany({
    where: status ? { status } : {},
    orderBy: { createdAt: 'desc' },
    take: 200,
    select: {
      id: true, title: true, type: true, rooms: true, rent: true, area: true, city: true, status: true, rentPeriod: true, banReason: true, featuredUntil: true,
      images: { orderBy: { isCover: 'desc' }, take: 1, select: { url: true } },
      owner: { select: { id: true, name: true } },
    },
  });
  res.json({ items });
}));

// Users
router.get('/users', asyncHandler(async (req, res) => {
  const { q } = z.object({ q: z.string().trim().optional() }).parse(req.query);
  const items = await prisma.user.findMany({
    where: q
      ? {
          OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { email: { contains: q, mode: 'insensitive' } },
            { phone: { contains: q } },
          ],
        }
      : {},
    orderBy: { createdAt: 'desc' },
    take: 200,
    select: {
      id: true, name: true, email: true, phone: true, role: true, verified: true, createdAt: true,
      _count: { select: { properties: true } },
    },
  });
  res.json({ items });
}));

router.patch('/users/:id/role', asyncHandler(async (req, res) => {
  const { role } = z.object({ role: z.nativeEnum(Role) }).parse(req.body);
  if (req.params.id === req.user!.id) throw new AppError(400, 'You cannot change your own role');
  const user = await prisma.user.update({
    where: { id: req.params.id },
    data: { role },
    select: { id: true, name: true, role: true, email: true },
  });
  await logAdmin(req, 'USER_ROLE', `${user.name} (${user.email})`, role);
  void notify(req.params.id, 'ROLE_CHANGED', '', '/profile');
  res.json({ user: { id: user.id, name: user.name, role: user.role } });
}));

router.patch('/users/:id/verified', asyncHandler(async (req, res) => {
  const verified = req.body?.verified === true;
  const user = await prisma.user.update({ where: { id: req.params.id }, data: { verified } });
  await logAdmin(req, 'USER_VERIFIED', `${user.name} (${user.email})`, verified ? 'on' : 'off');
  if (verified) void notify(req.params.id, 'VERIFIED', '', '/profile');
  res.json({ verified });
}));

// The latest admin actions. There is deliberately no way to edit or delete them here.
router.get('/log', asyncHandler(async (_req, res) => {
  const items = await prisma.adminLog.findMany({ orderBy: { createdAt: 'desc' }, take: 200 });
  res.json({ items });
}));

export default router;
