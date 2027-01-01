'use client';
import { useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { useLang } from '@/lib/i18n';
import { btnGhost, btnPrimary, inputCls } from '@/lib/ui';

interface Props { propertyId: string; title: string; ownerPhone: string | null; onClose: () => void }

export default function ContactSheet({ propertyId, title, ownerPhone, onClose }: Props) {
  const { t } = useLang();
  const [mode, setMode] = useState<'menu' | 'message'>('menu');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const log = (channel: 'CALL' | 'WHATSAPP' | 'APP', msg?: string) =>
    api('/inquiries', { body: { propertyId, channel, message: msg } });

  const call = async () => {
    await log('CALL').catch(() => {});
    window.location.href = `tel:+${ownerPhone}`;
  };
  const whatsapp = async () => {
    await log('WHATSAPP').catch(() => {});
    const text = encodeURIComponent(`Habari, nimeona tangazo lako la "${title}" kwenye Dalali Rentals.`);
    window.open(`https://wa.me/${ownerPhone}?text=${text}`, '_blank', 'noopener');
  };
  const sendMessage = async () => {
    setBusy(true); setError('');
    try { await log('APP', message); setDone(true); }
    catch (e) { setError(errorMessage(e)); }
    finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-end bg-black/40" onClick={onClose}>
      <div className="mx-auto w-full max-w-xl space-y-3 rounded-t-3xl bg-white p-5 pb-8" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto h-1 w-10 rounded-full bg-neutral-200" />
        <h3 className="text-lg font-bold">{t('contactOwner')}</h3>
        {done ? (
          <>
            <p className="rounded-xl bg-green-50 p-3 text-sm text-green-800">{t('messageSent')}</p>
            <button className={btnPrimary} onClick={onClose}>{t('continue')}</button>
          </>
        ) : mode === 'menu' ? (
          <>
            {ownerPhone && <button className={btnPrimary} onClick={call}>{t('callOwner')}</button>}
            {ownerPhone && <button className={btnGhost} onClick={whatsapp}>{t('whatsapp')}</button>}
            <button className={btnGhost} onClick={() => setMode('message')}>{t('sendMessage')}</button>
          </>
        ) : (
          <>
            <textarea rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={t('messagePlaceholder')} className={inputCls} />
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button className={btnPrimary} disabled={busy || message.trim().length === 0} onClick={sendMessage}>{t('send')}</button>
          </>
        )}
      </div>
    </div>
  );
}
