'use client';
import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { api, errorMessage } from '@/lib/api';
import { useLang } from '@/lib/i18n';
import { btnPrimary, inputCls } from '@/lib/ui';

export default function BookingSheet({ propertyId, nightly, onClose }: { propertyId: string; nightly: boolean; onClose: () => void }) {
  const { t } = useLang();
  const [date, setDate] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const today = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD in local time

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await api('/bookings', { body: { propertyId, moveInDate: date, checkOutDate: nightly ? checkOut : undefined, message: message.trim() || undefined } });
      setDone(true);
    } catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-end bg-black/40" onClick={onClose}>
      <form onSubmit={submit} className="mx-auto w-full max-w-xl space-y-3 rounded-t-3xl bg-white p-5 pb-8" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto h-1 w-10 rounded-full bg-neutral-200" />
        <h3 className="text-lg font-bold">{t('requestBooking')}</h3>
        {done ? (
          <>
            <p className="rounded-xl bg-green-50 p-3 text-sm text-green-800">{t('bookingSent')}</p>
            <Link href="/bookings" className={btnPrimary + ' block'}>{t('bookings')}</Link>
          </>
        ) : (
          <>
            <label className="block text-sm text-neutral-500">{t(nightly ? 'checkIn' : 'moveInDate')}
              <input type="date" required min={today} value={date} onChange={(e) => setDate(e.target.value)} className={inputCls + ' mt-1'} />
            </label>
            {nightly && (
              <label className="block text-sm text-neutral-500">{t('checkOut')}
                <input type="date" required min={date || today} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className={inputCls + ' mt-1'} />
              </label>
            )}
            <textarea rows={3} maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={t('messagePlaceholder')} className={inputCls} />
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button className={btnPrimary} disabled={busy}>{t('send')}</button>
          </>
        )}
      </form>
    </div>
  );
}
