'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { useLang } from '@/lib/i18n';
import { api } from '@/lib/api';
import { useUnreadNotifications } from '@/lib/requests';

const icons = {
  home: 'M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V10.5Z',
  add: 'M12 5v14M5 12h14',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-8 9a8 8 0 0 1 16 0',
  inbox: 'M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Zm0 2 8 6 8-6',
  admin: 'M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Z',
};

function Icon({ d }: { d: string }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

export default function BottomNav() {
  const pathname = usePathname();
  const { user } = useAuth();
  const { t } = useLang();
  const [unread, setUnread] = useState(0);
  const alerts = useUnreadNotifications();

  useEffect(() => {
    if (!user) return setUnread(0);
    const check = () => api<{ count: number }>('/messages/unread').then((r) => setUnread(r.count)).catch(() => {});
    check();
    const timer = setInterval(() => { if (!document.hidden) check(); }, 20000);
    return () => clearInterval(timer);
  }, [user, pathname]);

  const hidden = pathname.startsWith('/properties/') || pathname === '/login' || pathname === '/register' || pathname.startsWith('/messages/');
  if (hidden) return null;

  const items = [
    { href: '/', label: t('home'), icon: icons.home },
    ...(user && (user.role === 'OWNER' || user.role === 'ADMIN')
      ? [
          { href: '/owner/properties/new', label: t('addHouse'), icon: icons.add },
        ]
      : []),
    ...(user ? [{ href: '/messages', label: t('inbox'), icon: icons.inbox }] : []),
    ...(user && user.role === 'ADMIN' ? [{ href: '/admin', label: t('admin'), icon: icons.admin }] : []),
    user
      ? { href: '/profile', label: t('profile'), icon: icons.user }
      : { href: '/login', label: t('login'), icon: icons.user },
  ];

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-black/5 bg-white/80 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl">
      <div className="mx-auto flex max-w-xl justify-around">
        {items.map((it) => {
          const active = it.href === '/' ? pathname === '/' : pathname.startsWith(it.href);
          const badge = it.href === '/messages' ? unread : it.href === '/profile' ? alerts : 0;
          return (
            <Link
              key={it.href}
              href={it.href}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium ${active ? 'text-black' : 'text-neutral-400'}`}
            >
              <span className={`relative rounded-full px-4 py-1 ${active ? 'pop bg-taggi' : ''}`}>
                <Icon d={it.icon} />
                {badge > 0 && (
                  <span className="absolute -top-1 right-1 rounded-full bg-red-600 px-1.5 text-[10px] text-white">{badge > 99 ? '99+' : badge}</span>
                )}
              </span>
              {it.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
