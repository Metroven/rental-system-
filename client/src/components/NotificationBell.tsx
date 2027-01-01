'use client';
import Link from 'next/link';
import { useAuth } from '@/lib/auth';
import { useLang } from '@/lib/i18n';
import { useUnreadNotifications } from '@/lib/requests';

export default function NotificationBell() {
  const { user } = useAuth();
  const { t } = useLang();
  const count = useUnreadNotifications();
  if (!user) return null;
  return (
    <Link href="/notifications" aria-label={count ? `${t('notifications')}: ${count}` : t('notifications')}
      className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7Zm4 11a2 2 0 0 0 4 0" />
      </svg>
      {count > 0 && <span className="absolute -right-1 -top-1 rounded-full bg-red-600 px-1.5 text-[10px] font-semibold text-white">{count > 99 ? '99+' : count}</span>}
    </Link>
  );
}
