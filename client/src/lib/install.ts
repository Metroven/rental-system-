'use client';

/** The browser's own install dialog (Android Chrome and similar). It must be caught early. */
export interface InstallEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const NEVER = 'install-never';
const LATER = 'install-later';
const LOGIN = 'install-login'; // when the person last logged in
const WAIT = 3 * 60 * 1000; // ask three minutes after that

let saved: InstallEvent | null = null;
const listeners = new Set<() => void>();

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    saved = e as InstallEvent;
    listeners.forEach((f) => f());
  });
  window.addEventListener('appinstalled', () => {
    neverAsk();
    listeners.forEach((f) => f());
  });
}

export const installEvent = () => saved;
export const clearInstallEvent = () => { saved = null; };
export const onInstallChange = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

// Storage can be blocked (private browsing), so every access is guarded.
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } };

export function neverAsk() { write(NEVER, '1'); }
export function askLater() { write(LATER, '1'); } // stays quiet until the next login
export function markLogin() { write(LOGIN, String(Date.now())); write(LATER, ''); }
export function markLogout() { write(LOGIN, ''); }
/** Milliseconds left before it is time to ask, or null if nobody has logged in since this was added. */
export function waitLeft() {
  const at = Number(read(LOGIN));
  return at ? Math.max(at + WAIT - Date.now(), 0) : null;
}
export function shouldAsk() {
  const installed = window.matchMedia('(display-mode: standalone)').matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  // iPads report themselves as Macs, but Macs have no touch screen.
  const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
    || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  return mobile && !installed && !read(NEVER) && !read(LATER);
}

export const isIos = () => /iPhone|iPad|iPod|Macintosh/i.test(navigator.userAgent);
