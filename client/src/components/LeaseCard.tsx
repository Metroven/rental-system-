'use client';
import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { api, errorMessage } from '@/lib/api';
import { tsh } from '@/lib/format';
import { amountOwed, dueMonths, paidFor, today, unpaidMonths } from '@/lib/rent';
import RemindButton from '@/components/RemindButton';
import { Key, useLang } from '@/lib/i18n';
import { LeaseItem, Payment } from '@/lib/types';
import { btnGhost, btnPrimary, inputCls } from '@/lib/ui';

const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { timeZone: 'UTC' });
export default function LeaseCard({ lease, canManage, onChange }: { lease: LeaseItem; canManage: boolean; onChange: () => Promise<void> }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [receipt, setReceipt] = useState<Payment | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const rent = Number(lease.monthlyRent);
  const months = dueMonths(lease);
  const paid = (month: string) => paidFor(lease, month);
  const owed = amountOwed(lease);
  const [form, setForm] = useState({ month: today().slice(0, 7), amount: String(rent), method: 'MOBILE', paidOn: today(), note: '' });

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true); setError('');
    try { await action(); await onChange(); }
    catch (e) { setError(errorMessage(e)); }
    finally { setBusy(false); }
  };
  const agreed = lease.status === 'ACTIVE' || lease.status === 'ENDED';
  const record = (e: FormEvent) => {
    e.preventDefault();
    run(() => api(`/leases/${lease.id}/payments`, { body: { ...form, note: form.note.trim() || undefined } }));
  };

  return (
    <article className="rounded-3xl bg-white p-4 shadow-[0_2px_16px_rgba(0,0,0,0.06)]">
      <Link href={`/properties/${lease.property.id}`} className="block truncate font-semibold underline">{lease.property.title}</Link>
      <p className="text-sm text-neutral-500">{lease.property.area}, {lease.property.city}</p>
      <p className="text-sm text-neutral-500">{lease.tenant.name}{lease.tenant.phone ? ` · +${lease.tenant.phone}` : ''}</p>
      <p className="text-sm text-neutral-500">{day(lease.startDate)} – {day(lease.endDate)} · {tsh(rent)} {t('perMonth')}{lease.status === 'ENDED' ? ` · ${t('ended')}` : ''}</p>
      {agreed ? (
        <>
          <p className={`mt-2 font-semibold ${owed > 0 ? 'text-red-600' : 'text-green-700'}`}>{owed > 0 ? `${t('owed')}: ${tsh(owed)}` : t('allPaid')}</p>
          {owed > 0 && <p className="text-sm text-red-600">{t('unpaidMonths')}: {unpaidMonths(lease).join(', ')}</p>}
          {canManage && owed > 0 && <div className="my-2"><RemindButton lease={lease} /></div>}
        </>
      ) : (
        <div className="my-2 rounded-2xl bg-amber-50 p-3 text-sm text-amber-900">
          <p className="font-semibold">{t(lease.status === 'DECLINED' ? 'leaseDeclined' : canManage ? 'leaseWaiting' : 'leaseToReview')}</p>
          <div className="mt-2 flex gap-2">
            {canManage ? (
              <button type="button" disabled={busy} className={btnGhost}
                onClick={() => window.confirm(t('confirmAction')) && run(() => api(`/leases/${lease.id}/end`, { method: 'PATCH' }))}>{t('removeLease')}</button>
            ) : lease.status === 'PENDING' && (
              <>
                <button type="button" disabled={busy} className={btnPrimary}
                  onClick={() => window.confirm(t('confirmAction')) && run(() => api(`/leases/${lease.id}/respond`, { body: { accept: true } }))}>{t('acceptLease')}</button>
                <button type="button" disabled={busy} className={btnGhost}
                  onClick={() => window.confirm(t('confirmAction')) && run(() => api(`/leases/${lease.id}/respond`, { body: { accept: false } }))}>{t('declineLease')}</button>
              </>
            )}
          </div>
          {error && <p className="mt-2 text-red-600">{error}</p>}
        </div>
      )}
      <div className="mt-1 flex gap-4 text-sm">
        {agreed && <button onClick={() => setOpen(!open)} aria-expanded={open} className="underline">{t('payments')}</button>}
        <Link href={`/messages/${canManage ? lease.tenant.id : lease.property.ownerId}?house=${lease.property.id}`} className="underline">{t('chatSend')}</Link>
      </div>

      {open && (
        <div className="mt-3 space-y-3">
          {months.map((m) => (
            <div key={m} className="rounded-2xl bg-neutral-50 p-3 text-sm">
              <div className="flex justify-between gap-2">
                <span className="font-medium">{m}</span>
                <span className={paid(m) >= rent ? 'text-green-700' : 'text-red-600'}>
                  {t(paid(m) >= rent ? 'paid' : paid(m) > 0 ? 'partPaid' : 'unpaid')}
                </span>
              </div>
            </div>
          ))}
          {lease.payments.map((p) => (
            <div key={p.id} className="flex items-center justify-between gap-2 border-t border-black/5 pt-2 text-sm">
              <span>{p.month} · {tsh(p.amount)} · {day(p.paidOn)}</span>
              <span className="flex shrink-0 gap-3">
                <button onClick={() => setReceipt(p)} className="underline">{t('receipt')}</button>
                {canManage && (
                  <button disabled={busy} aria-label={t('deletePayment')} className="text-red-600"
                    onClick={() => window.confirm(t('confirmAction')) && run(() => api(`/leases/${lease.id}/payments/${p.id}`, { method: 'DELETE' }))}>×</button>
                )}
              </span>
            </div>
          ))}

          {canManage && (
            <form onSubmit={record} className="grid grid-cols-2 gap-2 border-t border-black/5 pt-3">
              <label className="text-xs text-neutral-500">{t('forMonth')}
                <input type="month" required value={form.month} onChange={(e) => setForm({ ...form, month: e.target.value })} className={inputCls} />
              </label>
              <label className="text-xs text-neutral-500">{t('amount')}
                <input type="number" min={1} required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className={inputCls} />
              </label>
              <label className="text-xs text-neutral-500">{t('method')}
                <select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })} className={inputCls}>
                  {['MOBILE', 'CASH', 'BANK'].map((x) => <option key={x} value={x}>{t(('pm_' + x) as Key)}</option>)}
                </select>
              </label>
              <label className="text-xs text-neutral-500">{t('paidOn')}
                <input type="date" required max={today()} value={form.paidOn} onChange={(e) => setForm({ ...form, paidOn: e.target.value })} className={inputCls} />
              </label>
              <input value={form.note} maxLength={200} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder={t('note')} className={inputCls + ' col-span-2'} />
              <button className={btnPrimary + ' col-span-2'} disabled={busy}>{t('recordPayment')}</button>
              {lease.status === 'ACTIVE' && (
                <button type="button" disabled={busy} className={btnGhost + ' col-span-2'}
                  onClick={() => window.confirm(t('confirmAction')) && run(() => api(`/leases/${lease.id}/end`, { method: 'PATCH' }))}>{t('endLease')}</button>
              )}
            </form>
          )}
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
      )}

      {receipt && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-5">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6">
            <div className="print-area space-y-1 text-sm">
              <h2 className="mb-3 text-xl font-bold">Dalali Rentals · {t('receipt')}</h2>
              <p>{lease.property.title}, {lease.property.area}, {lease.property.city}</p>
              <p>{t('owner')}: {lease.property.owner.name}</p>
              <p>{t('roleClient')}: {lease.tenant.name}</p>
              <p>{t('forMonth')}: {receipt.month}</p>
              <p>{t('amount')}: <strong>{tsh(receipt.amount)}</strong></p>
              <p>{t('method')}: {t(('pm_' + receipt.method) as Key)}</p>
              <p>{t('paidOn')}: {day(receipt.paidOn)}</p>
              {receipt.note && <p>{receipt.note}</p>}
              <p className="pt-2 text-xs text-neutral-400">No. {receipt.id.slice(0, 8).toUpperCase()}</p>
            </div>
            <div className="mt-5 flex gap-2">
              <button onClick={() => window.print()} className={btnPrimary}>{t('print')}</button>
              <button onClick={() => setReceipt(null)} className={btnGhost}>{t('close')}</button>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
