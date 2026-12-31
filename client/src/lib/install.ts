'use client';

/** The browser's own install dialog (Android Chrome and similar). It must be caught early. */
export interface InstallEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const NEVER = 'install-never';
const LATER = 'install-later';
const DAY = 24 * 60 * 60 * 1000;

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
export function askLater() { write(LATER, String(Date.now() + DAY)); }
/** A fresh login asks again, unless the person chose "do not show again". */
export function forgetLater() { try { localStorage.removeItem(LATER); } catch { /* ignore */ } }

export function shouldAsk() {
  const installed = window.matchMedia('(display-mode: standalone)').matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  // iPads report themselves as Macs, but Macs have no touch screen.
  const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
    || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  return mobile && !installed && !read(NEVER) && Date.now() > Number(read(LATER) ?? 0);
}

export const isIos = () => /iPhone|iPad|iPod|Macintosh/i.test(navigator.userAgent);
