import { z } from 'zod';

/** Stores phone numbers as digits only, in international form (0712345678 -> 255712345678). */
export function normalizePhone(input: string): string {
  const digits = input.replace(/[^0-9]/g, '');
  if (digits.length === 10 && digits.startsWith('0')) return '255' + digits.slice(1);
  if (digits.length === 9) return '255' + digits;
  return digits;
}

export const phoneSchema = z
  .string()
  .trim()
  .transform(normalizePhone)
  .refine((p) => /^[0-9]{11,15}$/.test(p), 'Enter a valid phone number, e.g. 0712 345 678');
