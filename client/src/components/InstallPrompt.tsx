'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { useLang } from '@/lib/i18n';
import { askLater, clearInstallEvent, installEvent, isIos, neverAsk, onInstallChange, shouldAsk, waitLeft } from '@/lib/install';

const BUSY = /^\/(login|register|messages\/|owner\/properties)/; // never interrupt forms or chats

/** Three minutes after login on a phone, offers to install the app. */
export default function InstallPrompt() {
  const { user } = useAuth();
  const { t } = useLang();
  const busy = BUSY.test(usePathname());
  const [open, setOpen] = useState(false);
  const [help, setHelp] = useState(false);
  const [, setTick] = useState(0);

  useEffect(() => onInstallChange(() => { setTick((n) => n + 1); if (!shouldAsk()) setOpen(false); }), []);
  useEffect(() => {
    setHelp(false);
    setOpen(false);
    const wait = waitLeft();
    if (!user || busy || wait === null) return;
    const timer = setTimeout(() => setOpen(shouldAsk()), wait);
    return () => clearTimeout(timer);
  }, [user?.id, busy]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!open) return null;

  const later = () => { askLater(); setOpen(false); };
  const never = () => { neverAsk(); setOpen(false); };
  const install = async () => {
    const event = installEvent();
    if (!event) return setHelp(true); // this browser has no install button, so explain the steps
    await event.prompt();
    const { outcome } = await event.userChoice;
    clearInstallEvent(); // each event can be used only once
    if (outcome === 'accepted') never(); else later();
  };

  const perks: [string, string][] = [
    [t('perkFast'), 'M13 2 4 14h7l-1 8 9-12h-7l1-8Z'],
    [t('perkFull'), 'M4 9V5a1 1 0 0 1 1-1h4M20 9V5a1 1 0 0 0-1-1h-4M4 15v4a1 1 0 0 0 1 1h4M20 15v4a1 1 0 0 1-1 1h-4'],
    [t('perkFree'), 'M5 12l4.5 4.5L19 7'],
  ];

  return (
    <div role="dialog" aria-labelledby="install-title"
      className="install-up fixed inset-x-3 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-40 mx-auto max-w-sm overflow-hidden rounded-3xl bg-[#1d1d1f] p-4 text-white shadow-2xl">
      {/* soft yellow glow behind the icon */}
      <div aria-hidden="true" className="pointer-events-none absolute -left-10 -top-12 h-40 w-40 rounded-full bg-taggi/30 blur-3xl" />
      <button type="button" onClick={later} aria-label={t('showLater')}
        className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white/70">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
      </button>

      <div className="relative flex items-center gap-4 pr-9">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icon-192.png" alt="" className="h-14 w-14 shrink-0 rounded-2xl shadow-lg ring-1 ring-white/20" />
        <div>
          <p id="install-title" className="font-bold leading-tight">{t('installTitle')}</p>
          <p className="mt-1 text-sm text-white/60">{t('installText')}</p>
        </div>
      </div>

      <ul className="relative mt-3 flex justify-between gap-2">
        {perks.map(([label, path]) => (
          <li key={label} className="flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-full bg-white/5 px-1 py-1.5 text-xs text-white/80">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#F9C80E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg>
            {label}
          </li>
        ))}
      </ul>

      {help
        ? <p className="relative mt-3 rounded-2xl bg-white/10 p-3 text-sm">{t(isIos() ? 'installIos' : 'installAndroid')}</p>
        : <button type="button" onClick={install} className="relative mt-3 w-full rounded-full bg-taggi py-2.5 font-semibold text-black active:scale-[0.98]">{t('installNow')}</button>}

      <div className="relative mt-1 flex justify-between text-sm">
        <button type="button" onClick={never} className="px-2 py-2 text-white/50">{t('dontShowAgain')}</button>
        <button type="button" onClick={later} className="px-2 py-2 font-medium text-white/90">{t('showLater')}</button>
      </div>
    </div>
  );
}
