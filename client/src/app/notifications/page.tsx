'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Loader from '@/components/Loader';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Key, useLang } from '@/lib/i18n';
import { notificationsSeen } from '@/lib/requests';

interface Item { id: string; type: string; about: string; link: string; readAt: string | null; createdAt: string }

export default function NotificationsPage() {
  const { t, lang } = useLang();
  const { user, loading } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading && !user) router.replace('/login?next=/notifications');
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    api<{ items: Item[] }>('/notifications').then(async (r) => {
      setItems(r.items); // unread ones stay highlighted during this visit
      if (r.items.some((i) => !i.readAt)) {
        await api('/notifications/read', { body: { upTo: r.items[0].createdAt } });
        notificationsSeen();
      }
    }).catch((e) => setError(errorMessage(e)));
  }, [user]);

  return (
    <main className="mx-auto max-w-xl px-5 pt-6">
      <h1 className="text-2xl font-bold">{t('notifications')}</h1>
      {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {!items && !error ? <Loader /> : items?.length === 0 ? <p className="mt-4 text-sm text-neutral-400">{t('noNotifications')}</p> : (
        <ul className="mt-4 space-y-2">
          {items?.map((n) => (
            <li key={n.id}>
              <Link href={n.link.startsWith('/') ? n.link : '/'} className={`block rounded-2xl p-4 text-sm ${n.readAt ? 'bg-white' : 'bg-amber-50 ring-1 ring-taggi'}`}>
                <p className="font-semibold">{t(('n_' + n.type) as Key)}</p>
                {n.about && <p className="break-words text-neutral-600">{n.about}</p>}
                <p className="mt-1 text-xs text-neutral-500">{new Date(n.createdAt).toLocaleString(lang === 'sw' ? 'sw-TZ' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
