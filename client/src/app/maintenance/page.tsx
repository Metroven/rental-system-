'use client';
import Loader from '@/components/Loader';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Key, useLang } from '@/lib/i18n';
import { LeaseItem } from '@/lib/types';
import { shrink, sized } from '@/lib/image';
import { btnPrimary, inputCls } from '@/lib/ui';

interface Repair {
  id: string; title: string; description: string; imageUrl: string | null; status: 'OPEN' | 'IN_PROGRESS' | 'DONE'; createdAt: string;
  property: { id: string; title: string; ownerId: string };
  user: { id: string; name: string; phone: string | null };
}

export default function MaintenancePage() {
  const { t } = useLang();
  const { user, loading } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState<Repair[] | null>(null);
  const [leases, setLeases] = useState<LeaseItem[]>([]);
  const [propertyId, setPropertyId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading && !user) router.replace('/login?next=/maintenance');
  }, [loading, user, router]);

  const load = useCallback(async () => {
    try {
      const [r, l] = await Promise.all([
        api<{ items: Repair[] }>('/maintenance'),
        api<{ items: LeaseItem[] }>('/leases/mine'),
      ]);
      setItems(r.items);
      setLeases(l.items.filter((x) => x.status === 'ACTIVE'));
    } catch (e) { setError(errorMessage(e)); }
  }, []);
  useEffect(() => { if (user) load(); }, [user, load]);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formEl = e.currentTarget;
    const small = photo && await shrink(photo);
    if (small && small.size > 5 * 1024 * 1024) return setError(t('photoTooBig'));
    const fd = new FormData();
    fd.append('propertyId', propertyId || leases[0].property.id);
    fd.append('title', title);
    fd.append('description', description);
    if (small) fd.append('photo', small);
    setBusy(true); setError('');
    try {
      await api('/maintenance', { form: fd });
      setTitle(''); setDescription(''); setPhoto(null); formEl.reset();
      await load();
    } catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  };

  const setStatus = async (id: string, status: string) => {
    try { await api('/maintenance/' + id, { method: 'PATCH', body: { status } }); await load(); }
    catch (e) { setError(errorMessage(e)); }
  };

  if (loading || !user) return <main className="p-6 text-center text-neutral-400"><Loader /></main>;

  return (
    <main className="mx-auto max-w-xl px-5 pt-6">
      <h1 className="text-2xl font-bold">{t('repairs')}</h1>
      {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {leases.length > 0 && (
        <form onSubmit={submit} className="mt-4 space-y-2 rounded-3xl bg-white p-4">
          <h2 className="font-semibold">{t('reportProblem')}</h2>
          {leases.length > 1 && (
            <select value={propertyId} onChange={(e) => setPropertyId(e.target.value)} aria-label={t('chooseHouse')} className={inputCls}>
              {leases.map((l) => <option key={l.id} value={l.property.id}>{l.property.title}</option>)}
            </select>
          )}
          <input required minLength={3} maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('problemTitle')} className={inputCls} />
          <textarea required minLength={5} maxLength={2000} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t('note')} className={inputCls} />
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} className="w-full text-sm" />
          <button className={btnPrimary} disabled={busy}>{t('send')}</button>
        </form>
      )}

      {items?.length === 0 && <p className="py-10 text-center text-neutral-400">{t('noRepairs')}</p>}
      <div className="mt-4 space-y-3">
        {items?.map((r) => {
          const manages = user.role === 'ADMIN' || r.property.ownerId === user.id;
          return (
            <article key={r.id} className="rounded-2xl bg-white p-4">
              <p className="font-semibold">{r.title}</p>
              <Link href={`/properties/${r.property.id}`} className="text-sm text-neutral-500 underline">{r.property.title}</Link>
              <p className="text-sm text-neutral-500">{r.user.name} · {new Date(r.createdAt).toLocaleDateString('en-GB')}</p>
              <p className="mt-2 whitespace-pre-line text-sm">{r.description}</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {r.imageUrl && <a href={r.imageUrl} target="_blank" rel="noreferrer"><img src={sized(r.imageUrl, 400)} loading="lazy" alt="" className="mt-2 h-32 rounded-xl object-cover" /></a>}
              {manages ? (
                <select value={r.status} onChange={(e) => setStatus(r.id, e.target.value)} className="mt-3 rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-sm">
                  {['OPEN', 'IN_PROGRESS', 'DONE'].map((s) => <option key={s} value={s}>{t(('mt_' + s) as Key)}</option>)}
                </select>
              ) : (
                <p className="mt-3 text-sm font-medium">{t(('mt_' + r.status) as Key)}</p>
              )}
            </article>
          );
        })}
      </div>
    </main>
  );
}
