// Feine Zielstärke für Computergegner 4: ein gewünschter 3-Dart-Average wird zu einer Zwischenstufe zwischen 1 und 10.
// Ganze Stufen bleiben genau die bisherigen. Dazwischen wird die Streuung logarithmisch überbrückt (siehe grundstreuung in bot4.js).
// MITTEL: simulierter Average je Stil und Stufe, je 10.000 Solo-Legs 501 Straight-In / Double-Out (web/sparring-reference.mjs, Kennung raum-1).
// Fest eingetragen, damit gespeicherte Partien reproduzierbar bleiben. Eine Änderung braucht eine neue Strength-Version.
export const MITTEL = Object.freeze({"balanced":[19.89,30.01,40.06,49.8,59.72,69.78,80,89.81,100.14,110.12],"scorer":[20.11,29.91,40.21,49.65,59.61,69.52,79.69,89.74,100.23,110.18],"doubles":[20.1,29.87,40.05,49.51,59.61,69.66,79.67,89.95,100.28,110.51],"consistent":[19.84,29.89,40.04,49.63,59.52,69.56,79.8,89.82,100.25,110.36],"streaky":[20.04,29.83,40.07,49.55,59.77,69.45,79.89,89.74,100.33,110.32]});
export const ZIEL_MIN = 20, ZIEL_MAX = 110;
export function feineStufe(ziel, stil) {
  if (!Object.hasOwn(MITTEL, stil)) throw new RangeError(`unbekannter Spielstil: ${stil}`);
  if (typeof ziel !== 'number' || !Number.isFinite(ziel) || ziel < ZIEL_MIN || ziel > ZIEL_MAX) throw new RangeError(`Zielstärke ${ZIEL_MIN}–${ZIEL_MAX}`);
  const m = MITTEL[stil]; let i = 0; while (i < 8 && ziel > m[i + 1]) i++;
  const f = Math.log(ziel / m[i]) / Math.log(m[i + 1] / m[i]);
  return Math.round(1000 * (i + 1 + Math.min(1, Math.max(0, f)))) / 1000;
}
