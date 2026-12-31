'use client';
import Loader from '@/components/Loader';
import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useLang } from '@/lib/i18n';

interface Msg { id: string; senderId: string; body: string; propertyId: string | null; createdAt: string }

export default function ChatPage() {
  const { userId } = useParams<{ userId: string }>();
  const { t, lang } = useLang();
  const { user, loading } = useAuth();
  const router = useRouter();
  const [name, setName] = useState('');
  const [items, setItems] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [house, setHouse] = useState<string | null>(null);
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => { setHouse(new URLSearchParams(window.location.search).get('house')); }, []);
  useEffect(() => {
    if (!loading && !user) router.replace('/login?next=' + encodeURIComponent(`/messages/${userId}`));
  }, [loading, user, router, userId]);

  const load = useCallback(async () => {
    try {
      const r = await api<{ user: { name: string }; items: Msg[] }>('/messages/with/' + userId);
      setName(r.user.name); setItems(r.items); setError('');
    } catch (e) { setError(errorMessage(e)); }
  }, [userId]);

  // Check for new messages every 5 seconds while the chat is on screen.
  useEffect(() => {
    if (!user) return;
    load();
    const timer = setInterval(() => { if (!document.hidden) load(); }, 5000);
    return () => clearInterval(timer);
  }, [user, load]);

  const lastId = items[items.length - 1]?.id;
  useEffect(() => { bottom.current?.scrollIntoView(); }, [lastId]);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setBusy(true);
    try {
      await api('/messages/with/' + userId, { body: { body, propertyId: house ?? undefined } });
      setText('');
      await load();
    } catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  };

  if (loading || !user) return <main className="p-6 text-center text-neutral-400"><Loader /></main>;

  return (
    <main className="mx-auto max-w-xl px-4">
      <header className="sticky top-0 z-10 -mx-4 flex items-center gap-3 border-b border-black/5 bg-white/80 px-4 py-3 backdrop-blur-xl">
        <Link href="/messages" aria-label={t('previous')} className="text-2xl leading-none">‹</Link>
        <h1 className="truncate font-semibold">{name}</h1>
      </header>

      <div className="space-y-2 py-4">
        {items.map((m, i) => {
          const own = m.senderId === user.id;
          return (
            <div key={m.id} className={`flex flex-col ${own ? 'items-end' : 'items-start'}`}>
              {m.propertyId && m.propertyId !== items[i - 1]?.propertyId && (
                <Link href={`/properties/${m.propertyId}`} className="mx-auto my-1 text-xs underline">{t('aboutHouse')}</Link>
              )}
              <p className={`max-w-[80%] whitespace-pre-line break-words rounded-3xl px-4 py-2 text-sm ${own ? 'bg-taggi' : 'bg-white'}`}>{m.body}</p>
              <span className="px-2 text-[10px] text-neutral-400">
                {new Date(m.createdAt).toLocaleString(lang === 'sw' ? 'sw-TZ' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
              </span>
            </div>
          );
        })}
        {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <div ref={bottom} className="scroll-mb-24" />
      </div>

      <form onSubmit={send} className="fixed inset-x-0 bottom-0 border-t border-black/5 bg-white/90 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-xl">
        <div className="mx-auto flex max-w-xl gap-2">
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder={t('typeMessage')} aria-label={t('typeMessage')}
            className="min-w-0 flex-1 rounded-full border border-black/10 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-taggi" />
          <button disabled={busy || !text.trim()} className="rounded-full bg-taggi px-5 font-semibold disabled:opacity-50">{t('send')}</button>
        </div>
      </form>
    </main>
  );
}
