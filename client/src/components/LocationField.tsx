'use client';
import { useState } from 'react';
import PinPicker from '@/components/PinPicker';
import { useLang } from '@/lib/i18n';
import { inTanzania, LatLng, parseLocation } from '@/lib/location';
import { inputCls } from '@/lib/ui';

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

  const set = (v: LatLng, metres: number | null, zoomIn: boolean) => {
    if (!inTanzania(v)) return setError(t('outsideTanzania'));
    setError(''); setAccuracy(metres); onChange(v);
    if (zoomIn) setFocus((n) => n + 1);
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) return setError(t('gpsFailed'));
    setFinding(true); setError('');
    navigator.geolocation.getCurrentPosition(
      (p) => { setFinding(false); set({ lat: p.coords.latitude, lng: p.coords.longitude }, Math.round(p.coords.accuracy), true); },
      () => { setFinding(false); setError(t('gpsFailed')); },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
    );
  };

  const paste = (next: string) => {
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
      <PinPicker value={value} focus={focus} onChange={(v) => set(v, null, false)} />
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
