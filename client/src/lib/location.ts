export interface LatLng { lat: number; lng: number }

/** A box around mainland Tanzania and the islands, to catch swapped or mistyped numbers. */
export const inTanzania = ({ lat, lng }: LatLng) => lat >= -11.8 && lat <= -0.9 && lng >= 29.3 && lng <= 40.5;

const NUM = '(-?\\d{1,3}\\.\\d{3,})';
// In order of precision: a pinned place, a searched or dropped point, plain "lat, lng", then the map centre.
const PATTERNS = [
  `!3d${NUM}!4d${NUM}`,
  `[?&](?:q|query|ll|destination)=${NUM}(?:,|%2C)\\s*\\+?${NUM}`,
  `/(?:search|place|dir)/${NUM},\\s*\\+?${NUM}`,
  `^\\s*\\(?\\s*${NUM}\\s*[, ]\\s*${NUM}\\s*\\)?\\s*$`,
  `@${NUM},${NUM}`,
];

/** Reads coordinates from what an owner pasted: a full Google Maps link or "-6.7783, 39.2339". */
export function parseLocation(text: string): LatLng | null {
  for (const pattern of PATTERNS) {
    const m = text.match(new RegExp(pattern));
    if (m) return { lat: Number(m[1]), lng: Number(m[2]) };
  }
  return null;
}
