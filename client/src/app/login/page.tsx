'use client';
import { Spinner } from '@/components/Loader';
import PasswordInput from '@/components/PasswordInput';
import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Logo, LangToggle } from '@/components/AppHeader';
import { errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useLang } from '@/lib/i18n';
import { btnPrimary, inputCls } from '@/lib/ui';

export default function LoginPage() {
  const { t } = useLang();
  const { login } = useAuth();
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await login(identifier, password);
      const next = new URLSearchParams(window.location.search).get('next');
      // Only paths on this site: "//other.com" would leave it.
      router.replace(next && /^\/(?![\/\\])[^\s\\]*$/.test(next) ? next : '/');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6">
      <div className="absolute right-4 top-4"><LangToggle /></div>
      <div className="mb-10 text-center"><Logo /></div>
      <h1 className="mb-5 text-3xl font-bold">{t('login')}</h1>
      <form onSubmit={submit} className="space-y-3">
        <input value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder={t('emailOrPhone')} autoComplete="username" required className={inputCls} />
        <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t('password')} autoComplete="current-password" required />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className={btnPrimary} disabled={busy}>{busy ? <Spinner /> : t('login')}</button>
      </form>
      <Link href="/register" className="mt-5 text-center text-sm text-neutral-600 underline">{t('noAccount')}</Link>
    </main>
  );
}
