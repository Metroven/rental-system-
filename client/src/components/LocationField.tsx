'use client';
import { useEffect, useRef, useState } from 'react';
import PinPicker from '@/components/PinPicker';
import { useLang } from '@/lib/i18n';
import { inTanzania, LatLng, parseLocation } from '@/lib/location';
import { inputCls } from '@/lib/ui';

const GOOD = 15; // metres: close enough to stop searching
const ROUGH = 50; // metres: worse than this, ask the owner to fix the pin

interface Props {
  value: LatLng;
  /** Called only when the owner sets the spot themselves (GPS, pasted link, or the map). */
  onChange: (v: LatLng) => void;
  /** True while the pin is still just the centre of the area. */
  approximate: boolean;
}

export default function LocationField({ value, onChange, approximate }: Props) {
  const { t } = useLang();
  const [text, setText] = useState('');
  const [finding, setFinding] = useState(false);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [focus, setFocus] = useState(0); // bumps to make the map zoom in on the pin

  const watch = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const stop = () => {
    if (watch.current !== null) navigator.geolocation.clearWatch(watch.current);
    watch.current = null;
    clearTimeout(timer.current);
    setFinding(false);
  };
  useEffect(() => () => stop(), []); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (v: LatLng, metres: number | null, zoomIn: boolean) => {
    if (!inTanzania(v)) return setError(t('outsideTanzania'));
    setError(''); setAccuracy(metres); onChange(v);
    if (zoomIn) setFocus((n) => n + 1);
  };

  // The first GPS reading is often rough, so keep listening for a while and keep the best one.
  const useMyLocation = () => {
    if (!navigator.geolocation) return setError(t('gpsFailed'));
    stop();
    setFinding(true); setError(''); setAccuracy(null);
    let best = Infinity;
    watch.current = navigator.geolocation.watchPosition(
      (p) => {
        const metres = p.coords.accuracy;
        if (metres >= best) return;
        const first = best === Infinity;
        best = metres;
        set({ lat: p.coords.latitude, lng: p.coords.longitude }, Math.round(metres), first || metres <= GOOD);
        if (metres <= GOOD) stop();
      },
      (e) => {
        if (e.code !== e.PERMISSION_DENIED && best < Infinity) return; // we already have a reading
        stop(); setError(t('gpsFailed'));
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
    );
    timer.current = setTimeout(() => { stop(); if (best === Infinity) setError(t('gpsFailed')); }, 25000);
  };

  const paste = (next: string) => {
    stop(); // a location typed by the owner wins over GPS
    setText(next);
    if (!next.trim()) return setError('');
    const found = parseLocation(next);
    if (found) set(found, null, true);
    else setError(t(/goo\.gl/.test(next) ? 'shortLink' : 'linkNotRead'));
  };

  return (
    <div className="space-y-2 rounded-2xl bg-white p-4">
      <p className="font-semibold">{t('exactLocation')}</p>
      <button type="button" onClick={useMyLocation} disabled={finding}
        className="w-full rounded-full bg-[#1d1d1f] py-3 text-sm font-semibold text-white disabled:opacity-60">
        {finding ? t('findingLocation') : t('useMyLocation')}
      </button>
      <p className="text-xs text-neutral-500">{t('useMyLocationHint')}</p>
      <input value={text} onChange={(e) => paste(e.target.value)} placeholder={t('pasteLocation')} aria-label={t('pasteLocation')} className={inputCls} />
      <p className="text-xs text-neutral-500">{t('pinHint')}</p>
      <PinPicker value={value} focus={focus} onChange={(v) => { stop(); set(v, null, false); }} />
      {!approximate && accuracy !== null && accuracy > ROUGH && !finding && (
        <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{t('gpsRough')}</p>
      )}
      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {approximate ? (
        <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{t('pinApproximate')}</p>
      ) : (
        <p className="text-sm text-neutral-600">
          {t('pinAt')}: {value.lat.toFixed(5)}, {value.lng.toFixed(5)}
          {accuracy !== null && ` (±${accuracy} m)`} ·{' '}
          <a className="underline" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${value.lat},${value.lng}`}>{t('checkOnMap')}</a>
        </p>
      )}
    </div>
  );
}
