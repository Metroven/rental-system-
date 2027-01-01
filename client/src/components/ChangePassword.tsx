'use client';
import { FormEvent, useState } from 'react';
import PasswordInput from '@/components/PasswordInput';
import { api, errorMessage } from '@/lib/api';
import { useLang } from '@/lib/i18n';
import { btnGhost, btnPrimary } from '@/lib/ui';

export default function ChangePassword() {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(''); setDone(false);
    try {
      await api('/auth/password', { body: { current, next } });
      setDone(true); setOpen(false); setCurrent(''); setNext('');
    } catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  };

  return (
    <div className="mt-4">
      {done && <p className="mb-2 rounded-xl bg-green-50 p-3 text-sm text-green-800">{t('passwordChanged')}</p>}
      {!open ? <button type="button" className={btnGhost} onClick={() => { setOpen(true); setDone(false); }}>{t('changePassword')}</button> : (
        <form onSubmit={submit} className="space-y-3 rounded-2xl bg-white p-4">
          <PasswordInput value={current} onChange={(e) => setCurrent(e.target.value)} placeholder={t('currentPassword')} autoComplete="current-password" required />
          <PasswordInput value={next} onChange={(e) => setNext(e.target.value)} placeholder={t('newPassword')} autoComplete="new-password" minLength={8} required />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button className={btnPrimary} disabled={busy}>{t('changePassword')}</button>
        </form>
      )}
    </div>
  );
}
