'use client';
import { ReactNode, useEffect, useRef } from 'react';

// One observer is shared by everything that fades in, which keeps memory use low.
let observer: IntersectionObserver | null = null;
function watcher() {
  observer ??= new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('is-in');
      observer?.unobserve(e.target); // animate once, then forget it
    }
  }, { rootMargin: '0px 0px -8% 0px' });
  return observer;
}

/** Lifts its content into view when it is first scrolled to. */
export default function Reveal({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!('IntersectionObserver' in window)) { el.classList.add('is-in'); return; }
    watcher().observe(el);
    return () => observer?.unobserve(el);
  }, []);
  return <div ref={ref} className="reveal" style={{ transitionDelay: `${delay}ms` }}>{children}</div>;
}
