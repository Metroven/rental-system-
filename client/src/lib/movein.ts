import { PropertyDetail } from '@/lib/types';

export const WATER = ['INCLUDED', 'SEPARATE', 'SHARED'] as const;
export const ELECTRICITY = ['INCLUDED', 'OWN_METER', 'SHARED'] as const;

/** Money needed before moving in: rent paid upfront, plus deposit and agent fee. */
export const moveInTotal = (p: PropertyDetail) =>
  Number(p.rent) * (p.monthsUpfront ?? 0) + Number(p.deposit ?? 0) + Number(p.agentFee ?? 0);

export const hasMoveInInfo = (p: PropertyDetail) =>
  [p.monthsUpfront, p.deposit, p.agentFee, p.water, p.electricity].some((v) => v !== null && v !== undefined);
