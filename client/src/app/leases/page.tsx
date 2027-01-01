'use client';
import Loader from '@/components/Loader';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import LeaseCard from '@/components/LeaseCard';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useLang } from '@/lib/i18n';
import { CardProperty, LeaseItem } from '@/lib/types';
import { btnPrimary, inputCls } from '@/lib/ui';

type Person = { id: string; name: string; phone: string | null };
const empty = { propertyId: '', tenantId: '', startDate: '', endDate: '', monthlyRent: '' };

export default function LeasesPage() {
  const { t } = useLang();
  const { user, loading } = useAuth();
  const router = useRouter();
  const isOwner = user?.role === 'OWNER' || user?.role === 'ADMIN';
  const [managed, setManaged] = useState<LeaseItem[]>([]);
  const [mine, setMine] = useState<LeaseItem[]>([]);
  const [houses, setHouses] = useState<CardProperty[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading && !user) router.replace('/login?next=/leases');
  }, [loading, user, router]);

  const load = useCallback(async () => {
    try {
      const m = await api<{ items: LeaseItem[] }>('/leases/mine');
      setMine(m.items);
      if (isOwner) {
        const [r, h] = await Promise.all([
          api<{ items: LeaseItem[] }>('/leases/managed'),
          api<{ items: CardProperty[] }>('/properties/mine'),
        ]);
        setManaged(r.items);
        setHouses(h.items.filter((x) => x.rentPeriod !== 'NIGHTLY' && x.status !== 'BANNED'));
      }
    } catch (e) { setError(errorMessage(e)); }
  }, [isOwner]);
  useEffect(() => { if (user) load(); }, [user, load]);

  const chooseHouse = async (propertyId: string) => {
    const house = houses.find((h) => h.id === propertyId);
    setForm({ ...form, propertyId, tenantId: '', monthlyRent: house ? String(Number(house.rent)) : '' });
    setPeople([]);
    try { setPeople((await api<{ items: Person[] }>('/leases/candidates?propertyId=' + propertyId)).items); }
    catch (e) { setError(errorMessage(e)); }
  };

  const create = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError('');
    try { await api('/leases', { body: form }); setForm(empty); await load(); }
    catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  };

  if (loading || !user) return <main className="p-6 text-center text-neutral-400"><Loader /></main>;

  return (
    <main className="mx-auto max-w-xl px-5 pt-6">
      <h1 className="text-2xl font-bold">{t('rentAndLeases')}</h1>
      {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {isOwner && (
        <>
          <form onSubmit={create} className="mt-5 space-y-2 rounded-3xl bg-white p-4">
            <h2 className="font-semibold">{t('newLease')}</h2>
            <select required value={form.propertyId} onChange={(e) => chooseHouse(e.target.value)} className={inputCls}>
              <option value="" disabled>{t('chooseHouse')}</option>
              {houses.map((h) => <option key={h.id} value={h.id}>{h.title}</option>)}
            </select>
            <select required value={form.tenantId} onChange={(e) => setForm({ ...form, tenantId: e.target.value })} className={inputCls}>
              <option value="" disabled>{t('chooseTenant')}</option>
              {people.map((p) => <option key={p.id} value={p.id}>{p.name}{p.phone ? ` (+${p.phone})` : ''}</option>)}
            </select>
            <p className="text-xs text-neutral-500">{t('tenantHelp')}</p>
            <div className="grid grid-cols-2 gap-2">
              {(['startDate', 'endDate'] as const).map((k) => (
                <label key={k} className="text-xs text-neutral-500">{t(k)}
                  <input type="date" required value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} className={inputCls} />
                </label>
              ))}
            </div>
            <input type="number" min={1} required value={form.monthlyRent} onChange={(e) => setForm({ ...form, monthlyRent: e.target.value })} placeholder={t('rentPlaceholder')} className={inputCls} />
            <button className={btnPrimary} disabled={busy}>{t('newLease')}</button>
          </form>
          <div className="mt-5 space-y-3">
            {managed.length === 0 && <p className="text-sm text-neutral-400">{t('noLeases')}</p>}
            {managed.map((l) => <LeaseCard key={l.id} lease={l} canManage onChange={load} />)}
          </div>
        </>
      )}

      {(!isOwner || mine.some((l) => l.status !== 'DECLINED')) && (
        <section className="mt-6 space-y-3">
          <h2 className="text-lg font-bold">{t('myRent')}</h2>
          {mine.length === 0 && <p className="text-sm text-neutral-400">{t('noLeases')}</p>}
          {mine.filter((l) => l.status !== 'DECLINED').map((l) => <LeaseCard key={l.id} lease={l} canManage={false} onChange={load} />)}
        </section>
      )}
    </main>
  );
}
