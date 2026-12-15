'use client';
import Link from 'next/link';
import { CardProperty } from '@/lib/types';
import { tsh } from '@/lib/format';
import { useLang } from '@/lib/i18n';

export default function PropertyCard({ p }: { p: CardProperty }) {
  const { t } = useLang();
  const img = p.images[0]?.url;
  return (
    <Link
      href={`/properties/${p.id}`}
      className="flex gap-3 rounded-2xl border border-neutral-100 bg-white p-2.5 shadow-sm transition hover:shadow-md"
    >
      <div className="h-[84px] w-[84px] shrink-0 overflow-hidden rounded-xl bg-neutral-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {img && <img src={img} alt={p.title} className="h-full w-full object-cover" />}
      </div>
      <div className="min-w-0 flex-1 py-0.5">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate font-semibold">{t(p.type)}</p>
          {p.status === 'PENDING' && <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-[10px]">{t('pending')}</span>}
          {p.status === 'RENTED' && <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-[10px]">{t('rented')}</span>}
        </div>
        <p className="truncate text-sm text-neutral-500">{p.area}, {p.city}</p>
        <p className="mt-1.5 font-bold">{tsh(p.rent)}</p>
      </div>
    </Link>
  );
}
