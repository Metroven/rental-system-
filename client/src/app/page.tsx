'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AppHeader from '@/components/AppHeader';
import PropertyCard from '@/components/PropertyCard';
import PropertyMap from '@/components/PropertyMap';
import { api, errorMessage } from '@/lib/api';
import { REGIONS } from '@/lib/areas';
import { useLang } from '@/lib/i18n';
import { PropertySummary, PropertyType } from '@/lib/types';
import { inputCls } from '@/lib/ui';

const TYPES: PropertyType[] = ['ROOM', 'APARTMENT', 'HOUSE'];

export default function HomePage() {
  const { t } = useLang();
  const router = useRouter();
  const [q, setQ] = useState('');
  const [type, setType] = useState<PropertyType | ''>('');
  const [region, setRegion] = useState('');
  const [area, setArea] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [rooms, setRooms] = useState('');
  const [view, setView] = useState<'list' | 'map'>('list');
  const [items, setItems] = useState<PropertySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ limit: '50' });
        if (q.trim()) params.set('q', q.trim());
        if (type) params.set('type', type);
        if (region) params.set('city', region);
        if (area) params.set('area', area);
        if (minPrice) params.set('minPrice', minPrice);
        if (maxPrice) params.set('maxPrice', maxPrice);
        if (rooms) params.set('rooms', rooms);
        const r = await api<{ items: PropertySummary[] }>('/properties?' + params.toString());
        if (!cancelled) { setItems(r.items); setError(''); }
      } catch (e) {
        if (!cancelled) setError(errorMessage(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 300);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [q, type, region, area, minPrice, maxPrice, rooms]);

  const chip = (active: boolean) =>
    `shrink-0 rounded-full px-4 py-1.5 text-sm font-medium ${active ? 'bg-taggi text-black' : 'bg-neutral-100 text-neutral-600'}`;

  const areas = REGIONS.find((x) => x.name === region)?.areas ?? [];

  return (
    <main className="mx-auto max-w-5xl px-4 pt-4">
      <AppHeader />

      <div className="relative mt-4">
        <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
        </svg>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search')} className={inputCls + ' pl-10'} />
      </div>

      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
        <button className={chip(region === '')} onClick={() => { setRegion(''); setArea(''); }}>{t('allRegions')}</button>
        {REGIONS.map((x) => (
          <button key={x.name} className={chip(region === x.name)} onClick={() => { setRegion(x.name); setArea(''); }}>{x.name}</button>
        ))}
      </div>

      {region && (
        <select value={area} onChange={(e) => setArea(e.target.value)} aria-label={t('area')} className={inputCls + ' mt-2'}>
          <option value="">{t('allAreas')}</option>
          {areas.map((a) => <option key={a.name} value={a.name}>{a.name}</option>)}
        </select>
      )}

      <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
        <button className={chip(type === '')} onClick={() => setType('')}>{t('all')}</button>
        {TYPES.map((x) => (
          <button key={x} className={chip(type === x)} onClick={() => setType(x)}>{t(x)}</button>
        ))}
      </div>

      <div className="mt-2 grid grid-cols-3 gap-2">
        <input value={minPrice} onChange={(e) => setMinPrice(e.target.value.replace(/\D/g, ''))} inputMode="numeric"
          placeholder={t('minPrice')} aria-label={t('minPrice')} className={inputCls} />
        <input value={maxPrice} onChange={(e) => setMaxPrice(e.target.value.replace(/\D/g, ''))} inputMode="numeric"
          placeholder={t('maxPrice')} aria-label={t('maxPrice')} className={inputCls} />
        <select value={rooms} onChange={(e) => setRooms(e.target.value)} aria-label={t('rooms')} className={inputCls}>
          <option value="">{t('rooms')}</option>
          {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{t('rooms')}: {n}</option>)}
        </select>
      </div>

      <div className="mt-5 flex items-center justify-between">
        <h2 className="text-xl font-bold">{t('home')}</h2>
        <div className="flex overflow-hidden rounded-full border border-neutral-200 text-sm">
          {(['list', 'map'] as const).map((v) => (
            <button key={v} onClick={() => setView(v)} className={`px-4 py-1.5 ${view === v ? 'bg-black text-white' : 'text-neutral-600'}`}>
              {t(v)}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3">
        {error ? (
          <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>
        ) : loading ? (
          <p className="py-10 text-center text-neutral-400">{t('loading')}</p>
        ) : items.length === 0 ? (
          <p className="py-10 text-center text-neutral-400">{t('noResults')}</p>
        ) : view === 'map' ? (
          <PropertyMap items={items} height={440} onMarkerClick={(id) => router.push('/properties/' + id)} />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((p) => <PropertyCard key={p.id} p={p} />)}
          </div>
        )}
      </div>
    </main>
  );
}
