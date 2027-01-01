interface LeaseRecord {
  status?: string;
  startDate: Date;
  endDate: Date;
  monthlyRent: unknown;
  payments: { month: string; amount: unknown }[];
}

/** What is still unpaid, counted the same way as on the website, using Tanzanian dates. */
export function unpaidRent(lease: LeaseRecord) {
  // Nothing is owed on a lease the tenant has not accepted.
  if (lease.status === 'PENDING' || lease.status === 'DECLINED') return { owed: 0, months: [] as string[] };
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Dar_es_Salaam' });
  const end = lease.endDate.toISOString().slice(0, 10);
  const last = (end < today ? end : today).slice(0, 7);
  const rent = Number(lease.monthlyRent);
  const months: string[] = [];
  let owed = 0;
  let [y, m] = lease.startDate.toISOString().slice(0, 7).split('-').map(Number);
  for (;;) {
    const key = `${y}-${String(m).padStart(2, '0')}`;
    if (key > last) break;
    const paid = lease.payments.filter((p) => p.month === key).reduce((sum, p) => sum + Number(p.amount), 0);
    if (paid < rent) { months.push(key); owed += rent - paid; }
    if (++m > 12) { m = 1; y++; }
  }
  // A lease that has not started yet owes nothing.
  if (lease.startDate.toISOString().slice(0, 10) > today) return { owed: 0, months: [] };
  return { owed, months };
}
