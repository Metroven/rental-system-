'use client';
import Loader from '@/components/Loader';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Key, useLang } from '@/lib/i18n';

interface Report {
  id: string; reason: string; details: string | null; createdAt: string;
  property: { id: string; title: string; area: string; city: string };
  user: { id: string; name: string };
}

export default function ReportsPage() {
  const { t } = useLang();
  const { user, loading } = useAuth();
  const [items, setItems] = useState<Report[] | null>(null);
  const [error, setError] = useState('');
  const isAdmin = user?.role === 'ADMIN';

  const load = useCallback(() => api<{ items: Report[] }>('/reports')
    .then((r) => setItems(r.items)).catch((e) => setError(errorMessage(e))), []);
  useEffect(() => { if (isAdmin) load(); }, [isAdmin, load]);

  const run = async (action: () => Promise<unknown>) => {
    try { await action(); setError(''); await load(); }
    catch (e) { setError(errorMessage(e)); }
  };
  const ban = (r: Report) => {
    const reason = window.prompt(t('banReason'))?.trim();
    if (reason) run(() => api(`/properties/${r.property.id}/status`, { method: 'PATCH', body: { status: 'BANNED', reason } }));
  };

  if (loading) return <main className="p-6 text-center text-neutral-400"><Loader /></main>;
  if (!isAdmin) return <main className="p-6 text-center text-neutral-600">{t('ownersOnly')}</main>;

  return (
    <main className="mx-auto max-w-2xl px-5 pt-6">
      <Link href="/admin" className="text-sm underline">‹ {t('admin')}</Link>
      <h1 className="mt-2 text-2xl font-bold">{t('reports')}</h1>
      {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {items?.length === 0 && <p className="py-10 text-center text-neutral-400">{t('noReports')}</p>}
      <div className="mt-4 space-y-3">
        {items?.map((r) => (
          <article key={r.id} className="rounded-2xl bg-white p-4">
            <Link href={`/properties/${r.property.id}`} className="block font-semibold underline">{r.property.title}</Link>
            <p className="text-sm text-neutral-500">{r.property.area}, {r.property.city} · {r.user.name}</p>
            <p className="mt-2 text-sm font-medium text-red-700">{t(('rp_' + r.reason) as Key)}</p>
            {r.details && <p className="mt-1 whitespace-pre-line text-sm">{r.details}</p>}
            <div className="mt-3 flex gap-2 text-sm">
              <button onClick={() => ban(r)} className="rounded-full bg-red-600 px-3 py-1.5 font-medium text-white">{t('ban')}</button>
              <button onClick={() => run(() => api('/reports/' + r.id, { method: 'PATCH', body: { status: 'DISMISSED' } }))}
                className="rounded-full border border-neutral-200 px-3 py-1.5">{t('dismiss')}</button>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
