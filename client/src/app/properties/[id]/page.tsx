'use client';
import Loader from '@/components/Loader';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import BookingSheet from '@/components/BookingSheet';
import ContactSheet from '@/components/ContactSheet';
import ReportButton from '@/components/ReportButton';
import Gallery from '@/components/Gallery';
import Utilities from '@/components/Utilities';
import ShareButton from '@/components/ShareButton';
import PhotoManager from '@/components/PhotoManager';
import PropertyMap from '@/components/PropertyMap';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { isFeatured, tsh } from '@/lib/format';
import { Key, useLang } from '@/lib/i18n';
import { PropertyDetail } from '@/lib/types';
import { btnGhost, btnPrimary } from '@/lib/ui';

export default function PropertyPage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useLang();
  const { user } = useAuth();
  const router = useRouter();
  const [property, setProperty] = useState<PropertyDetail | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [booking, setBooking] = useState(false);
  const [sheet, setSheet] = useState(false);

  useEffect(() => {
    api<{ property: PropertyDetail; isSaved: boolean }>('/properties/' + id)
      .then((r) => { setProperty(r.property); setIsSaved(r.isSaved); })
      .catch((e) => setError(errorMessage(e)));
  }, [id, user?.id]);

  const needLogin = () => router.push('/login?next=' + encodeURIComponent('/properties/' + id));

  const toggleSave = async () => {
    if (!user) return needLogin();
    try {
      await api('/favorites/' + id, { method: isSaved ? 'DELETE' : 'POST' });
      setIsSaved(!isSaved);
    } catch (e) { setError(errorMessage(e)); }
  };

  if (error && !property) return <main className="p-6 text-center text-red-600">{error}</main>;
  if (!property) return <main className="p-6 text-center text-neutral-400"><Loader /></main>;

  const images = property.images;
  const isOwn = user?.id === property.owner.id;
  const canManage = isOwn || user?.role === 'ADMIN';
  const isRented = property.status === 'RENTED';

  const toggleRented = async () => {
    const status = isRented ? 'AVAILABLE' : 'RENTED';
    setBusy(true); setError('');
    try {
      await api(`/properties/${id}/availability`, { method: 'PATCH', body: { status } });
      setProperty({ ...property, status });
    } catch (e) { setError(errorMessage(e)); }
    finally { setBusy(false); }
  };

  const deleteHouse = async () => {
    if (!window.confirm(t('confirmDeleteHouse'))) return;
    setBusy(true); setError('');
    try {
      await api('/properties/' + id, { method: 'DELETE' });
      router.replace('/profile');
    } catch (e) { setError(errorMessage(e)); setBusy(false); }
  };

  const actionCls = 'rounded-xl border border-neutral-200 px-4 py-2.5 text-sm font-medium disabled:opacity-60';

  return (
    <main className="mx-auto max-w-2xl pb-28">
      <div className="relative">
        <Gallery images={images} alt={property.title} />
        <button onClick={() => router.back()} aria-label={t('back')}
          className="absolute left-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 shadow">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
        </button>
        <button onClick={toggleSave} aria-label={isSaved ? t('saved') : t('save')}
          className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 shadow">
          <svg width="20" height="20" viewBox="0 0 24 24" fill={isSaved ? '#F9C80E' : 'none'} stroke={isSaved ? '#D9AB00' : 'currentColor'} strokeWidth="2" strokeLinejoin="round">
            <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z" />
          </svg>
        </button>
      </div>

      <div className="space-y-4 px-5 pt-5">
        {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        {property.status === 'BANNED' && (
          <p className="rounded-2xl bg-red-50 p-4 text-sm text-red-800"><strong>{t('st_BANNED')}.</strong> {property.banReason}</p>
        )}

        {canManage && (property.status !== 'BANNED' || user?.role === 'ADMIN') && (
          <div className="flex flex-wrap gap-2">
            <Link href={`/owner/properties/${property.id}/edit`} className={actionCls}>{t('editHouse')}</Link>
            {(property.status === 'AVAILABLE' || isRented) && (
              <button type="button" onClick={toggleRented} disabled={busy} className={actionCls}>
                {isRented ? t('markAvailable') : t('markRented')}
              </button>
            )}
            <button type="button" onClick={deleteHouse} disabled={busy} className={actionCls + ' text-red-600'}>{t('deleteHouse')}</button>
          </div>
        )}

        {canManage && (property.status !== 'BANNED' || user?.role === 'ADMIN') && (
          <PhotoManager propertyId={property.id} images={images}
            onChange={(next) => setProperty({ ...property, images: next })} />
        )}

        <div>
          <h1 className="text-2xl font-bold">{property.title}</h1>
          {property.owner.verified && <span className="mr-2 mt-1 inline-block rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800">✓ {t('verifiedOwner')}</span>}
          {isFeatured(property) && <span className="mr-2 mt-1 inline-block rounded-full bg-taggi px-2.5 py-0.5 text-xs font-semibold text-black">★ {t('sponsored')}</span>}
          {canManage && isFeatured(property) && <p className="mt-1 text-xs text-neutral-500">{t('promotedUntil')} {new Date(property.featuredUntil!).toLocaleDateString('en-GB')}</p>}
          {isRented && <span className="mt-1 inline-block rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">{t('rented')}</span>}
          <p className="mt-1 text-xl font-semibold">{tsh(property.rent)} <span className="text-sm font-normal text-neutral-500">{t(property.rentPeriod === 'NIGHTLY' ? 'perNight' : 'perMonth')}</span></p>
          <p className="mt-1 text-sm text-neutral-500">{t(property.type)} · {t('rooms')} {property.rooms} · {t('bathrooms')} {property.bathrooms} · {property.area}, {property.city}</p>
        </div>

        {property.status === 'AVAILABLE' && <ShareButton property={property} />}

        <Utilities property={property} />

        <div>
          <h2 className="mb-1 font-semibold">{t('description')}</h2>
          <p className="whitespace-pre-line text-sm leading-relaxed text-neutral-700">{property.description}</p>
        </div>

        <div>
          <h2 className="mb-2 font-semibold">{t('mapTitle')}, {property.area}</h2>
          <PropertyMap items={[property]} height={220} />
          <a className="mt-2 inline-block text-sm text-neutral-600 underline" target="_blank" rel="noreferrer"
            href={`https://www.google.com/maps/search/?api=1&query=${property.lat},${property.lng}`}>
            Google Maps ↗
          </a>
        </div>
        {!isOwn && (
          <Link href={`/messages/${property.owner.id}?house=${property.id}`} className={btnGhost + ' block'}>{t('messageOwner')}</Link>
        )}
        {!isOwn && <ReportButton propertyId={property.id} onNeedLogin={user ? undefined : needLogin} />}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-neutral-100 bg-white p-4">
        <div className="mx-auto max-w-2xl">
          {isOwn ? (
            <p className="py-3 text-center text-sm text-neutral-500">{t('yourHouse')}</p>
          ) : property.status !== 'AVAILABLE' && !isRented ? (
            <p className="py-3 text-center text-sm text-neutral-500">{t(('st_' + property.status) as Key)}</p>
          ) : isRented ? (
            <p className="py-3 text-center text-sm text-neutral-500">{t('rented')}</p>
          ) : (
            <div className="flex gap-2 [&>button]:text-sm">
              <button className={btnGhost} onClick={() => (user ? setSheet(true) : needLogin())}>{t('contactOwner')}</button>
              <button className={btnPrimary} onClick={() => (user ? setBooking(true) : needLogin())}>{t('requestBooking')}</button>
            </div>
          )}
        </div>
      </div>

      {booking && <BookingSheet propertyId={property.id} nightly={property.rentPeriod === 'NIGHTLY'} onClose={() => setBooking(false)} />}
      {sheet && <ContactSheet propertyId={property.id} title={property.title} ownerPhone={property.owner.phone} onClose={() => setSheet(false)} />}
    </main>
  );
}
