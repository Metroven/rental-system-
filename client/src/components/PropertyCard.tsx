'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { CardProperty } from '@/lib/types';
import { isFeatured, tsh } from '@/lib/format';
import { useLang } from '@/lib/i18n';
import { enhanced } from '@/lib/image';

export default function PropertyCard({ p }: { p: CardProperty }) {
  const { t } = useLang();
  const img = p.images[0]?.url;
  const imgRef = useRef<HTMLImageElement>(null);
  const [ready, setReady] = useState(false);
  // A photo already in the cache may finish before React starts listening.
  useEffect(() => { if (imgRef.current?.complete) setReady(true); }, []);
  const badge = p.status === 'PENDING' ? t('pending') : p.status === 'RENTED' ? t('rented')
    : p.status === 'BANNED' ? t('st_BANNED') : p.status === 'HIDDEN' ? t('st_HIDDEN') : null;
  return (
    <Link href={`/properties/${p.id}`}
      className="group block overflow-hidden rounded-3xl bg-white shadow-[0_2px_16px_rgba(0,0,0,0.06)] transition duration-300 active:scale-[0.98] hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(0,0,0,0.10)]">
      <div className="relative aspect-[4/3] overflow-hidden bg-neutral-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {img && <img src={enhanced(img, 800)} alt={p.title} loading="lazy" ref={imgRef} onLoad={() => setReady(true)} onError={() => setReady(true)}
          className={`h-full w-full object-cover transition duration-700 group-hover:scale-[1.03] ${ready ? 'opacity-100' : 'opacity-0'}`} />}
        {badge && <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-medium backdrop-blur">{badge}</span>}
        {isFeatured(p) && <span className="absolute bottom-3 left-3 rounded-full bg-taggi px-3 py-1 text-xs font-semibold text-black">★ {t('sponsored')}</span>}
        {p.rentPeriod === 'NIGHTLY' && <span className="absolute right-3 top-3 rounded-full bg-black/70 px-3 py-1 text-xs font-medium text-white">{t('shortStay')}</span>}
      </div>
      <div className="p-4">
        <p className="truncate font-semibold">{p.owner?.verified && <span title={t('verifiedOwner')} aria-label={t('verifiedOwner')} className="mr-1 text-green-600">✓</span>}{p.title}</p>
        <p className="truncate text-sm text-neutral-500">{t(p.type)} · {p.area}, {p.city}</p>
        <p className="mt-2 text-lg font-semibold">{tsh(p.rent)} <span className="text-sm font-normal text-neutral-500">{t(p.rentPeriod === 'NIGHTLY' ? 'perNight' : 'perMonth')}</span></p>
      </div>
    </Link>
  );
}
