'use client';
import Link from 'next/link';
import { useLang } from '@/lib/i18n';
import { usePendingRequests } from '@/lib/requests';

/** Tells an owner that someone is waiting for an answer to a booking request. */
export default function BookingAlert() {
  const { t } = useLang();
  const count = usePendingRequests();
  if (!count) return null;
  return (
    <Link href="/bookings" role="status" className="drop mt-4 flex items-center justify-between gap-3 rounded-2xl bg-taggi p-4 text-sm text-black">
      <span>
        <span className="block font-semibold">{t('newRequests')}: {count}</span>
        <span className="block">{t('tapToAnswer')}</span>
      </span>
      <span aria-hidden="true" className="text-xl">›</span>
    </Link>
  );
}
