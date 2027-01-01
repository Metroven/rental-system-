import { z } from 'zod';

// Passwords that attackers try first, including the one printed in this project's seed file.
const COMMON = new Set([
  'password', 'password1', 'password123', 'password123!', '12345678', '123456789', '1234567890',
  'qwertyui', 'qwerty123', '11111111', '00000000', 'iloveyou', 'tanzania', 'tanzania1', 'dalali123',
]);

export const newPassword = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72)
  .refine((p) => !COMMON.has(p.toLowerCase()), 'That password is too easy to guess');
