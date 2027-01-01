import { Request } from 'express';
import { prisma } from '../config/prisma';

/** Records what an admin did. A logging problem is reported but never undoes or blocks the action. */
export async function logAdmin(req: Request, action: string, target: string, details = '') {
  if (req.user?.role !== 'ADMIN') return;
  try {
    await prisma.adminLog.create({
      data: { adminId: req.user.id, adminName: req.user.name, action, target: target.slice(0, 200), details: details.slice(0, 500) },
    });
  } catch (err) {
    console.error('Could not record admin action', action, err);
  }
}
