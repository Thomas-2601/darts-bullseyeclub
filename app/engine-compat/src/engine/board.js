// Dartscheibe: Reihenfolge der Felder im Uhrzeigersinn und Wurf-Werte.
// Ein Dart ist { num, mult, points }. num 0 = Fehlwurf, num 25 = Bull (mult 1 = Single, 2 = Double).

export const BOARD = Object.freeze([20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]);

export const MISS = Object.freeze({ num: 0, mult: 0, points: 0 });

export function dart(num, mult = 1) {
  if (num === 0) return { ...MISS };
  if (num === 25) {
    if (mult !== 1 && mult !== 2) throw new RangeError('Bull: mult muss 1 (Single) oder 2 (Double) sein');
  } else if (!Number.isInteger(num) || num < 1 || num > 20 || ![1, 2, 3].includes(mult)) {
    throw new RangeError(`ungültiger Dart: ${num} x${mult}`);
  }
  return { num, mult, points: num * mult };
}

export function label(d) {
  if (!d || d.num === 0) return 'Fehl';
  if (d.num === 25) return d.mult === 2 ? 'DB' : 'SB';
  return (d.mult === 3 ? 'T' : d.mult === 2 ? 'D' : 'S') + d.num;
}

// Alle 62 treffbaren Felder (ohne Fehlwurf).
export function allDarts() {
  const out = [];
  for (let n = 1; n <= 20; n++) for (const m of [1, 2, 3]) out.push(dart(n, m));
  out.push(dart(25, 1), dart(25, 2));
  return out;
}
