import { env } from '../config/env';

export const smsReady = () => Boolean(env.BEEM_API_KEY && env.BEEM_SECRET_KEY && env.BEEM_SENDER_ID);

/** Sends one SMS through Beem (beem.africa). */
export async function sendSms(phone: string, message: string): Promise<boolean> {
  const res = await fetch('https://apisms.beem.africa/v1/send', {
    method: 'POST',
    headers: {
      Authorization: 'Basic ' + Buffer.from(`${env.BEEM_API_KEY}:${env.BEEM_SECRET_KEY}`).toString('base64'),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      source_addr: env.BEEM_SENDER_ID, schedule_time: '', encoding: 0, message,
      recipients: [{ recipient_id: 1, dest_addr: phone }],
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) console.error('SMS failed with status', res.status);
  return res.ok;
}
