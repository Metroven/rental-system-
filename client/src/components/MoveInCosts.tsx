'use client';
import { tsh } from '@/lib/format';
import { Key, useLang } from '@/lib/i18n';
import { hasMoveInInfo, moveInTotal } from '@/lib/movein';
import { PropertyDetail } from '@/lib/types';

export default function MoveInCosts({ property: p }: { property: PropertyDetail }) {
  const { t } = useLang();
  if (p.rentPeriod === 'NIGHTLY' || !hasMoveInInfo(p)) return null;

  const money = (v: PropertyDetail['deposit']) => (v === null || v === undefined ? null : Number(v) === 0 ? t('none') : tsh(v));
  const rows: [string, string | null][] = [
    [t('monthsUpfront'), p.monthsUpfront ? `${p.monthsUpfront} × ${tsh(p.rent)}` : null],
    [t('deposit'), money(p.deposit)],
    [t('agentFee'), money(p.agentFee)],
    [t('water'), p.water ? t(('water_' + p.water) as Key) : null],
    [t('electricity'), p.electricity ? t(('power_' + p.electricity) as Key) : null],
  ];
  const total = moveInTotal(p);

  return (
    <div>
      <h2 className="mb-2 font-semibold">{t('moveInCosts')}</h2>
      <dl className="rounded-2xl bg-white p-4 text-sm">
        {rows.filter(([, v]) => v).map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 py-1">
            <dt className="text-neutral-500">{label}</dt>
            <dd className="text-right font-medium">{value}</dd>
          </div>
        ))}
        {p.monthsUpfront ? (
          <div className="mt-2 flex justify-between gap-4 border-t border-neutral-100 pt-2 font-semibold">
            <dt>{t('moveInTotal')}</dt><dd>{tsh(total)}</dd>
          </div>
        ) : null}
      </dl>
    </div>
  );
}
