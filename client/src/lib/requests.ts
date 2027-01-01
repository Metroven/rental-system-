'use client';
import { createContext, createElement, ReactNode, useContext, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { api } from './api';
import { useAuth } from './auth';

const CHANGED = 'bookings-changed';
/** Call after answering a request, so that the alerts update at once. */
export const bookingsChanged = () => window.dispatchEvent(new Event(CHANGED));

const SEEN = 'notifications-seen';
export const notificationsSeen = () => window.dispatchEvent(new Event(SEEN));

interface Counts { messages: number; notifications: number; requests: number }
const NONE: Counts = { messages: 0, notifications: 0, requests: 0 };
const CountsContext = createContext<Counts>(NONE);

/**
 * One request keeps every red number fresh, however many parts of the screen show one.
 * It runs each minute, on moving between pages and on coming back to the app.
 */
export function CountsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const pathname = usePathname();
  const [counts, setCounts] = useState(NONE);

  useEffect(() => {
    if (!user) return setCounts(NONE);
    let current = true;
    const check = () => api<Counts>('/notifications/counts')
      .then((r) => { if (current) setCounts({ ...NONE, ...r }); }).catch(() => {});
    const ifShown = () => { if (!document.hidden) check(); };
    check();
    const timer = setInterval(ifShown, 60000);
    window.addEventListener(CHANGED, check);
    window.addEventListener(SEEN, check);
    document.addEventListener('visibilitychange', ifShown);
    return () => {
      current = false;
      clearInterval(timer);
      window.removeEventListener(CHANGED, check);
      window.removeEventListener(SEEN, check);
      document.removeEventListener('visibilitychange', ifShown);
    };
  }, [user?.id, pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  return createElement(CountsContext.Provider, { value: counts }, children);
}

export const useUnreadMessages = () => useContext(CountsContext).messages;
export const useUnreadNotifications = () => useContext(CountsContext).notifications;
/** How many booking requests are waiting for the logged-in owner's answer. */
export const usePendingRequests = () => useContext(CountsContext).requests;
