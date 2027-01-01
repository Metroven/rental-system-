'use client';
import Link from 'next/link';
import NotificationBell from '@/components/NotificationBell';
import { useLang } from '@/lib/i18n';

export function Logo() {
  return <span className="text-2xl font-extrabold tracking-wide text-taggi">DALALI <span className="text-base font-semibold text-[#1d1d1f]">RENTALS</span></span>;
}

export function LangToggle() {
  const { lang, setLang } = useLang();
  return (
    <div className="flex overflow-hidden rounded-full border border-neutral-200 text-xs font-semibold">
      {(['sw', 'en'] as const).map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          className={`px-3 py-1.5 ${lang === l ? 'bg-taggi text-black' : 'bg-white text-neutral-500'}`}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

export default function AppHeader() {
  return (
    <header className="flex items-center justify-between">
      <Link href="/"><Logo /></Link>
      <div className="flex items-center gap-2">
        <NotificationBell />
        <LangToggle />
      </div>
    </header>
  );
}
