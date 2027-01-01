'use client';
import Loader from '@/components/Loader';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LangToggle } from '@/components/AppHeader';
import ChangePassword from '@/components/ChangePassword';
import DeleteAccount from '@/components/DeleteAccount';
import VerifyAccount from '@/components/VerifyAccount';
import NotificationBell from '@/components/NotificationBell';
import BookingAlert from '@/components/BookingAlert';
import RentReminder from '@/components/RentReminder';
import PropertyCard from '@/components/PropertyCard';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useLang } from '@/lib/i18n';
import { shrink, sized } from '@/lib/image';
import { CardProperty } from '@/lib/types';
import { btnGhost, btnPrimary } from '@/lib/ui';

export default function ProfilePage() {
  const { t } = useLang();
  const { user, loading, logout, refresh } = useAuth();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [mine, setMine] = useState<CardProperty[]>([]);
  const [saved, setSaved] = useState<CardProperty[]>([]);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);

  const isOwner = user?.role === 'OWNER' || user?.role === 'ADMIN';

  useEffect(() => {
    if (!loading && !user) router.replace('/login?next=/profile');
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    api<{ items: CardProperty[] }>('/favorites').then((r) => setSaved(r.items)).catch((e) => setError(errorMessage(e)));
    if (isOwner) api<{ items: CardProperty[] }>('/properties/mine').then((r) => setMine(r.items)).catch((e) => setError(errorMessage(e)));
  }, [user, isOwner]);

  const uploadAvatar = async (file?: File) => {
    if (!file) return;
    const fd = new FormData();
    setUploading(true); setError('');
    try { fd.append('avatar', await shrink(file, 600)); await api('/users/me/avatar', { form: fd }); await refresh(); setError(''); }
    catch (e) { setError(errorMessage(e)); }
    finally { setUploading(false); if (fileRef.current) fileRef.current.value = ''; }
  };

  if (loading || !user) return <main className="p-6 text-center text-neutral-400"><Loader /></main>;

  return (
    <main className="mx-auto max-w-xl px-5 pt-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">{t('profile')}</h1>
        <div className="flex items-center gap-2">
          <NotificationBell />
          <LangToggle />
        </div>
      </div>

      <div className="mt-6 flex flex-col items-center">
        <button onClick={() => fileRef.current?.click()} aria-label={t('changePhoto')}
          className="h-24 w-24 overflow-hidden rounded-full bg-neutral-200 ring-4 ring-taggi/40">
          {user.avatarUrl
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={sized(user.avatarUrl, 200)} alt={user.name} className="h-full w-full object-cover" />
            : <span className="text-3xl font-bold text-neutral-500">{user.name.charAt(0).toUpperCase()}</span>}
        </button>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => uploadAvatar(e.target.files?.[0])} />
        <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading}
          className="mt-3 rounded-full border border-neutral-200 bg-white px-4 py-1.5 text-sm font-medium disabled:opacity-60">
          {uploading ? t('saving') : user.avatarUrl ? t('changePhoto') : t('uploadPhoto')}
        </button>
        <p className="mt-3 text-xl font-bold">{user.name}</p>
        {user.phone && <p className="text-sm text-neutral-500">+{user.phone}</p>}
        <p className="text-sm text-neutral-500">{user.email}</p>
      </div>

      {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <VerifyAccount />
      <BookingAlert />
      <RentReminder />
      {isOwner && <Link href="/owner/dashboard" className={btnPrimary + ' mt-6 block text-center'}>{t('dashboard')}</Link>}
      <Link href="/bookings" className={btnGhost + ' mt-6 block'}>{t('bookings')}</Link>
      <Link href="/leases" className={btnGhost + ' mt-2 block'}>{t('rentAndLeases')}</Link>
      <Link href="/maintenance" className={btnGhost + ' mt-2 block'}>{t('repairs')}</Link>

      {isOwner && (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-bold">{t('myHouses')}</h2>
          {mine.length === 0
            ? <p className="text-sm text-neutral-400">{t('noMyHouses')}</p>
            : <div className="grid gap-4 sm:grid-cols-2">{mine.map((p) => <PropertyCard key={p.id} p={p} />)}</div>}
        </section>
      )}

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-bold">{t('saved')}</h2>
        {saved.length === 0
          ? <p className="text-sm text-neutral-400">{t('noSavedHouses')}</p>
          : <div className="grid gap-4 sm:grid-cols-2">{saved.map((p) => <PropertyCard key={p.id} p={p} />)}</div>}
      </section>

      <Link href="/privacy" className="mt-8 block text-center text-sm text-neutral-500 underline">{t('privacy')}</Link>

      <ChangePassword />

      <button className={btnGhost + ' mt-4'} onClick={async () => { await logout(); router.replace('/'); }}>{t('logout')}</button>

      {user.role !== 'ADMIN' && <DeleteAccount />}
    </main>
  );
}
