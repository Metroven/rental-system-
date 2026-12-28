'use client';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import PinPicker, { LatLng } from '@/components/PinPicker';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { DAR_CENTER, REGIONS } from '@/lib/areas';
import { Key, useLang } from '@/lib/i18n';
import { shrink } from '@/lib/image';
import { ELECTRICITY, WATER } from '@/lib/movein';
import { PropertyDetail, PropertyType, RentPeriod } from '@/lib/types';
import { btnPrimary, inputCls } from '@/lib/ui';

const TYPES: PropertyType[] = ['ROOM', 'APARTMENT', 'HOUSE', 'HOSTEL', 'HOTEL'];
const OTHER = '__other';

/** Used both to add a new house and, when `house` is given, to edit one. */
export default function HouseForm({ house }: { house?: PropertyDetail }) {
  const { t, lang } = useLang();
  const { user, loading } = useAuth();
  const router = useRouter();

  const [files, setFiles] = useState<File[]>([]);
  const [type, setType] = useState<PropertyType>(house?.type ?? 'ROOM');
  const [form, setForm] = useState({
    title: house?.title ?? '', rent: house ? String(Number(house.rent)) : '', rooms: String(house?.rooms ?? 1),
    bathrooms: String(house?.bathrooms ?? 1), address: house?.address ?? '', description: house?.description ?? '',
  });
  const initialRegion = REGIONS.find((x) => x.name === house?.city) ?? REGIONS[0];
  const knownArea = initialRegion.areas.some((a) => a.name === house?.area);
  const [regionName, setRegionName] = useState(initialRegion.name);
  const areas = (REGIONS.find((x) => x.name === regionName) ?? REGIONS[0]).areas;
  const [areaChoice, setAreaChoice] = useState(house ? (knownArea ? house.area : OTHER) : '');
  const [otherArea, setOtherArea] = useState(house && !knownArea ? house.area : '');
  const [pin, setPin] = useState<LatLng>(house ? { lat: house.lat, lng: house.lng } : DAR_CENTER);
  const [rentPeriod, setRentPeriod] = useState<RentPeriod>(house?.rentPeriod ?? 'MONTHLY');
  const text = (v: string | number | null | undefined) => (v === null || v === undefined ? '' : String(Number(v)));
  const [costs, setCosts] = useState({
    monthsUpfront: text(house?.monthsUpfront), deposit: text(house?.deposit), agentFee: text(house?.agentFee),
    water: house?.water ?? '', electricity: house?.electricity ?? '',
  });
  const [preparing, setPreparing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [savedId, setSavedId] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) router.replace('/login?next=' + encodeURIComponent(house ? `/owner/properties/${house.id}/edit` : '/owner/properties/new'));
  }, [loading, user, router, house]);

  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });

  const chooseArea = (name: string) => {
    setAreaChoice(name);
    const a = areas.find((x) => x.name === name);
    if (a) setPin({ lat: a.lat, lng: a.lng });
  };

  const chooseRegion = (name: string) => {
    const region = REGIONS.find((x) => x.name === name);
    if (!region) return;
    setRegionName(name);
    setAreaChoice('');
    setOtherArea('');
    setPin({ lat: region.lat, lng: region.lng });
  };

  const setCost = (k: keyof typeof costs) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setCosts({ ...costs, [k]: e.target.value });

  const addFiles = async (input: HTMLInputElement) => {
    const picked = Array.from(input.files ?? []).slice(0, 8);
    input.value = '';
    setPreparing(true); setError('');
    const small = await Promise.all(picked.map((f) => shrink(f)));
    const ok = small.filter((f) => f.size <= 5 * 1024 * 1024);
    if (ok.length < small.length) setError(t('photoTooBig'));
    setFiles((prev) => [...prev, ...ok].slice(0, 8));
    setPreparing(false);
  };

  if (loading || !user) return <main className="p-6 text-center text-neutral-400">{t('loading')}</main>;
  if (user.role === 'CLIENT') {
    return (
      <main className="mx-auto max-w-sm px-6 pt-16 text-center">
        <p className="text-neutral-600">{t('ownersOnly')}</p>
        <Link href="/register" className="mt-4 inline-block underline">{t('register')}</Link>
      </main>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const area = areaChoice === OTHER ? otherArea.trim() : areaChoice;
    if (!area) return setError(t('chooseArea'));
    setBusy(true); setError('');
    // Empty fields are sent as null so that an owner can clear them. Short stays have no move-in costs.
    const monthly = rentPeriod === 'MONTHLY';
    const amount = (v: string) => (monthly && v.trim() !== '' ? Number(v) : null);
    try {
      const rooms = Number(form.rooms);
      const r = await api<{ property: { id: string } }>(house ? `/properties/${house.id}` : '/properties', {
        method: house ? 'PUT' : 'POST',
        body: {
          title: form.title.trim() || `${t(type)} ${area}`,
          description: form.description.trim() || `${t(type)}, ${area}. ${t('rooms')}: ${rooms}.`,
          type, rentPeriod, rooms, bathrooms: Number(form.bathrooms), rent: Number(form.rent),
          address: form.address.trim() || area, city: regionName, area, lat: pin.lat, lng: pin.lng,
          monthsUpfront: amount(costs.monthsUpfront), deposit: amount(costs.deposit), agentFee: amount(costs.agentFee),
          water: (monthly && costs.water) || null, electricity: (monthly && costs.electricity) || null,
        },
      });
      if (files.length) {
        const fd = new FormData();
        files.forEach((f) => fd.append('images', f));
        try {
          await api(`/properties/${r.property.id}/images`, { form: fd });
        } catch (imgErr) {
          setSavedId(r.property.id);
          setError(`${t('photosFailed')}: ${errorMessage(imgErr)}`);
          return;
        }
      }
      router.push(house ? `/properties/${house.id}` : '/profile');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto max-w-xl px-5 pt-6">
      <h1 className="text-3xl font-bold leading-tight">{house ? t('editHouse') : t('addHouse')}</h1>

      <form onSubmit={submit} className="mt-5 space-y-3">
        {!house && (
          <>
            <label className="flex cursor-pointer items-center justify-center rounded-xl border border-dashed border-neutral-300 bg-neutral-50 py-4 text-sm text-neutral-600">
              {preparing ? t('preparingPhotos') : `+ ${t('addPhotos')} (${files.length}/8)`}
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" disabled={preparing} onChange={(e) => addFiles(e.target)} />
            </label>
            {previews.length > 0 && (
              <div className="flex gap-2 overflow-x-auto">
                {previews.map((src, i) => (
                  <div key={src} className="relative shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt="" className="h-16 w-16 rounded-lg object-cover" />
                    <button type="button" onClick={() => setFiles(files.filter((_, j) => j !== i))}
                      className="absolute -right-1 -top-1 h-5 w-5 rounded-full bg-black text-xs text-white">×</button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        <div className="flex rounded-full bg-neutral-200/60 p-1">
          {(['MONTHLY', 'NIGHTLY'] as const).map((p) => (
            <button type="button" key={p} onClick={() => setRentPeriod(p)} aria-pressed={rentPeriod === p}
              className={`flex-1 rounded-full py-2 text-sm font-medium transition ${rentPeriod === p ? 'bg-white shadow-sm' : 'text-neutral-500'}`}>
              {t(p === 'MONTHLY' ? 'monthlyRental' : 'shortStay')}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-2">
          {TYPES.map((x) => (
            <button type="button" key={x} onClick={() => { setType(x); if (!house && x === 'HOTEL') setRentPeriod('NIGHTLY'); }}
              className={`rounded-xl border py-2.5 text-sm font-medium ${type === x ? 'border-taggi bg-taggi/20' : 'border-neutral-200'}`}>{t(x)}</button>
          ))}
        </div>

        <input value={form.title} onChange={set('title')} placeholder={t('title')} className={inputCls} />
        <input value={form.rent} onChange={set('rent')} placeholder={`${t('price')}: ${t(rentPeriod === 'NIGHTLY' ? 'nightPlaceholder' : 'rentPlaceholder')}`} inputMode="numeric" required className={inputCls} />
        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs text-neutral-500">{t('rooms')}
            <input type="number" min={1} value={form.rooms} onChange={set('rooms')} required className={inputCls + ' mt-1'} />
          </label>
          <label className="text-xs text-neutral-500">{t('bathrooms')}
            <input type="number" min={0} value={form.bathrooms} onChange={set('bathrooms')} required className={inputCls + ' mt-1'} />
          </label>
        </div>

        <select value={regionName} onChange={(e) => chooseRegion(e.target.value)} aria-label={t('region')} className={inputCls}>
          {REGIONS.map((x) => <option key={x.name} value={x.name}>{t('region')}: {x.name}</option>)}
        </select>

        <select value={areaChoice} onChange={(e) => chooseArea(e.target.value)} required className={inputCls}>
          <option value="" disabled>{t('area')}: {t('chooseArea')}</option>
          {areas.map((a) => <option key={a.name} value={a.name}>{a.name}</option>)}
          <option value={OTHER}>{t('otherArea')}</option>
        </select>
        {areaChoice === OTHER && <input value={otherArea} onChange={(e) => setOtherArea(e.target.value)} placeholder={t('otherArea')} required className={inputCls} />}

        {rentPeriod === 'MONTHLY' && (
          <fieldset className="space-y-2 rounded-2xl bg-white p-4">
            <legend className="float-left mb-2 w-full font-semibold">{t('moveInCosts')} <span className="text-xs font-normal text-neutral-400">({t('optional')})</span></legend>
            <input type="number" min={1} max={24} value={costs.monthsUpfront} onChange={setCost('monthsUpfront')} placeholder={t('monthsUpfront')} aria-label={t('monthsUpfront')} className={inputCls + ' clear-left'} />
            <div className="grid grid-cols-2 gap-2">
              <input type="number" min={0} value={costs.deposit} onChange={setCost('deposit')} placeholder={`${t('deposit')} (Tsh)`} aria-label={t('deposit')} className={inputCls} />
              <input type="number" min={0} value={costs.agentFee} onChange={setCost('agentFee')} placeholder={`${t('agentFee')} (Tsh)`} aria-label={t('agentFee')} className={inputCls} />
            </div>
            <select value={costs.water} onChange={setCost('water')} aria-label={t('water')} className={inputCls}>
              <option value="">{t('water')}: -</option>
              {WATER.map((x) => <option key={x} value={x}>{t('water')}: {t(('water_' + x) as Key)}</option>)}
            </select>
            <select value={costs.electricity} onChange={setCost('electricity')} aria-label={t('electricity')} className={inputCls}>
              <option value="">{t('electricity')}: -</option>
              {ELECTRICITY.map((x) => <option key={x} value={x}>{t('electricity')}: {t(('power_' + x) as Key)}</option>)}
            </select>
          </fieldset>
        )}

        <input value={form.address} onChange={set('address')} placeholder={t('address')} className={inputCls} />
        <textarea value={form.description} onChange={set('description')} rows={3} placeholder={t('descPlaceholder')} className={inputCls} />

        <div>
          <p className="mb-1.5 text-sm text-neutral-500">{t('mapTitle')}: {t('pinHint')}</p>
          <PinPicker value={pin} onChange={setPin} />
        </div>

        {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {savedId ? (
          <Link href="/profile" className={btnPrimary + ' block'}>{t('continue')}</Link>
        ) : (
          <button className={btnPrimary} disabled={busy || preparing}>{busy ? t('saving') : house ? t('saveChanges') : t('saveHouse')}</button>
        )}
      </form>
      {!house && <p className="mt-4 text-center text-xs text-neutral-400">{lang === 'sw' ? 'Picha hadi 8. Zinapunguzwa ukubwa kabla ya kupakia' : 'Up to 8 photos. They are made smaller before upload'}</p>}
    </main>
  );
}
