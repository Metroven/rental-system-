'use client';
import { Key, useLang } from '@/lib/i18n';
import { PropertyDetail } from '@/lib/types';

/** Says how water and electricity are paid for. */
export default function Utilities({ property: p }: { property: PropertyDetail }) {
  const { t } = useLang();
  if (p.rentPeriod === 'NIGHTLY' || (!p.water && !p.electricity)) return null;

  const rows: [string, string | null][] = [
    [t('water'), p.water ? t(('water_' + p.water) as Key) : null],
    [t('electricity'), p.electricity ? t(('power_' + p.electricity) as Key) : null],
  ];

  return (
    <div>
      <h2 className="mb-2 font-semibold">{t('utilities')}</h2>
      <dl className="rounded-2xl bg-white p-4 text-sm">
        {rows.filter(([, v]) => v).map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 py-1">
            <dt className="text-neutral-500">{label}</dt>
            <dd className="text-right font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
