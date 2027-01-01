'use client';
import Loader from '@/components/Loader';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, errorMessage } from '@/lib/api';
import { bookingsChanged } from '@/lib/requests';
import { useAuth } from '@/lib/auth';
import { Key, useLang } from '@/lib/i18n';
import { BookingItem, BookingStatus } from '@/lib/types';

const color: Record<BookingStatus, string> = {
  PENDING: 'bg-amber-100 text-amber-800',
  APPROVED: 'bg-green-100 text-green-800',
  REJECTED: 'bg-red-100 text-red-700',
  CANCELLED: 'bg-neutral-200 text-neutral-700',
};

export default function BookingsPage() {
  const { t } = useLang();
  const { user, loading } = useAuth();
  const router = useRouter();
  const [received, setReceived] = useState<BookingItem[]>([]);
  const [mine, setMine] = useState<BookingItem[]>([]);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const isOwner = user?.role === 'OWNER' || user?.role === 'ADMIN';

  useEffect(() => {
    if (!loading && !user) router.replace('/login?next=/bookings');
  }, [loading, user, router]);

  const load = useCallback(async () => {
    try {
      const [m, r] = await Promise.all([
        api<{ items: BookingItem[] }>('/bookings/mine'),
        isOwner ? api<{ items: BookingItem[] }>('/bookings/received') : Promise.resolve({ items: [] }),
      ]);
      setMine(m.items); setReceived(r.items);
    } catch (e) { setError(errorMessage(e)); }
    finally { setReady(true); }
  }, [isOwner]);

  useEffect(() => { if (user) load(); }, [user, load]);

  const answer = async (id: string, status: BookingStatus) => {
    if (!window.confirm(t('confirmAction'))) return;
    setBusy(true); setError('');
    try { await api('/bookings/' + id, { method: 'PATCH', body: { status } }); bookingsChanged(); }
    catch (e) { setError(errorMessage(e)); }
    await load();
    setBusy(false);
  };

  if (loading || !user || !ready) return <main className="p-6 text-center text-neutral-400"><Loader /></main>;

  const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { timeZone: 'UTC' });
  const btn = 'rounded-lg px-3 py-1.5 text-sm font-medium disabled:opacity-60';
  const card = (b: BookingItem, incoming: boolean) => (
    <div key={b.id} className="rounded-2xl border border-neutral-100 bg-white p-3 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <Link href={`/properties/${b.property.id}`} className="truncate font-semibold underline">{b.property.title}</Link>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${color[b.status]}`}>{t(('bk_' + b.status) as Key)}</span>
      </div>
      <p className="mt-1 text-sm text-neutral-500">{b.checkOutDate
        ? `${t('checkIn')}: ${day(b.moveInDate)} · ${t('checkOut')}: ${day(b.checkOutDate)}`
        : `${t('moveInDate')}: ${day(b.moveInDate)}`}</p>
      {incoming && <p className="text-sm text-neutral-500">{b.user.name} · {b.user.phone ? <a className="underline" href={`tel:+${b.user.phone}`}>+{b.user.phone}</a> : b.user.email}</p>}
      {b.message && <p className="mt-1 whitespace-pre-line text-sm text-neutral-700">{b.message}</p>}
      <Link href={`/messages/${incoming ? b.user.id : b.property.ownerId}?house=${b.property.id}`} className="mt-2 inline-block text-sm underline">{t('chatSend')}</Link>
      {b.status === 'PENDING' && (
        <div className="mt-2 flex gap-2">
          {incoming ? (
            <>
              <button disabled={busy} onClick={() => answer(b.id, 'APPROVED')} className={btn + ' bg-taggi text-black'}>{t('approve')}</button>
              <button disabled={busy} onClick={() => answer(b.id, 'REJECTED')} className={btn + ' border border-neutral-200'}>{t('reject')}</button>
            </>
          ) : (
            <button disabled={busy} onClick={() => answer(b.id, 'CANCELLED')} className={btn + ' border border-neutral-200'}>{t('cancelRequest')}</button>
          )}
        </div>
      )}
    </div>
  );

  const section = (title: string, items: BookingItem[], incoming: boolean) => (
    <section className="mt-6">
      <h2 className="mb-3 text-lg font-bold">{title}</h2>
      {items.length === 0 ? <p className="text-sm text-neutral-400">{t('noBookings')}</p>
        : <div className="space-y-3">{items.map((b) => card(b, incoming))}</div>}
    </section>
  );

  return (
    <main className="mx-auto max-w-xl px-5 pt-6">
      <h1 className="text-2xl font-bold">{t('bookings')}</h1>
      {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {isOwner && section(t('receivedRequests'), received, true)}
      {(!isOwner || mine.length > 0) && section(t('myRequests'), mine, false)}
    </main>
  );
}
