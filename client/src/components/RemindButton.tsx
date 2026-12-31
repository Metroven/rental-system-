'use client';
import { useState } from 'react';
import { Spinner } from '@/components/Loader';
import { api, errorMessage } from '@/lib/api';
import { useLang } from '@/lib/i18n';
import { LeaseItem } from '@/lib/types';

/** Lets an owner remind a tenant about unpaid rent, at most once a day. */
export default function RemindButton({ lease }: { lease: LeaseItem }) {
  const { t } = useLang();
  const [sentAt, setSentAt] = useState(lease.remindedAt ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const recent = !!sentAt && Date.now() - new Date(sentAt).getTime() < 24 * 60 * 60 * 1000;

  const send = async () => {
    setBusy(true); setError('');
    try {
      const r = await api<{ remindedAt: string }>(`/leases/${lease.id}/remind`, { method: 'POST' });
      setSentAt(r.remindedAt);
    } catch (e) { setError(errorMessage(e)); }
    finally { setBusy(false); }
  };

  return (
    <div>
      <button type="button" onClick={send} disabled={busy || recent}
        className="rounded-full bg-[#1d1d1f] px-4 py-1.5 text-sm font-medium text-white disabled:bg-neutral-200 disabled:text-neutral-500">
        {busy ? <Spinner /> : recent ? `✓ ${t('reminderSent')}` : t('sendReminder')}
      </button>
      {sentAt && <p className="mt-1 text-xs text-neutral-400">{t('lastReminder')}: {new Date(sentAt).toLocaleDateString('en-GB')}</p>}
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}
