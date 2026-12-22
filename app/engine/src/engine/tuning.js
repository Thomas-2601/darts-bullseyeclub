// Feinabstimmung der Computer-Gegner (AP 03, Rest). Reine Funktionen, ohne Zufall, damit Replays gleich bleiben.
// Annahmen, keine Messwerte: Wurfzeiten und die Leistungsanpassung sind Modellwerte und müssen mit echten Daten geprüft werden.
import { isInt } from './validate.js';

// Wurfdauer je Dart in Millisekunden (für die Anzeige, nicht für die Spielberechnung).
const TYPE_TEMPO = Object.freeze({ balanced: 1.0, scorer: 0.9, doubles: 1.1, consistent: 1.0, streaky: 1.15 });

export function throwDelayMs(level, type = 'balanced') {
  if (!isInt(level, 1, 10)) throw new RangeError('Stufe 1–10');
  const tempo = TYPE_TEMPO[type];
  if (tempo === undefined) throw new RangeError(`unbekannter Spielertyp: ${type}`);
  // Stufe 1: 4,2 s je Dart, Stufe 10: 2,0 s; Spielertyp skaliert.
  return Math.round((4200 - 240 * (level - 1)) * tempo);
}

// Leistungsanpassung: schlägt eine neue Stufe vor, aus dem Dart-Mittel der letzten Aufnahmen (3-Dart-Average).
// Erst ab fünf Aufnahmen. Die Stufe ändert sich höchstens um eins je Schritt und bleibt in 1–10.
// Zuordnung (Heuristik): Average 20 entspricht Stufe 1, je 9 Punkte eine Stufe mehr.
export function suggestLevel(current, recentAverages) {
  if (!isInt(current, 1, 10)) throw new RangeError('Stufe 1–10');
  if (!Array.isArray(recentAverages) || recentAverages.some((a) => typeof a !== 'number' || !Number.isFinite(a) || a < 0 || a > 180)) {
    throw new RangeError('Averages: Zahlen zwischen 0 und 180');
  }
  if (recentAverages.length < 5) return { level: current, changed: false, reason: 'zu wenige Aufnahmen (mindestens 5)' };
  const avg = recentAverages.slice(-10).reduce((a, b) => a + b, 0) / Math.min(10, recentAverages.length);
  const target = Math.min(10, Math.max(1, Math.round((avg - 20) / 9) + 1));
  const step = target > current ? 1 : target < current ? -1 : 0;
  const level = current + step;
  return { level, changed: step !== 0, target, average: Math.round(avg * 10) / 10, reason: step ? 'Anpassung um eine Stufe' : 'bleibt' };
}

// Kalibrierungsprüfung je Modus: die Dart-Mittelwerte müssen mit der Stufe fallen (oder gleich bleiben).
// rows: Zeilen aus out/modes-*.csv als Objekte mit game, variant, type, level, mean_darts.
export function checkMonotonic(rows, tolerance = 0.5) {
  const groups = new Map();
  for (const r of rows) {
    if (!Number.isFinite(Number(r.mean_darts))) continue;
    const key = `${r.game}|${r.variant}|${r.type}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ level: Number(r.level), darts: Number(r.mean_darts) });
  }
  const violations = [];
  for (const [key, list] of groups) {
    list.sort((a, b) => a.level - b.level);
    for (let i = 1; i < list.length; i++) {
      if (list[i].darts > list[i - 1].darts + tolerance) {
        violations.push({ key, from: list[i - 1].level, to: list[i].level, darts: [list[i - 1].darts, list[i].darts] });
      }
    }
  }
  return { checked: groups.size, violations };
}
