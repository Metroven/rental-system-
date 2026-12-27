'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { tsh } from '@/lib/format';
import { useLang } from '@/lib/i18n';
import { amountOwed } from '@/lib/rent';
import { LeaseItem } from '@/lib/types';

/** Shows a tenant what they owe, or that next month's rent is nearly due. */
export default function RentReminder() {
  const { user } = useAuth();
  const { t } = useLang();
  const [leases, setLeases] = useState<LeaseItem[]>([]);

  useEffect(() => {
    if (!user) return setLeases([]);
    api<{ items: LeaseItem[] }>('/leases/mine').then((r) => setLeases(r.items)).catch(() => {});
  }, [user]);

  const owed = leases.reduce((sum, l) => sum + amountOwed(l), 0);
  const now = new Date();
  const nextFirst = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const soon = (nextFirst.getTime() - now.getTime()) / 86_400_000 <= 5
    && leases.some((l) => l.status === 'ACTIVE' && new Date(l.endDate) > nextFirst);
  if (owed <= 0 && !soon) return null;

  return (
    <Link href="/leases" className={`mt-4 block rounded-2xl p-4 text-sm font-medium ${owed > 0 ? 'bg-red-50 text-red-800' : 'bg-amber-50 text-amber-900'}`}>
      {owed > 0 ? `${t('rentDue')}: ${tsh(owed)}` : t('rentSoon')}
    </Link>
  );
}
