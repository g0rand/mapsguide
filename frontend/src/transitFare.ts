// Moscow city fares in effect from 2 January 2026.
export const fareSource = 'https://transport.mos.ru/mostrans/oplata_proezda_transport';
const single = 75;
const combined = 112;
const bankSingle = 83;

export interface Boarding { kind: 'metro' | 'surface'; minute: number }

// One passenger, one personalized Troika wallet or the same bank card.
// Events are ordered by validation time. Internal metro interchanges are part of one ride.
export function transitFare(boardings: Boarding[]) {
  let windowStart = -Infinity;
  let hasMetro = false;
  let hasSurface = false;
  let troika = 0;
  for (const { kind, minute } of boardings) {
    if (minute - windowStart > 90 || (kind === 'metro' && hasMetro)) {
      troika += single;
      windowStart = minute;
      hasMetro = kind === 'metro';
      hasSurface = kind === 'surface';
    } else {
      if ((kind === 'metro' && !hasMetro) || (kind === 'surface' && !hasSurface)) {
        troika += combined - single;
      }
      if (kind === 'metro') hasMetro = true;
      else hasSurface = true;
    }
  }
  return { troika, bank: boardings.length * bankSingle };
}
