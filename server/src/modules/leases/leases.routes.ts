import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { requireAuth, requireRole } from '../../middleware/auth';
import { asyncHandler } from '../../utils/asyncHandler';
import { AppError } from '../../utils/AppError';
import { getOwnedProperty } from '../../utils/ownership';
import { logAdmin } from '../../utils/adminLog';
import { notify } from '../../utils/notify';
import { unpaidRent } from '../../utils/rent';

const router = Router();
router.use(requireAuth);
const manager = requireRole('OWNER', 'ADMIN');

const include = {
  property: { select: { id: true, title: true, area: true, city: true, ownerId: true, owner: { select: { name: true } } } },
  tenant: { select: { id: true, name: true, phone: true } },
  payments: { orderBy: { paidOn: 'desc' as const } },
};

router.get('/mine', asyncHandler(async (req, res) => {
  const items = await prisma.lease.findMany({ where: { tenantId: req.user!.id }, orderBy: { createdAt: 'desc' }, include });
  res.json({ items });
}));

router.get('/managed', manager, asyncHandler(async (req, res) => {
  const where = req.user!.role === 'ADMIN' ? {} : { property: { ownerId: req.user!.id } };
  const items = await prisma.lease.findMany({ where, orderBy: { createdAt: 'desc' }, include });
  res.json({ items });
}));

// Only people who already contacted or requested this house can be made its tenant.
const contacted = (propertyId: string) => ({
  OR: [{ bookings: { some: { propertyId } } }, { inquiries: { some: { propertyId } } }],
});

router.get('/candidates', manager, asyncHandler(async (req, res) => {
  const { propertyId } = z.object({ propertyId: z.string().uuid() }).parse(req.query);
  await getOwnedProperty(req, propertyId);
  const items = await prisma.user.findMany({ where: contacted(propertyId), select: { id: true, name: true, phone: true } });
  res.json({ items });
}));

router.post('/', manager, asyncHandler(async (req, res) => {
  const data = z.object({
    propertyId: z.string().uuid(),
    tenantId: z.string().uuid(),
    startDate: z.coerce.date(),
    endDate: z.coerce.date(),
    monthlyRent: z.coerce.number().positive().max(1_000_000_000),
  }).parse(req.body);
  if (data.endDate <= data.startDate) throw new AppError(400, 'The end date must be after the start date');

  const property = await getOwnedProperty(req, data.propertyId);
  if (property.rentPeriod !== 'MONTHLY') throw new AppError(400, 'Leases are for monthly rentals only');
  const tenant = await prisma.user.count({ where: { id: data.tenantId, ...contacted(property.id) } });
  if (!tenant || data.tenantId === property.ownerId) throw new AppError(400, 'Choose a tenant who contacted you about this house');

  // The lease does nothing until the tenant accepts it.
  const lease = await prisma.$transaction(async (tx) => {
    if (await tx.lease.count({ where: { propertyId: property.id, status: { in: ['ACTIVE', 'PENDING'] } } })) {
      throw new AppError(409, 'This house already has a lease, or one waiting for an answer');
    }
    const created = await tx.lease.create({ data: { ...data, status: 'PENDING' } });
    await tx.message.create({
      data: {
        senderId: property.ownerId, recipientId: data.tenantId, propertyId: property.id,
        body: `Umetumiwa mkataba wa ${property.title}. Fungua "Kodi na Mikataba" ukubali au ukatae.\n\nYou have a lease to review for ${property.title}. Open "Rent and leases" to accept or decline it.`,
      },
    });
    return created;
  }, { isolationLevel: 'Serializable', maxWait: 10000, timeout: 20000 });
  await logAdmin(req, 'LEASE_CREATE', property.title);
  void notify(data.tenantId, 'LEASE_NEW', property.title, '/leases');
  res.status(201).json({ lease });
}));

// Only the tenant can accept or decline.
router.post('/:id/respond', asyncHandler(async (req, res) => {
  const { accept } = z.object({ accept: z.boolean() }).parse(req.body);
  const lease = await prisma.lease.findUnique({
    where: { id: req.params.id }, include: { property: { select: { id: true, title: true, ownerId: true } } },
  });
  if (!lease || lease.tenantId !== req.user!.id) throw new AppError(404, 'Lease not found');

  await prisma.$transaction(async (tx) => {
    const changed = await tx.lease.updateMany({
      where: { id: lease.id, status: 'PENDING' }, data: { status: accept ? 'ACTIVE' : 'DECLINED' },
    });
    if (!changed.count) throw new AppError(409, 'This lease has already been answered');
    if (!accept) return;
    if (await tx.lease.count({ where: { propertyId: lease.propertyId, status: 'ACTIVE', id: { not: lease.id } } })) {
      throw new AppError(409, 'This house already has an active lease');
    }
    await tx.property.updateMany({ where: { id: lease.propertyId, status: 'AVAILABLE' }, data: { status: 'RENTED' } });
  }, { isolationLevel: 'Serializable', maxWait: 10000, timeout: 20000 });
  void notify(lease.property.ownerId, accept ? 'LEASE_ACCEPTED' : 'LEASE_DECLINED', lease.property.title, '/leases');
  res.json({ message: 'Updated' });
}));

