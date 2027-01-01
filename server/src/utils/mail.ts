import { env } from '../config/env';
import { prisma } from '../config/prisma';

export const emailReady = () => Boolean(env.RESEND_API_KEY && env.MAIL_FROM);

export async function sendEmail(to: string, subject: string, text: string): Promise<boolean> {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.MAIL_FROM, to, subject, text }),
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) console.error('Email failed with status', res.status);
  return res.ok;
}

/**
 * Emails a user a short alert. Does nothing until RESEND_API_KEY and MAIL_FROM are set.
 * It never throws, so a mail problem cannot break the request that triggered it.
 */
export async function emailUser(userId: string, subject: string, path: string): Promise<void> {
  if (!emailReady()) return;
  try {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
    if (!user) return;
    const site = env.CLIENT_URL.split(',')[0].trim().replace(/\/$/, '');
    await sendEmail(user.email, subject, `${subject}\n\n${site}${path}`);
  } catch (err) {
    console.error('Email alert failed', err);
  }
}
