'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import RentReminder from '@/components/RentReminder';
import AppHeader from '@/components/AppHeader';
import PropertyCard from '@/components/PropertyCard';
import PropertyMap from '@/components/PropertyMap';
import { api, errorMessage } from '@/lib/api';
import { REGIONS } from '@/lib/areas';
import { useLang } from '@/lib/i18n';
import { PropertySummary, PropertyType, RentPeriod } from '@/lib/types';
import { inputCls } from '@/lib/ui';

const TYPES: PropertyType[] = ['ROOM', 'APARTMENT', 'HOUSE', 'HOSTEL', 'HOTEL'];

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
  const [period, setPeriod] = useState<RentPeriod>('MONTHLY');
  const [showFilters, setShowFilters] = useState(false);
  const [me, setMe] = useState<{ lat: number; lng: number } | null>(null);
  const [locationError, setLocationError] = useState(false);
  const [view, setView] = useState<'list' | 'map'>('list');
  const [items, setItems] = useState<PropertySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ limit: '50', rentPeriod: period });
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
  }, [q, type, region, area, minPrice, maxPrice, rooms, period]);

  const chip = (active: boolean) =>
    `shrink-0 rounded-full px-4 py-1.5 text-sm font-medium ${active ? 'bg-[#1d1d1f] text-white' : 'bg-white text-neutral-600'}`;

  const chooseRegion = (name: string) => { setRegion(name); setArea(''); };

  const nearMe = () => {
    if (me) return setMe(null);
    setLocationError(false);
    if (!navigator.geolocation) return setLocationError(true);
    navigator.geolocation.getCurrentPosition(
      (p) => setMe({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => setLocationError(true),
      { timeout: 10000 },
    );
  };
  // Good enough for ordering nearby houses; the location stays on this device.
  const distance = (p: PropertySummary) =>
    me ? Math.hypot(Number(p.lat) - me.lat, (Number(p.lng) - me.lng) * Math.cos((me.lat * Math.PI) / 180)) : 0;
  const shown = me ? [...items].sort((a, b) => distance(a) - distance(b)) : items;

  const areas = REGIONS.find((x) => x.name === region)?.areas ?? [];

  return (
    <main className="mx-auto max-w-6xl px-4 pt-4 sm:px-6">
      <AppHeader />
      <RentReminder />

      <section className="py-8 text-center sm:py-14">
        <h1 className="text-4xl font-semibold leading-tight sm:text-6xl">{t('heroTitle')}</h1>
        <p className="mx-auto mt-3 max-w-md text-base text-neutral-500 sm:text-xl">{t('heroSub')}</p>
        <div className="mx-auto mt-6 flex max-w-xs rounded-full bg-neutral-200/60 p-1">
          {(['MONTHLY', 'NIGHTLY'] as const).map((p) => (
            <button key={p} onClick={() => { setPeriod(p); setMinPrice(''); setMaxPrice(''); }} aria-pressed={period === p}
              className={`flex-1 rounded-full py-2 text-sm font-medium transition ${period === p ? 'bg-white shadow-sm' : 'text-neutral-500'}`}>
              {t(p === 'MONTHLY' ? 'monthlyRental' : 'shortStay')}
            </button>
          ))}
        </div>
      </section>

      <div className="mx-auto max-w-2xl">

      <div className="relative">
        <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
        </svg>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search')} className={inputCls + ' pl-10'} />
      </div>

      {/* Phones: two dropdowns side by side. Larger screens: every region as a button. */}
      <div className="mt-3 hidden flex-wrap justify-center gap-2 sm:flex">
        <button className={chip(region === '')} onClick={() => chooseRegion('')}>{t('allRegions')}</button>
        {REGIONS.map((x) => (
          <button key={x.name} className={chip(region === x.name)} onClick={() => chooseRegion(x.name)}>{x.name}</button>
        ))}
      </div>

      <div className={`mt-3 grid gap-2 sm:mt-2 ${region ? 'grid-cols-2 sm:grid-cols-1' : 'grid-cols-1 sm:hidden'}`}>
        <select value={region} onChange={(e) => chooseRegion(e.target.value)} aria-label={t('region')} className={inputCls + ' sm:hidden'}>
          <option value="">{t('allRegions')}</option>
          {REGIONS.map((x) => <option key={x.name} value={x.name}>{x.name}</option>)}
        </select>
        {region && (
          <select value={area} onChange={(e) => setArea(e.target.value)} aria-label={t('area')} className={inputCls}>
            <option value="">{t('allAreas')}</option>
            {areas.map((a) => <option key={a.name} value={a.name}>{a.name}</option>)}
          </select>
        )}
      </div>

      <div className="mt-2 flex flex-wrap justify-center gap-2 sm:justify-start">
        <button className={chip(type === '')} onClick={() => setType('')}>{t('all')}</button>
        {TYPES.map((x) => (
          <button key={x} className={chip(type === x)} onClick={() => {
            setType(x);
            // Hotels are priced per night, so show the short-stay list.
            if (x === 'HOTEL' && period !== 'NIGHTLY') { setPeriod('NIGHTLY'); setMinPrice(''); setMaxPrice(''); }
          }}>{t(x)}</button>
        ))}
      </div>

      <button onClick={() => setShowFilters(!showFilters)} aria-expanded={showFilters}
        className="mt-2 text-sm font-medium text-neutral-600 underline underline-offset-4 sm:hidden">{t('filters')}</button>
      <div className={`mt-2 gap-2 sm:grid sm:grid-cols-3 ${showFilters ? 'grid grid-cols-1' : 'hidden'}`}>
        <input value={minPrice} onChange={(e) => setMinPrice(e.target.value.replace(/\D/g, ''))} inputMode="numeric"
          placeholder={t('minPrice')} aria-label={t('minPrice')} className={inputCls} />
        <input value={maxPrice} onChange={(e) => setMaxPrice(e.target.value.replace(/\D/g, ''))} inputMode="numeric"
          placeholder={t('maxPrice')} aria-label={t('maxPrice')} className={inputCls} />
        <select value={rooms} onChange={(e) => setRooms(e.target.value)} aria-label={t('rooms')} className={inputCls}>
          <option value="">{t('rooms')}</option>
          {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{t('rooms')}: {n}</option>)}
        </select>
      </div>

      </div>

      <div className="mt-4 text-center">
        <button onClick={nearMe} aria-pressed={!!me} className={chip(!!me)}>{t('nearMe')}</button>
        {locationError && <p className="mt-2 text-sm text-red-600">{t('noLocation')}</p>}
      </div>

      <div className="mt-8 flex items-center justify-between">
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
          <PropertyMap items={shown} height={440} onMarkerClick={(id) => router.push('/properties/' + id)} />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((p) => <PropertyCard key={p.id} p={p} />)}
          </div>
        )}
      </div>

      <footer className="mt-16 text-center text-sm text-neutral-400">
        <Link href="/privacy" className="underline underline-offset-4">{t('privacy')}</Link>
      </footer>
    </main>
  );
}
