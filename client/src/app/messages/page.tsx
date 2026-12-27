'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useLang } from '@/lib/i18n';

interface Thread { user: { id: string; name: string; role: string }; last: string; at: string; unread: number }

export default function MessagesPage() {
  const { t, lang } = useLang();
  const { user, loading } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState<Thread[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading && !user) router.replace('/login?next=/messages');
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    const load = () => api<{ items: Thread[] }>('/messages')
      .then((r) => { setItems(r.items); setError(''); })
      .catch((e) => setError(errorMessage(e)));
    load();
    const timer = setInterval(() => { if (!document.hidden) load(); }, 10000);
    return () => clearInterval(timer);
  }, [user]);

  if (loading || !user) return <main className="p-6 text-center text-neutral-400">{t('loading')}</main>;

  return (
    <main className="mx-auto max-w-xl px-5 pt-6">
      <h1 className="text-2xl font-bold">{t('inbox')}</h1>
      {user.role !== 'CLIENT' && <Link href="/owner/inquiries" className="mt-2 inline-block text-sm underline">{t('contactRequests')}</Link>}
      {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {items === null && !error && <p className="py-10 text-center text-neutral-400">{t('loading')}</p>}
      {items?.length === 0 && <p className="py-10 text-center text-neutral-400">{t('noMessages')}</p>}
      <div className="mt-4 space-y-2">
        {items?.map((th) => (
          <Link key={th.user.id} href={`/messages/${th.user.id}`} className="flex items-center gap-3 rounded-2xl bg-white p-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-taggi font-semibold">{th.user.name.charAt(0).toUpperCase()}</div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{th.user.name}{th.user.role === 'ADMIN' ? ` · ${t('admin')}` : ''}</p>
              <p className={`truncate text-sm ${th.unread ? 'font-medium text-black' : 'text-neutral-500'}`}>{th.last}</p>
            </div>
            <div className="shrink-0 text-right text-xs text-neutral-400">
              <p>{new Date(th.at).toLocaleDateString(lang === 'sw' ? 'sw-TZ' : 'en-GB', { day: 'numeric', month: 'short' })}</p>
              {th.unread > 0 && <span className="mt-1 inline-block rounded-full bg-red-600 px-2 text-white">{th.unread}</span>}
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}
