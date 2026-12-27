import { env } from '../config/env';
import { prisma } from '../config/prisma';

/**
 * Emails a user a short alert. Does nothing until RESEND_API_KEY and MAIL_FROM are set.
 * It never throws, so a mail problem cannot break the request that triggered it.
 */
export async function notify(userId: string, subject: string, path: string): Promise<void> {
  if (!env.RESEND_API_KEY || !env.MAIL_FROM) return;
  try {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
    if (!user) return;
    const site = env.CLIENT_URL.split(',')[0].trim().replace(/\/$/, '');
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: env.MAIL_FROM, to: user.email, subject, text: `${subject}\n\n${site}${path}` }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error('Email alert failed with status', res.status);
  } catch (err) {
    console.error('Email alert failed', err);
  }
}
