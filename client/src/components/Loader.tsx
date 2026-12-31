'use client';
import { useLang } from '@/lib/i18n';

/** A little house that draws itself while something loads. */
export default function Loader() {
  const { t } = useLang();
  return (
    <span role="status" className="flex flex-col items-center justify-center gap-2 py-8">
      <svg width="52" height="52" viewBox="0 0 24 24" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V10.5Z" className="stroke-neutral-200" />
        <path d="M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V10.5Z" pathLength={100} className="draw stroke-taggi" />
      </svg>
      <span className="text-sm text-neutral-400">{t('loading')}</span>
    </span>
  );
}

/** Small spinner for buttons that are working. */
export function Spinner() {
  const { t } = useLang();
  return <span role="status" aria-label={t('loading')} className="inline-block h-5 w-5 rounded-full border-2 border-current border-t-transparent align-middle motion-safe:animate-spin" />;
}
