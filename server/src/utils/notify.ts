import { prisma } from '../config/prisma';
import { emailUser } from './mail';

// The English line used for the email copy. The app shows its own text in the user's language.
const SUBJECTS = {
  BOOKING_NEW: 'New booking request', BOOKING_APPROVED: 'Your booking request was accepted',
  BOOKING_REJECTED: 'Your booking request was not accepted', BOOKING_CANCELLED: 'A booking request was cancelled',
  INQUIRY_NEW: 'Someone asked about your house',
  REPAIR_NEW: 'A tenant reported a problem', REPAIR_OPEN: 'Your repair request was reopened',
  REPAIR_IN_PROGRESS: 'Work has started on your repair request', REPAIR_DONE: 'Your repair request is done',
  LEASE_NEW: 'Please review a lease', LEASE_ACCEPTED: 'Your lease was accepted', LEASE_DECLINED: 'Your lease was declined',
  LEASE_ENDED: 'Your lease was ended', LEASE_WITHDRAWN: 'A lease offer was withdrawn',
  PAYMENT_RECORDED: 'A rent payment was recorded', PAYMENT_REMOVED: 'A rent payment record was removed',
  RENT_REMINDER: 'Rent reminder',
  HOUSE_APPROVED: 'Your listing is now live', HOUSE_HIDDEN: 'Your listing was hidden', HOUSE_BANNED: 'Your listing was banned',
  HOUSE_PROMOTED: 'Your listing was promoted', HOUSE_PENDING: 'A listing is waiting for approval',
  REPORT_NEW: 'A listing was reported', VERIFIED: 'You are now a verified owner', ROLE_CHANGED: 'Your account type changed',
} as const;

export type NotificationType = keyof typeof SUBJECTS;

/**
 * Puts a notification in the app for each user and emails a copy when email is set up.
 * It never throws, so a problem here cannot undo the action that caused it.
 */
export async function notify(to: string | string[], type: NotificationType, about: string, link: string) {
  const ids = [...new Set([to].flat())];
  if (!ids.length) return;
  try {
    await prisma.notification.createMany({ data: ids.map((userId) => ({ userId, type, about: about.slice(0, 200), link })) });
  } catch (err) {
    console.error('Could not save notification', type, err);
  }
  await Promise.all(ids.map((id) => emailUser(id, `Dalali Rentals: ${SUBJECTS[type]}${about ? ` (${about})` : ''}`, link)));
}

export async function notifyAdmins(type: NotificationType, about: string, link: string) {
  try {
    const admins = await prisma.user.findMany({ where: { role: 'ADMIN' }, select: { id: true } });
    await notify(admins.map((a) => a.id), type, about, link);
  } catch (err) {
    console.error('Could not notify admins', type, err);
  }
}
