import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { requireAuth } from '../../middleware/auth';
import { asyncHandler } from '../../utils/asyncHandler';
import { requireVerified } from '../../middleware/verified';
import { emailUser } from '../../utils/mail';
import { AppError } from '../../utils/AppError';

const router = Router();
router.use(requireAuth);

const person = { select: { id: true, name: true, role: true } } as const;
const between = (a: string, b: string) => ({
  OR: [{ senderId: a, recipientId: b }, { senderId: b, recipientId: a }],
});

/** Who may write to whom, so that strangers cannot send spam to any user. */
async function canMessage(me: { id: string; role: string }, otherId: string) {
  if (me.id === otherId) return false;
  if (me.role === 'ADMIN') return true;
  // There is already a conversation
  if (await prisma.message.count({ where: between(me.id, otherId) })) return true;
  // Anyone can write to the owner of a listed house
  if (await prisma.property.count({ where: { ownerId: otherId, status: { in: ['AVAILABLE', 'RENTED'] } } })) return true;
  // An owner can write to people who contacted, requested or rented one of their houses
  const mine = { property: { ownerId: me.id } };
  return (await prisma.user.count({
    where: { id: otherId, OR: [{ inquiries: { some: mine } }, { bookings: { some: mine } }, { leases: { some: mine } }] },
  })) > 0;
}

router.get('/unread', asyncHandler(async (req, res) => {
  const count = await prisma.message.count({ where: { recipientId: req.user!.id, readAt: null } });
  res.json({ count });
}));

// One row per person I have a conversation with, newest first
router.get('/', asyncHandler(async (req, res) => {
  const me = req.user!.id;
  const messages = await prisma.message.findMany({
    where: { OR: [{ senderId: me }, { recipientId: me }] },
    orderBy: { createdAt: 'desc' },
    take: 500,
    include: { sender: person, recipient: person },
  });
  const threads = new Map<string, { user: { id: string; name: string; role: string }; last: string; at: Date; unread: number }>();
  for (const m of messages) {
    const other = m.senderId === me ? m.recipient : m.sender;
    const thread = threads.get(other.id) ?? { user: other, last: m.body, at: m.createdAt, unread: 0 };
    if (m.recipientId === me && !m.readAt) thread.unread++;
    threads.set(other.id, thread);
  }
  res.json({ items: [...threads.values()] });
}));

router.get('/with/:userId', asyncHandler(async (req, res) => {
  const me = req.user!;
  const otherId = z.string().uuid().parse(req.params.userId);
  if (!(await canMessage(me, otherId))) throw new AppError(403, 'You cannot message this person');
  const user = await prisma.user.findUnique({ where: { id: otherId }, ...person });
  if (!user) throw new AppError(404, 'User not found');

  await prisma.message.updateMany({
    where: { senderId: otherId, recipientId: me.id, readAt: null }, data: { readAt: new Date() },
  });
  const latest = await prisma.message.findMany({
    where: between(me.id, otherId), orderBy: { createdAt: 'desc' }, take: 200,
    select: { id: true, senderId: true, body: true, propertyId: true, createdAt: true },
  });
  res.json({ user, items: latest.reverse() });
}));

router.post('/with/:userId', requireVerified, asyncHandler(async (req, res) => {
  const me = req.user!;
  const otherId = z.string().uuid().parse(req.params.userId);
  const data = z.object({
    body: z.string().trim().min(1, 'Write a message').max(2000),
    propertyId: z.string().uuid().optional(),
  }).parse(req.body);
  if (!(await canMessage(me, otherId))) throw new AppError(403, 'You cannot message this person');

  const recent = await prisma.message.count({ where: { senderId: me.id, createdAt: { gt: new Date(Date.now() - 60_000) } } });
  if (recent >= 20) throw new AppError(429, 'Too many messages. Wait a minute.');

  // Keep the house tag only if the house belongs to one of the two people.
  const house = data.propertyId
    ? await prisma.property.count({ where: { id: data.propertyId, ownerId: { in: [me.id, otherId] } } })
    : 0;
  // One email per batch of unread messages, not one per message.
  const waiting = await prisma.message.count({ where: { senderId: me.id, recipientId: otherId, readAt: null } });
  const message = await prisma.message.create({
    data: { senderId: me.id, recipientId: otherId, body: data.body, propertyId: house ? data.propertyId : null },
  });
  if (!waiting) void emailUser(otherId, 'Dalali Rentals: you have a new message', `/messages/${me.id}`);
  res.status(201).json({ message });
}));

export default router;
