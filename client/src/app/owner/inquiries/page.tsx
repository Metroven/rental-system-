'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Key, useLang } from '@/lib/i18n';
import { InquiryItem } from '@/lib/types';

export default function InboxPage() {
  const { t, lang } = useLang();
  const { user, loading } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState<InquiryItem[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading && !user) router.replace('/login?next=/owner/inquiries');
  }, [loading, user, router]);

  const allowed = user && (user.role === 'OWNER' || user.role === 'ADMIN');
  useEffect(() => {
    if (!allowed) return;
    api<{ items: InquiryItem[] }>('/inquiries/received')
      .then((r) => setItems(r.items))
      .catch((e) => setError(errorMessage(e)));
  }, [allowed]);

  if (loading || !user) return <main className="p-6 text-center text-neutral-400">{t('loading')}</main>;
  if (!allowed) return <main className="mx-auto max-w-sm px-6 pt-16 text-center text-neutral-600">{t('ownersOnly')}</main>;

  const when = (iso: string) =>
    new Date(iso).toLocaleString(lang === 'sw' ? 'sw-TZ' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <main className="mx-auto max-w-2xl px-5 pt-6">
      <h1 className="text-2xl font-bold">{t('contactRequests')}</h1>
      {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {items === null && !error && <p className="py-10 text-center text-neutral-400">{t('loading')}</p>}
      {items?.length === 0 && <p className="py-10 text-center text-neutral-400">{t('noInquiries')}</p>}

      <div className="mt-4 space-y-3">
        {items?.map((q) => (
          <article key={q.id} className="rounded-2xl border border-neutral-100 bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-semibold">{q.user.name}</p>
                <Link href={`/properties/${q.property.id}`} className="block truncate text-sm text-neutral-500 underline">
                  {q.property.title}
                </Link>
              </div>
              <span className="shrink-0 rounded-full bg-taggi/30 px-2.5 py-1 text-xs font-medium">{t(('ch' + q.channel) as Key)}</span>
            </div>
            {q.message && <p className="mt-3 whitespace-pre-line rounded-xl bg-neutral-50 p-3 text-sm">{q.message}</p>}
            <p className="mt-2 text-xs text-neutral-400">{when(q.createdAt)}</p>
            <div className="mt-3 flex flex-wrap gap-2 text-sm">
              <Link href={`/messages/${q.user.id}?house=${q.property.id}`} className="rounded-lg border border-neutral-200 px-3.5 py-2">{t('chatSend')}</Link>
              {q.user.phone && <a href={`tel:+${q.user.phone}`} className="rounded-lg bg-taggi px-3.5 py-2 font-medium text-black">{t('callOwner')}</a>}
              {q.user.phone && <a href={`https://wa.me/${q.user.phone}`} target="_blank" rel="noreferrer" className="rounded-lg border border-neutral-200 px-3.5 py-2">{t('whatsapp')}</a>}
              <a href={`mailto:${q.user.email}`} className="rounded-lg border border-neutral-200 px-3.5 py-2">{t('emailAction')}</a>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
