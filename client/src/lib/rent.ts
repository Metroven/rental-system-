import { LeaseItem } from '@/lib/types';

export const today = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD, local time

/** Every month from the start of the lease up to today (or its end), newest first. */
export function dueMonths(lease: LeaseItem) {
  // Nothing is owed on a lease the tenant has not accepted.
  if (lease.status === 'PENDING' || lease.status === 'DECLINED') return [];
  const first = lease.startDate.slice(0, 7);
  const end = lease.endDate.slice(0, 10) < today() ? lease.endDate : today();
  const months: string[] = [];
  let [y, m] = first.split('-').map(Number);
  for (let key = first; key <= end.slice(0, 7); key = `${y}-${String(m).padStart(2, '0')}`) {
    months.unshift(key);
    if (++m > 12) { m = 1; y++; }
  }
  return months;
}

export const paidFor = (lease: LeaseItem, month: string) =>
  lease.payments.filter((p) => p.month === month).reduce((sum, p) => sum + Number(p.amount), 0);

export const amountOwed = (lease: LeaseItem) =>
  dueMonths(lease).reduce((sum, m) => sum + Math.max(Number(lease.monthlyRent) - paidFor(lease, m), 0), 0);

/** Months that are not fully paid, oldest first. */
export const unpaidMonths = (lease: LeaseItem) =>
  dueMonths(lease).filter((m) => paidFor(lease, m) < Number(lease.monthlyRent)).reverse();
