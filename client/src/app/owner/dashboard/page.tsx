'use client';
import Loader from '@/components/Loader';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { tsh } from '@/lib/format';
import { useLang } from '@/lib/i18n';
import { amountOwed, today, unpaidMonths } from '@/lib/rent';
import RemindButton from '@/components/RemindButton';
import { BookingItem, CardProperty, LeaseItem } from '@/lib/types';

interface Repair { id: string; status: string; property: { ownerId: string } }
interface Data { houses: CardProperty[]; leases: LeaseItem[]; bookings: BookingItem[]; repairs: Repair[] }

export default function OwnerDashboard() {
  const { t } = useLang();
  const { user, loading } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const isOwner = user?.role === 'OWNER' || user?.role === 'ADMIN';

  useEffect(() => {
    if (!loading && !user) router.replace('/login?next=/owner/dashboard');
    else if (user && !isOwner) router.replace('/profile');
  }, [loading, user, isOwner, router]);

  useEffect(() => {
    if (!user || !isOwner) return;
    Promise.all([
      api<{ items: CardProperty[] }>('/properties/mine'),
      api<{ items: LeaseItem[] }>('/leases/managed'),
      api<{ items: BookingItem[] }>('/bookings/received'),
      api<{ items: Repair[] }>('/maintenance'),
    ]).then(([h, l, b, m]) => setData({
      houses: h.items,
      // An admin receives everyone's records; this page is only about your own houses.
      leases: l.items.filter((x) => x.property.ownerId === user.id),
      bookings: b.items.filter((x) => x.property.ownerId === user.id),
      repairs: m.items.filter((x) => x.property.ownerId === user.id),
    })).catch((e) => setError(errorMessage(e)));
  }, [user, isOwner]);

  if (error) return <main className="p-6 text-center text-red-600">{error}</main>;
  if (!data) return <main className="p-6 text-center text-neutral-400"><Loader /></main>;

  const month = today().slice(0, 7);
  const active = data.leases.filter((l) => l.status === 'ACTIVE' && l.endDate.slice(0, 10) >= today());
  const occupied = new Set(active.map((l) => l.property.id));
  const vacant = data.houses.filter((h) => h.status === 'AVAILABLE' && !occupied.has(h.id));
  const collected = data.leases.flatMap((l) => l.payments)
    .filter((p) => p.paidOn.slice(0, 7) === month)
    .reduce((sum, p) => sum + Number(p.amount), 0);
  const expected = active.reduce((sum, l) => sum + Number(l.monthlyRent), 0);
  const debts = data.leases.map((l) => ({ lease: l, owed: amountOwed(l) }))
    .filter((d) => d.owed > 0).sort((a, b) => b.owed - a.owed);
  const totalOwed = debts.reduce((sum, d) => sum + d.owed, 0);
  const pending = data.bookings.filter((b) => b.status === 'PENDING').length;
  const openRepairs = data.repairs.filter((r) => r.status !== 'DONE').length;

  const stat = (label: string, value: string, hint?: string, href?: string, warn?: boolean) => {
    const body = (
      <>
        <p className="text-xs text-neutral-500">{label}</p>
        <p className={`mt-1 break-words text-xl font-bold ${warn ? 'text-red-600' : ''}`}>{value}</p>
        {hint && <p className="mt-0.5 text-xs text-neutral-400">{hint}</p>}
      </>
    );
    const cls = 'block rounded-2xl bg-white p-4';
    return href ? <Link href={href} className={cls}>{body}</Link> : <div className={cls}>{body}</div>;
  };

  return (
    <main className="mx-auto max-w-xl px-5 pt-6">
      <h1 className="text-2xl font-bold">{t('dashboard')}</h1>

      <div className="mt-4 grid grid-cols-2 gap-3">
        {stat(t('collectedThisMonth'), tsh(collected), `${t('expectedMonthly')}: ${tsh(expected)}`, '/leases')}
        {stat(t('totalOwed'), tsh(totalOwed), undefined, '/leases', totalOwed > 0)}
        {stat(t('vacantHouses'), `${vacant.length} / ${data.houses.length}`)}
        {stat(t('rented'), String(data.houses.filter((h) => h.status === 'RENTED').length))}
        {stat(t('pendingRequests'), String(pending), undefined, '/bookings')}
        {stat(t('openRepairs'), String(openRepairs), undefined, '/maintenance')}
      </div>

      <h2 className="mb-2 mt-6 font-semibold">{t('whoOwes')}</h2>
      {debts.length === 0 ? <p className="text-sm text-neutral-400">{t('allPaid')}</p> : (
        <ul className="divide-y divide-neutral-100 rounded-2xl bg-white px-4">
          {debts.map(({ lease, owed }) => (
            <li key={lease.id} className="flex items-start justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate font-semibold">{lease.property.title}</p>
                <p className="truncate text-sm text-neutral-500">{lease.property.area}, {lease.property.city}{lease.status === 'ENDED' ? ` · ${t('ended')}` : ''}</p>
                <p className="truncate text-sm">{lease.tenant.name}</p>
                <p className="text-xs text-red-600">{t('unpaidMonths')}: {unpaidMonths(lease).join(', ')}</p>
                <div className="my-2"><RemindButton lease={lease} /></div>
                <Link href={`/messages/${lease.tenant.id}?house=${lease.property.id}`} className="text-sm underline">{t('chatSend')}</Link>
              </div>
              <p className="shrink-0 font-semibold text-red-600">{tsh(owed)}</p>
            </li>
          ))}
        </ul>
      )}

      <h2 className="mb-2 mt-6 font-semibold">{t('vacantHouses')}</h2>
      {vacant.length === 0 ? <p className="text-sm text-neutral-400">{t('noVacant')}</p> : (
        <ul className="divide-y divide-neutral-100 rounded-2xl bg-white px-4">
          {vacant.map((h) => (
            <li key={h.id}>
              <Link href={`/properties/${h.id}`} className="flex items-center justify-between gap-3 py-3">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{h.title}</span>
                  <span className="block truncate text-sm text-neutral-500">{h.area}, {h.city}</span>
                </span>
                <span className="shrink-0 text-sm font-semibold">{tsh(h.rent)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