/** Loads a lease and makes sure the current user owns the house (or is an admin). */
async function ownLease(userId: string, role: string, id: string) {
  const lease = await prisma.lease.findUnique({ where: { id }, include: { property: { select: { ownerId: true, title: true } } } });
  if (!lease) throw new AppError(404, 'Lease not found');
  if (role !== 'ADMIN' && lease.property.ownerId !== userId) throw new AppError(403, 'You do not have permission to do this');
  return lease;
}

router.post('/:id/payments', manager, asyncHandler(async (req, res) => {
  const data = z.object({
    month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
    amount: z.coerce.number().positive().max(1_000_000_000),
    method: z.enum(['CASH', 'MOBILE', 'BANK']),
    paidOn: z.coerce.date(),
    note: z.string().trim().max(200).optional(),
  }).parse(req.body);
  const lease = await ownLease(req.user!.id, req.user!.role, req.params.id);
  if (lease.status === 'PENDING' || lease.status === 'DECLINED') {
    throw new AppError(409, 'The tenant has not accepted this lease');
  }
  const payment = await prisma.payment.create({ data: { ...data, leaseId: lease.id } });
  void notify(lease.tenantId, 'PAYMENT_RECORDED', `${lease.property.title}, ${data.month}`, '/leases');
  if (lease.property.ownerId !== req.user!.id) await logAdmin(req, 'PAYMENT_ADD', lease.property.title, `${data.month}: ${data.amount}`);
  res.status(201).json({ payment });
}));

// To correct a mistake
router.delete('/:id/payments/:paymentId', manager, asyncHandler(async (req, res) => {
  const lease = await ownLease(req.user!.id, req.user!.role, req.params.id);
  const removed = await prisma.payment.findFirst({ where: { id: req.params.paymentId, leaseId: lease.id } });
  await prisma.payment.deleteMany({ where: { id: req.params.paymentId, leaseId: lease.id } });
  if (removed) void notify(lease.tenantId, 'PAYMENT_REMOVED', `${lease.property.title}, ${removed.month}`, '/leases');
  if (removed && lease.property.ownerId !== req.user!.id) {
    await logAdmin(req, 'PAYMENT_DELETE', lease.property.title, `${removed.month}: ${removed.amount}`);
  }
  res.json({ message: 'Payment removed' });
}));

// Sends the tenant a message saying which house and months are unpaid.
router.post('/:id/remind', manager, asyncHandler(async (req, res) => {
  const { id } = await ownLease(req.user!.id, req.user!.role, req.params.id);
  const lease = await prisma.lease.findUniqueOrThrow({
    where: { id }, include: { property: { select: { id: true, title: true, area: true, ownerId: true } }, payments: true },
  });
  const { owed, months } = unpaidRent(lease);
  if (owed <= 0) throw new AppError(400, 'This tenant has no unpaid rent');

  const now = new Date();
  const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const house = `${lease.property.title}, ${lease.property.area}`;
  const amount = 'Tsh ' + owed.toLocaleString('en-US');
  await prisma.$transaction(async (tx) => {
    // Claiming the day first stops two quick taps from sending two reminders.
    const claimed = await tx.lease.updateMany({
      where: { id, OR: [{ remindedAt: null }, { remindedAt: { lt: dayAgo } }] }, data: { remindedAt: now },
    });
    if (!claimed.count) throw new AppError(429, 'A reminder was already sent in the last 24 hours');
    await tx.message.create({
      data: {
        // Sent as the owner, even when an admin presses the button, so replies reach the owner.
        senderId: lease.property.ownerId, recipientId: lease.tenantId, propertyId: lease.property.id,
        body: `Ukumbusho wa kodi: ${house}. Unadaiwa ${amount} (miezi: ${months.join(', ')}).\n\nRent reminder: ${house}. You owe ${amount} (months: ${months.join(', ')}).`,
      },
    });
  }, { maxWait: 10000, timeout: 20000 }); // the database can be slow to wake up
  void notify(lease.tenantId, 'RENT_REMINDER', lease.property.title, '/leases');
  res.json({ remindedAt: now });
}));

router.patch('/:id/end', manager, asyncHandler(async (req, res) => {
  const lease = await ownLease(req.user!.id, req.user!.role, req.params.id);
  const now = new Date();
  if (lease.status === 'PENDING' || lease.status === 'DECLINED') {
    // Never agreed to, so there is no record to keep. A claim on status avoids deleting one just accepted.
    const gone = await prisma.lease.deleteMany({ where: { id: lease.id, status: lease.status } });
    if (!gone.count) throw new AppError(409, 'This lease has already been answered');
  } else {
    await prisma.lease.update({
      where: { id: lease.id },
      data: { status: 'ENDED', endDate: lease.endDate > now ? now : lease.endDate },
    });
  }
  if (lease.property.ownerId !== req.user!.id) await logAdmin(req, 'LEASE_END', lease.property.title);
  // A declined offer needs no news to the person who declined it.
  if (lease.status === 'PENDING') void notify(lease.tenantId, 'LEASE_WITHDRAWN', lease.property.title, '/leases');
  if (lease.status === 'ACTIVE') void notify(lease.tenantId, 'LEASE_ENDED', lease.property.title, '/leases');
  res.json({ message: 'Lease ended' });
}));

export default router;
