// Adaptive Schwierigkeit (C03). Reine Funktion: Eingabe sind abgeschlossene Matches eines Menschen gegen Computer,
// Ausgabe ein Vorschlag für die Stufe des NÄCHSTEN Matches. Während eines Legs ändert sich nichts.
//
// Regeln (Entscheidungen, dokumentiert in docs/API-0.10.0.md):
//   1. Mindestens MIN_MATCHES abgeschlossene Matches und MIN_VISITS Aufnahmen insgesamt. Sonst keine Änderung.
//   2. Es zählen höchstens die letzten WINDOW Matches, gewichtet nach Aufnahmen.
//   3. Spielstärke = gewichtetes Dart-Mittel (3-Dart-Ø) des Menschen.
//   4. Zielstufe: Stufe mit dem nächstgelegenen Mittelwert ihres Zielbereichs (bot.js, LEVEL_TARGETS).
//   5. Totband: Abweichung unter DEADBAND Punkten führt zu keiner Änderung.
//   6. Höchstens eine Stufe je Vorschlag, nur zwischen Matches (matchInProgress: true blockiert).
//   7. Manuelle Stärke hat Vorrang: manual: true (oder eine feste Stufe) lässt die Automatik ruhen.
import { LEVEL_TARGETS } from './bot.js';
import { isInt } from './validate.js';

export const MIN_MATCHES = 3;
export const MIN_VISITS = 30;
export const WINDOW = 5;
export const DEADBAND = 6;

export function levelMidpoint(level) {
  if (!isInt(level, 1, 10)) throw new RangeError('Stufe 1–10');
  const [lo, hi] = LEVEL_TARGETS[level - 1];
  return (lo + hi) / 2;
}

// Stufe, deren Zielmitte dem Wert am nächsten liegt.
export function nearestLevel(average) {
  let best = 1, bestDist = Infinity;
  for (let l = 1; l <= 10; l++) {
    const d = Math.abs(levelMidpoint(l) - average);
    if (d < bestDist) { bestDist = d; best = l; }
  }
  return best;
}

// history: Array von { average (Dart-Mittel 3er-Ø des Menschen), visits (Anzahl Aufnahmen), botLevel } in Reihenfolge.
export function adaptLevel({ current, history, matchInProgress = false, manual = false }) {
  if (!isInt(current, 1, 10)) throw new RangeError('Stufe 1–10');
  if (!Array.isArray(history)) throw new TypeError('history: Liste erwartet');
  for (const h of history) {
    if (!h || typeof h.average !== 'number' || !Number.isFinite(h.average) || h.average < 0 || h.average > 180) throw new RangeError('average: 0–180');
    if (!isInt(h.visits, 1, 10000)) throw new RangeError('visits: positive ganze Zahl');
  }
  const base = { level: current, changed: false, manual: false };
  if (manual) return { ...base, manual: true, reason: 'manuelle Stärke aktiv, Automatik ruht' };
  if (matchInProgress) return { ...base, reason: 'Match läuft, Anpassung erst zwischen Matches' };
  const recent = history.slice(-WINDOW);
  const matches = recent.length;
  const visits = recent.reduce((a, h) => a + h.visits, 0);
  const samples = { matches, visits };
  if (history.length < MIN_MATCHES || visits < MIN_VISITS) {
    return { ...base, samples, reason: `zu wenige Daten (mindestens ${MIN_MATCHES} Matches und ${MIN_VISITS} Aufnahmen)` };
  }
  const skill = recent.reduce((a, h) => a + h.average * h.visits, 0) / visits;
  const deviation = skill - levelMidpoint(current);
  const target = nearestLevel(skill);
  const rounded = Math.round(skill * 10) / 10;
  if (Math.abs(deviation) < DEADBAND) {
    return { ...base, samples, skillAverage: rounded, target, reason: 'Abweichung innerhalb des Totbands' };
  }
  const step = target > current ? 1 : -1;
  const level = Math.min(10, Math.max(1, current + step));
  return { level, changed: level !== current, samples, skillAverage: rounded, target, manual: false,
    reason: level !== current ? `Anpassung um eine Stufe ${step > 0 ? 'nach oben' : 'nach unten'}` : 'bereits an der Grenze' };
}
