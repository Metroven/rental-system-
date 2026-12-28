'use client';
import { useEffect, useRef, useState } from 'react';
import { useLang } from '@/lib/i18n';
import { enhanced, sized } from '@/lib/image';

interface Props { images: { id: string; url: string }[]; alt: string }

/** Horizontal strip that snaps one photo at a time (swipe on phones, arrows on desktop). */
function Slider({ images, alt, index, onIndex, fit, width, onOpen }: Props & {
  index: number; onIndex: (i: number) => void; fit: 'object-cover' | 'object-contain'; width: number; onOpen?: () => void;
}) {
  const { t } = useLang();
  const ref = useRef<HTMLDivElement>(null);

  // Follow the index when it changes from an arrow or thumbnail.
  useEffect(() => {
    const el = ref.current;
    if (el && Math.round(el.scrollLeft / el.clientWidth) !== index) el.scrollTo({ left: index * el.clientWidth });
  }, [index]);

  const go = (i: number) => ref.current?.scrollTo({ left: i * ref.current.clientWidth, behavior: 'smooth' });
  const arrow = 'absolute top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-2xl text-black shadow sm:flex';

  return (
    <div className="relative h-full w-full">
      <div ref={ref} className="flex h-full w-full snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]"
        onScroll={(e) => {
          const el = e.currentTarget;
          const i = Math.round(el.scrollLeft / el.clientWidth);
          // Only report once the photo has settled, so smooth scrolling is not interrupted.
          if (i !== index && Math.abs(el.scrollLeft - i * el.clientWidth) < 2) onIndex(i);
        }}>
        {images.map((im, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={im.id} src={enhanced(im.url, width)} alt={alt} onClick={onOpen} loading={i === 0 ? 'eager' : 'lazy'}
            className={`h-full w-full shrink-0 snap-center ${fit}`} />
        ))}
      </div>
      {index > 0 && <button type="button" onClick={() => go(index - 1)} aria-label={t('previous')} className={arrow + ' left-3'}>‹</button>}
      {index < images.length - 1 && <button type="button" onClick={() => go(index + 1)} aria-label={t('next')} className={arrow + ' right-3'}>›</button>}
    </div>
  );
}

export default function Gallery({ images, alt }: Props) {
  const { t } = useLang();
  const [index, setIndex] = useState(0);
  const [full, setFull] = useState(false);
  const active = Math.min(index, Math.max(images.length - 1, 0));

  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setFull(false); };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [full]);

  const counter = images.length > 1 && (
    <span className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-black/60 px-2.5 py-1 text-xs text-white">
      {active + 1} / {images.length}
    </span>
  );

  return (
    <>
      <div className="relative aspect-[4/3] bg-neutral-100">
        <Slider images={images} alt={alt} index={active} onIndex={setIndex} fit="object-cover" width={1200} onOpen={() => setFull(true)} />
        {counter}
      </div>

      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto px-4 pt-3">
          {images.map((im, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={im.id} src={sized(im.url, 150)} alt="" loading="lazy" onClick={() => setIndex(i)}
              className={`h-14 w-14 shrink-0 cursor-pointer rounded-lg object-cover ${i === active ? 'ring-2 ring-taggi' : 'opacity-70'}`} />
          ))}
        </div>
      )}

      {full && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black">
          <Slider images={images} alt={alt} index={active} onIndex={setIndex} fit="object-contain" width={1600} />
          {counter}
          <button type="button" onClick={() => setFull(false)} aria-label={t('close')}
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-2xl">×</button>
        </div>
      )}
    </>
  );
}
