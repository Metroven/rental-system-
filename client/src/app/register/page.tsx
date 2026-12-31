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

export default function RegisterPage() {
  const { t } = useLang();
  const { register } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [role, setRole] = useState<'CLIENT' | 'OWNER'>('CLIENT');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await register({ name: form.name, email: form.email, phone: form.phone || undefined, password: form.password, role });
      router.replace('/');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6 py-10">
      <div className="absolute right-4 top-4"><LangToggle /></div>
      <div className="mb-8 text-center"><Logo /></div>
      <h1 className="mb-5 text-3xl font-bold">{t('register')}</h1>
      <form onSubmit={submit} className="space-y-3">
        <input value={form.name} onChange={set('name')} placeholder={t('name')} required className={inputCls} />
        <input value={form.phone} onChange={set('phone')} placeholder={t('phone')} inputMode="tel" className={inputCls} />
        <input type="email" value={form.email} onChange={set('email')} placeholder={t('email')} required className={inputCls} />
        <PasswordInput value={form.password} onChange={set('password')} placeholder={t('password')} minLength={8} required />
        <div>
          <p className="mb-1.5 text-sm text-neutral-500">{t('iAm')}</p>
          <div className="grid grid-cols-2 gap-2">
            {(['CLIENT', 'OWNER'] as const).map((r) => (
              <button type="button" key={r} onClick={() => setRole(r)}
                className={`rounded-xl border py-3 text-sm font-medium ${role === r ? 'border-taggi bg-taggi/20' : 'border-neutral-200'}`}>
                {r === 'CLIENT' ? t('roleClient') : t('roleOwner')}
              </button>
            ))}
          </div>
        </div>
        <label className="flex items-start gap-2 text-sm text-neutral-600">
          <input type="checkbox" required className="mt-1 h-4 w-4 accent-[#F9C80E]" />
          <span>{t('agreePrivacy')} <Link href="/privacy" target="_blank" className="underline">{t('privacy')}</Link></span>
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className={btnPrimary} disabled={busy}>{busy ? <Spinner /> : t('register')}</button>
      </form>
      <Link href="/login" className="mt-5 text-center text-sm text-neutral-600 underline">{t('haveAccount')}</Link>
    </main>
  );
}
