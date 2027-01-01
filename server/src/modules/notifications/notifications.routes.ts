import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { requireAuth } from '../../middleware/auth';
import { asyncHandler } from '../../utils/asyncHandler';

const router = Router();
router.use(requireAuth);

const KEEP_DAYS = 90;

router.get('/', asyncHandler(async (req, res) => {
  const old = new Date(Date.now() - KEEP_DAYS * 24 * 60 * 60 * 1000);
  await prisma.notification.deleteMany({ where: { userId: req.user!.id, createdAt: { lt: old } } });
  const items = await prisma.notification.findMany({
    where: { userId: req.user!.id }, orderBy: { createdAt: 'desc' }, take: 50,
    select: { id: true, type: true, about: true, link: true, readAt: true, createdAt: true },
  });
  res.json({ items });
}));

// Every red number in the app, in one request.
router.get('/counts', asyncHandler(async (req, res) => {
  const me = req.user!.id;
  const [messages, notifications, requests] = await Promise.all([
    prisma.message.count({ where: { recipientId: me, readAt: null } }),
    prisma.notification.count({ where: { userId: me, readAt: null } }),
    req.user!.role === 'CLIENT' ? 0 : prisma.booking.count({ where: { status: 'PENDING', property: { ownerId: me } } }),
  ]);
  res.json({ messages, notifications, requests });
}));

router.get('/unread', asyncHandler(async (req, res) => {
  const count = await prisma.notification.count({ where: { userId: req.user!.id, readAt: null } });
  res.json({ count });
}));

// Marks what the user has just seen. The time limit keeps later arrivals unread.
router.post('/read', asyncHandler(async (req, res) => {
  const { upTo } = z.object({ upTo: z.coerce.date() }).parse(req.body);
  await prisma.notification.updateMany({
    where: { userId: req.user!.id, readAt: null, createdAt: { lte: upTo } }, data: { readAt: new Date() },
  });
  res.json({ message: 'Read' });
}));

export default router;
