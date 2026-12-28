'use client';
import PasswordInput from '@/components/PasswordInput';
import { FormEvent, useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { useLang } from '@/lib/i18n';
import { inputCls } from '@/lib/ui';

export default function DeleteAccount() {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await api('/users/me', { method: 'DELETE', body: { password } });
      await api('/auth/logout', { method: 'POST' }).catch(() => {});
      window.location.href = '/';
    } catch (err) { setError(errorMessage(err)); setBusy(false); }
  };

  if (!open) {
    return <button type="button" onClick={() => setOpen(true)} className="mx-auto mt-4 block text-sm text-red-600 underline">{t('deleteAccount')}</button>;
  }
  return (
    <form onSubmit={submit} className="mt-4 space-y-2 rounded-2xl bg-red-50 p-4">
      <p className="text-sm text-red-800">{t('deleteWarning')}</p>
      <PasswordInput required value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t('password')} autoComplete="current-password" />
      {error && <p className="text-sm text-red-700">{error}</p>}
      <button disabled={busy} className="w-full rounded-full bg-red-600 py-3 font-semibold text-white disabled:opacity-60">{t('deleteAccount')}</button>
    </form>
  );
}
