'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { api } from './api';
import { useAuth } from './auth';

const CHANGED = 'bookings-changed';
/** Call after answering a request, so that the alerts update at once. */
export const bookingsChanged = () => window.dispatchEvent(new Event(CHANGED));

const SEEN = 'notifications-seen';
export const notificationsSeen = () => window.dispatchEvent(new Event(SEEN));

/** Keeps a number from the server fresh while the app is open. */
function useCount(path: string, refreshOn: string, enabled: boolean) {
  const { user } = useAuth();
  const pathname = usePathname();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!enabled) return setCount(0);
    const check = () => api<{ count: number }>(path).then((r) => setCount(r.count ?? 0)).catch(() => {});
    check();
    const timer = setInterval(() => { if (!document.hidden) check(); }, 20000);
    const onShow = () => { if (!document.hidden) check(); }; // coming back to the app
    window.addEventListener(refreshOn, check);
    document.addEventListener('visibilitychange', onShow);
    return () => {
      clearInterval(timer);
      window.removeEventListener(refreshOn, check);
      document.removeEventListener('visibilitychange', onShow);
    };
  }, [path, refreshOn, enabled, user?.id, pathname]);

  return count;
}

/** How many booking requests are waiting for the logged-in owner's answer. */
export function usePendingRequests() {
  const { user } = useAuth();
  return useCount('/bookings/pending-count', CHANGED, user?.role === 'OWNER' || user?.role === 'ADMIN');
}

export function useUnreadNotifications() {
  const { user } = useAuth();
  return useCount('/notifications/unread', SEEN, Boolean(user));
}
