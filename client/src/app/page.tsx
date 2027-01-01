'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import BookingAlert from '@/components/BookingAlert';
import RentReminder from '@/components/RentReminder';
import AppHeader from '@/components/AppHeader';
import PropertyCard from '@/components/PropertyCard';
import PropertyMap from '@/components/PropertyMap';
import Reveal from '@/components/Reveal';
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
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const search = useRef(''); // the filters behind the houses now on screen

  const load = (filters: string, n: number) =>
    api<{ items: PropertySummary[]; pages?: number }>(`/properties?${filters}&page=${n}`);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ limit: '24', rentPeriod: period });
        if (q.trim()) params.set('q', q.trim());
        if (type) params.set('type', type);
        if (region) params.set('city', region);
        if (area) params.set('area', area);
        if (minPrice) params.set('minPrice', minPrice);
        if (maxPrice) params.set('maxPrice', maxPrice);
        if (rooms) params.set('rooms', rooms);
        const filters = params.toString();
        search.current = filters;
        const r = await load(filters, 1);
        if (!cancelled) { setItems(r.items); setPage(1); setPages(r.pages ?? 1); setError(''); }
      } catch (e) {
        if (!cancelled) setError(errorMessage(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 300);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [q, type, region, area, minPrice, maxPrice, rooms, period]);

  const more = async () => {
    const filters = search.current;
    setLoadingMore(true);
    try {
      const r = await load(filters, page + 1);
      if (search.current !== filters) return; // the search changed while this was loading
      setItems((old) => [...old, ...r.items.filter((x) => !old.some((y) => y.id === x.id))]);
      setPage(page + 1); setPages(r.pages ?? 1); setError('');
    } catch (e) { setError(errorMessage(e)); }
    finally { setLoadingMore(false); }
  };

  const chip = (active: boolean) =>
    `shrink-0 rounded-full px-4 py-1.5 text-sm font-medium ${active ? 'bg-[#1d1d1f] text-white' : 'bg-white text-neutral-600'}`;

  const chooseRegion = (name: string) => { setRegion(name); setArea(''); };

  const digits = (v: string) => v.replace(/\D/g, '');
  const commas = (v: string) => (v ? Number(v).toLocaleString('en-US') : '');
  const filterCount = [minPrice, maxPrice, rooms].filter(Boolean).length;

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
      <BookingAlert />
      <RentReminder />

      <section className="py-8 text-center sm:py-14">
        <h1 className="rise text-4xl font-semibold leading-tight sm:text-6xl">{t('heroTitle')}</h1>
        <p className="rise mx-auto mt-3 max-w-md text-base text-neutral-500 [animation-delay:120ms] sm:text-xl">{t('heroSub')}</p>
        <div className="rise relative mx-auto mt-6 flex max-w-xs rounded-full bg-neutral-200/60 p-1 [animation-delay:240ms]">
          {/* the white pill slides under the chosen option */}
          <span aria-hidden="true" className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-white shadow-sm transition-transform duration-300 ease-out ${period === 'NIGHTLY' ? 'translate-x-full' : ''}`} />
          {(['MONTHLY', 'NIGHTLY'] as const).map((p) => (
            <button key={p} onClick={() => { setPeriod(p); setMinPrice(''); setMaxPrice(''); }} aria-pressed={period === p}
              className={`relative flex-1 rounded-full py-2 text-sm font-medium ${period === p ? '' : 'text-neutral-500'}`}>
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

      {/* Phones: one button that opens a compact panel. */}
      <div className="mt-3 sm:hidden">
        <button type="button" onClick={() => setShowFilters(!showFilters)} aria-expanded={showFilters}
          className="flex w-full items-center justify-between rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm font-medium">
          <span className="flex items-center gap-2">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M7 12h10M10 17h4" /></svg>
            {t('filters')}
            {filterCount > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-taggi px-1 text-xs">{filterCount}</span>}
          </span>
          <span aria-hidden="true" className={`text-neutral-400 transition ${showFilters ? 'rotate-180' : ''}`}>▾</span>
        </button>

        {showFilters && (
          <div className="drop mt-2 rounded-2xl bg-white p-4">
            <p className="text-sm font-semibold">{t('price')} (Tsh)</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <input value={commas(minPrice)} onChange={(e) => setMinPrice(digits(e.target.value))} inputMode="numeric"
                placeholder={t('minPrice')} aria-label={t('minPrice')} className={inputCls} />
              <input value={commas(maxPrice)} onChange={(e) => setMaxPrice(digits(e.target.value))} inputMode="numeric"
                placeholder={t('maxPrice')} aria-label={t('maxPrice')} className={inputCls} />
            </div>

            <p className="mt-4 text-sm font-semibold">{t('rooms')}</p>
            <div className="mt-2 grid grid-cols-7 gap-1.5">
              {['', '1', '2', '3', '4', '5', '6'].map((n) => (
                <button type="button" key={n} onClick={() => setRooms(n)} aria-pressed={rooms === n}
                  className={`h-10 rounded-xl text-sm font-medium ${rooms === n ? 'bg-[#1d1d1f] text-white' : 'bg-neutral-100 text-neutral-700'}`}>
                  {n || t('all')}
                </button>
              ))}
            </div>

            {filterCount > 0 && (
              <button type="button" onClick={() => { setMinPrice(''); setMaxPrice(''); setRooms(''); }}
                className="mt-4 w-full text-center text-sm font-medium text-neutral-500 underline underline-offset-4">{t('clearFilters')}</button>
            )}
          </div>
        )}
      </div>

      <div className="mt-2 hidden grid-cols-3 gap-2 sm:grid">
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
          /* placeholder cards while houses load */
          <div role="status" aria-label={t('loading')} className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="skeleton overflow-hidden rounded-3xl bg-white">
                <div className="aspect-[4/3] bg-neutral-200/70" />
                <div className="space-y-2 p-4">
                  <div className="h-4 w-2/3 rounded-full bg-neutral-200/70" />
                  <div className="h-3 w-1/2 rounded-full bg-neutral-200/70" />
                  <div className="h-5 w-1/3 rounded-full bg-neutral-200/70" />
                </div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className="py-10 text-center text-neutral-400">{t('noResults')}</p>
        ) : view === 'map' ? (
          <PropertyMap items={shown} height={440} onMarkerClick={(id) => router.push('/properties/' + id)} />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((p, i) => <Reveal key={p.id} delay={(i % 3) * 90}><PropertyCard p={p} /></Reveal>)}
          </div>
        )}
        {!error && !loading && page < pages && (
          <button type="button" onClick={more} disabled={loadingMore}
            className="mx-auto mt-6 block rounded-full border border-black/10 bg-white px-6 py-2.5 text-sm font-medium disabled:opacity-60">
            {loadingMore ? t('loading') : t('loadMore')}
          </button>
        )}
      </div>

      <footer className="mt-16 text-center text-sm text-neutral-400">
        <Link href="/privacy" className="underline underline-offset-4">{t('privacy')}</Link>
      </footer>
    </main>
  );
}
