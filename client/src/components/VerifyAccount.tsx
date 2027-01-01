'use client';
import { useCallback, useEffect, useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { useLang } from '@/lib/i18n';
import { btnPrimary, inputCls } from '@/lib/ui';

type Channel = 'EMAIL' | 'PHONE';
interface Row { available: boolean; verified: boolean; value: string | null }
interface Status { email: Row; phone: Row }

/** Asks the user to confirm their email and phone, when the server is able to send codes. */
export default function VerifyAccount() {
  const { t } = useLang();
  const [status, setStatus] = useState<Status | null>(null);
  const load = useCallback(() => api<Status>('/auth/verify').then((s) => { if (s?.email && s?.phone) setStatus(s); }).catch(() => {}), []);
  useEffect(() => { load(); }, [load]);

  if (!status) return null;
  const pending = ([['EMAIL', status.email], ['PHONE', status.phone]] as const).filter(([, r]) => r.available && !r.verified);
  return <>{pending.map(([channel, row]) => <Step key={channel} channel={channel} value={row.value} done={load} />)}</>;
}

function Step({ channel, value, done }: { channel: Channel; value: string | null; done: () => void }) {
  const { t } = useLang();
  const [code, setCode] = useState('');
  const [phone, setPhone] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true); setError('');
    try { await action(); } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
  };
  const send = () => run(async () => { await api('/auth/verify/send', { body: { channel } }); setSent(true); });

  return (
    <div className="mt-4 space-y-2 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">
      <p className="font-semibold">{t(channel === 'EMAIL' ? 'verifyEmail' : 'verifyPhone')}</p>
      {!value ? (
        <>
          <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0712 345 678" className={inputCls} />
          <button type="button" disabled={busy || !phone.trim()} className={btnPrimary}
            onClick={() => run(async () => { await api('/users/me', { method: 'PUT', body: { phone } }); done(); })}>{t('savePhone')}</button>
        </>
      ) : (
        <>
          <p>{channel === 'PHONE' ? '+' : ''}{value}</p>
          {sent && (
            <>
              <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} placeholder={t('enterCode')} className={inputCls} />
              <button type="button" disabled={busy || code.length !== 6} className={btnPrimary}
                onClick={() => run(async () => { await api('/auth/verify/confirm', { body: { channel, code } }); done(); })}>{t('confirmCode')}</button>
            </>
          )}
          <button type="button" disabled={busy} onClick={send} className="underline">{t(sent ? 'sendAgain' : 'sendCode')}</button>
        </>
      )}
      {error && <p className="text-red-600">{error}</p>}
    </div>
  );
}
