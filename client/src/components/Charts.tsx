'use client';
import { useState } from 'react';

// Small CSS-only charts, so no chart library is needed.
// Slot order of a colour-blind-checked palette. Always use them in this order.
export const BLUE = '#257de0';
export const ORANGE = '#f47230';
export const AQUA = '#00b894';
export const YELLOW = '#f2a600';

export function ChartCard({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-4">
      <h2 className="font-semibold">{title}</h2>
      {hint && <p className="text-xs text-neutral-500">{hint}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

export function lastMonths(count: number, lang: string) {
  const [year, month] = new Date().toLocaleDateString('en-CA').split('-').map(Number);
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(year, month - count + i, 1);
    return {
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: d.toLocaleDateString(lang === 'sw' ? 'sw-TZ' : 'en-GB', { month: 'short' }),
    };
  });
}

/** One column per month. Tap or hover a column to read its value. */
export function ColumnChart({ data, format = String }: { data: { label: string; value: number }[]; format?: (n: number) => string }) {
  const [picked, setPicked] = useState(data.length - 1);
  const max = Math.max(...data.map((d) => d.value), 1);
  const current = data[picked] ?? data[data.length - 1];
  return (
    <div>
      <p className="text-xl font-bold" aria-live="polite">
        {format(current.value)} <span className="text-xs font-normal text-neutral-500">{current.label}</span>
      </p>
      <div className="mt-2 flex h-32 items-end gap-0.5 border-b border-neutral-200">
        {data.map((d, i) => (
          <button key={d.label} type="button" onClick={() => setPicked(i)} onMouseEnter={() => setPicked(i)} onFocus={() => setPicked(i)}
            aria-label={`${d.label}: ${format(d.value)}`} className="flex h-full flex-1 items-end justify-center">
            <span className={`w-full max-w-6 rounded-t ${i === picked ? '' : 'opacity-50'}`}
              style={{ height: d.value ? `${Math.max((d.value / max) * 100, 3)}%` : 0, background: BLUE }} />
          </button>
        ))}
      </div>
      <div className="mt-1 flex gap-0.5 text-center text-xs text-neutral-500">
        {data.map((d) => <span key={d.label} className="flex-1">{d.label}</span>)}
      </div>
    </div>
  );
}

/** One bar split into parts, with every value written in the legend. */
export function SplitBar({ parts, format = String }: { parts: { label: string; value: number; color: string }[]; format?: (n: number) => string }) {
  const total = parts.reduce((sum, p) => sum + p.value, 0);
  return (
    <div>
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-neutral-100" aria-hidden="true">
        {parts.filter((p) => p.value > 0).map((p) => (
          <span key={p.label} style={{ flexGrow: p.value / total, flexBasis: 0, minWidth: 4, background: p.color }} />
        ))}
      </div>
      <ul className="mt-3 space-y-1.5 text-sm">
        {parts.map((p) => (
          <li key={p.label} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: p.color }} aria-hidden="true" />
            <span className="flex-1 text-neutral-600">{p.label}</span>
            <span className="font-semibold">{format(p.value)}</span>
            <span className="w-10 text-right text-xs text-neutral-400">{total ? Math.round((p.value / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Ranked horizontal bars, for comparing places or types. */
export function BarList({ items }: { items: { label: string; value: number }[] }) {
  const sorted = [...items].sort((a, b) => b.value - a.value);
  const max = Math.max(...sorted.map((i) => i.value), 1);
  return (
    <ul className="space-y-2 text-sm">
      {sorted.map((i) => (
        <li key={i.label}>
          <div className="flex justify-between gap-2"><span className="truncate text-neutral-600">{i.label}</span><span className="font-semibold">{i.value}</span></div>
          <div className="mt-1 h-2"><div className="h-full rounded-r" style={{ width: `${(i.value / max) * 100}%`, background: BLUE }} /></div>
        </li>
      ))}
    </ul>
  );
}
