'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { tsh } from '@/lib/format';
import { useLang } from '@/lib/i18n';
import { amountOwed, unpaidMonths } from '@/lib/rent';
import { LeaseItem } from '@/lib/types';

/** Shows a tenant which house they owe rent for, or for which next month's rent is nearly due. */
export default function RentReminder() {
  const { user } = useAuth();
  const { t } = useLang();
  const [leases, setLeases] = useState<LeaseItem[]>([]);

  useEffect(() => {
    if (!user) return setLeases([]);
    api<{ items: LeaseItem[] }>('/leases/mine').then((r) => setLeases(r.items)).catch(() => {});
  }, [user]);

  const now = new Date();
  const nextFirst = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const nearMonthEnd = (nextFirst.getTime() - now.getTime()) / 86_400_000 <= 5;

  const alerts = leases
    .map((lease) => ({
      lease,
      owed: amountOwed(lease),
      soon: nearMonthEnd && lease.status === 'ACTIVE' && new Date(lease.endDate) > nextFirst,
    }))
    .filter((a) => a.owed > 0 || a.soon);
  const toReview = leases.filter((l) => l.status === 'PENDING');
  if (alerts.length === 0 && toReview.length === 0) return null;

  return (
    <div className="mt-4 space-y-2">
      {toReview.map((lease) => (
        <Link key={lease.id} href="/leases" className="drop block rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-semibold">{t('leaseToReview')}</p>
          <p className="mt-0.5">{lease.property.title} · {lease.property.area}, {lease.property.city}</p>
        </Link>
      ))}
      {alerts.map(({ lease, owed }) => (
        <Link key={lease.id} href="/leases" className={`drop block rounded-2xl p-4 text-sm ${owed > 0 ? 'bg-red-50 text-red-800' : 'bg-amber-50 text-amber-900'}`}>
          <p className="font-semibold">{owed > 0 ? `${t('rentDue')}: ${tsh(owed)}` : t('rentSoon')}</p>
          <p className="mt-0.5">{lease.property.title} · {lease.property.area}, {lease.property.city}</p>
          {owed > 0 && <p className="text-xs opacity-75">{t('unpaidMonths')}: {unpaidMonths(lease).join(', ')}</p>}
        </Link>
      ))}
    </div>
  );
}
