import { Request } from 'express';
import { prisma } from '../config/prisma';
import { AppError } from './AppError';

/** Loads a property and makes sure the current user owns it (or is an admin). */
export async function getOwnedProperty(req: Request, id: string) {
  const property = await prisma.property.findUnique({ where: { id } });
  if (!property) throw new AppError(404, 'House not found');
  if (req.user!.role !== 'ADMIN' && property.ownerId !== req.user!.id) {
    throw new AppError(403, 'This house belongs to another owner');
  }
  return property;
}
