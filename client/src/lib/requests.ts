'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { api } from './api';
import { useAuth } from './auth';

const CHANGED = 'bookings-changed';
/** Call after answering a request, so that the alerts update at once. */
export const bookingsChanged = () => window.dispatchEvent(new Event(CHANGED));

/** How many booking requests are waiting for the logged-in owner's answer. */
export function usePendingRequests() {
  const { user } = useAuth();
  const pathname = usePathname();
  const [count, setCount] = useState(0);
  const isOwner = user?.role === 'OWNER' || user?.role === 'ADMIN';

  useEffect(() => {
    if (!isOwner) return setCount(0);
    const check = () => api<{ count: number }>('/bookings/pending-count').then((r) => setCount(r.count ?? 0)).catch(() => {});
    check();
    const timer = setInterval(() => { if (!document.hidden) check(); }, 20000);
    const onShow = () => { if (!document.hidden) check(); }; // coming back to the app
    window.addEventListener(CHANGED, check);
    document.addEventListener('visibilitychange', onShow);
    return () => {
      clearInterval(timer);
      window.removeEventListener(CHANGED, check);
      document.removeEventListener('visibilitychange', onShow);
    };
  }, [isOwner, user?.id, pathname]);

  return count;
}
