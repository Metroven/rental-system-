'use client';
import { tsh } from '@/lib/format';
import { useLang } from '@/lib/i18n';
import { PropertyDetail } from '@/lib/types';
import { btnGhost } from '@/lib/ui';

export default function ShareButton({ property: p }: { property: PropertyDetail }) {
  const { t } = useLang();
  const share = () => {
    const link = `${window.location.origin}/properties/${p.id}`;
    const text = `${p.title}\n${tsh(p.rent)} ${t(p.rentPeriod === 'NIGHTLY' ? 'perNight' : 'perMonth')} · ${p.area}, ${p.city}\n${link}`;
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
  };
  return <button type="button" onClick={share} className={btnGhost + ' block w-full'}>{t('shareWhatsapp')}</button>;
}
