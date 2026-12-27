'use client';
import { FormEvent, useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { Key, useLang } from '@/lib/i18n';
import { btnPrimary, inputCls } from '@/lib/ui';

export default function ReportButton({ propertyId, onNeedLogin }: { propertyId: string; onNeedLogin?: () => void }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('FRAUD');
  const [details, setDetails] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await api('/reports', { body: { propertyId, reason, details: details.trim() || undefined } });
      setDone(true);
    } catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  };

  if (done) return <p className="rounded-xl bg-green-50 p-3 text-sm text-green-800">{t('reportSent')}</p>;
  if (!open) {
    return (
      <button type="button" onClick={() => (onNeedLogin ? onNeedLogin() : setOpen(true))} className="text-sm text-red-600 underline">
        {t('reportListing')}
      </button>
    );
  }
  return (
    <form onSubmit={submit} className="space-y-2 rounded-2xl bg-white p-4">
      <select value={reason} onChange={(e) => setReason(e.target.value)} aria-label={t('reportListing')} className={inputCls}>
        {['FRAUD', 'WRONG_INFO', 'TAKEN', 'OTHER'].map((r) => <option key={r} value={r}>{t(('rp_' + r) as Key)}</option>)}
      </select>
      <textarea rows={3} maxLength={1000} value={details} onChange={(e) => setDetails(e.target.value)} placeholder={t('note')} className={inputCls} />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button className={btnPrimary} disabled={busy}>{t('send')}</button>
    </form>
  );
}
