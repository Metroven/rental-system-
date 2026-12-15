import { Prisma, PrismaClient } from '@prisma/client';

// Send money amounts to the frontend as numbers (e.g. 100000) instead of strings ("100000").
// Safe here because rent values stay far below the precision limit of a JS number.
(Prisma.Decimal.prototype as unknown as { toJSON: () => number }).toJSON = function (this: Prisma.Decimal) {
  return this.toNumber();
};

export const prisma = new PrismaClient();
