'use client';
import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth';
import { useLang } from '@/lib/i18n';
import { askLater, clearInstallEvent, installEvent, isIos, neverAsk, onInstallChange, shouldAsk } from '@/lib/install';
import { btnPrimary } from '@/lib/ui';

/** After login on a phone, offers to install the app. */
export default function InstallPrompt() {
  const { user } = useAuth();
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [help, setHelp] = useState(false);
  const [, setTick] = useState(0);

  useEffect(() => onInstallChange(() => { setTick((n) => n + 1); if (!shouldAsk()) setOpen(false); }), []);
  useEffect(() => {
    setHelp(false);
    setOpen(!!user && shouldAsk());
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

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

  return (
    <div role="dialog" aria-labelledby="install-title"
      className="fixed inset-x-3 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-40 mx-auto max-w-sm rounded-3xl border border-black/10 bg-white p-4 shadow-2xl">
      <div className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icon-192.png" alt="" className="h-12 w-12 rounded-xl" />
        <div>
          <p id="install-title" className="font-semibold">{t('installTitle')}</p>
          <p className="text-sm text-neutral-500">{t('installText')}</p>
        </div>
      </div>
      {help && <p className="mt-3 rounded-xl bg-neutral-100 p-3 text-sm">{t(isIos() ? 'installIos' : 'installAndroid')}</p>}
      {!help && <button type="button" onClick={install} className={btnPrimary + ' mt-3'}>{t('installNow')}</button>}
      <div className="mt-2 flex justify-between text-sm font-medium">
        <button type="button" onClick={never} className="px-2 py-2 text-neutral-500">{t('dontShowAgain')}</button>
        <button type="button" onClick={later} className="px-2 py-2">{t('showLater')}</button>
      </div>
    </div>
  );
}
