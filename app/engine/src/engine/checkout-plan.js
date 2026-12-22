// Checkout-Wege, alternative Finishes, bevorzugte Doppel und taktische Empfehlungen (C09).
// Alles wird aus checkout.js abgeleitet. Die Rangfolge ist eine Produktregel:
// 1. weniger Darts, 2. bevorzugtes Doppel (in der Reihenfolge der Liste), 3. höhere Punkte des Doppels.
import { outs } from './checkout.js';
import { label } from './board.js';
import { isInt } from './validate.js';

const RULE_NAMES = ['straight', 'double', 'master'];

function ends(end) {
  if (!RULE_NAMES.includes(end)) throw new RangeError('Out-Regel: straight, double oder master');
}

// Bevorzugte Doppel: eindeutige Felder 1–20 (Doppel) oder 25 (Bullseye, Doppel 50). Ungültige Werte werden abgelehnt.
export function checkPreferredDoubles(list) {
  if (!Array.isArray(list)) throw new RangeError('preferredDoubles: Liste erwartet');
  for (const n of list) {
    if (!(Number.isInteger(n) && ((n >= 1 && n <= 20) || n === 25))) throw new RangeError(`preferredDoubles: ungültiges Feld ${n}`);
  }
  if (new Set(list).size !== list.length) throw new RangeError('preferredDoubles: Felder doppelt');
  return list;
}

// Erster Dart, mit dem eine Eröffnung nach In-Regel gültig ist. Liefert die erlaubten Feldtypen (Multiplikatoren).
export function openingMultipliers(start) {
  if (start === 'straight') return [1, 2, 3];
  if (start === 'double') return [2];
  if (start === 'master') return [2, 3];
  throw new RangeError('In-Regel: straight, double oder master');
}

// Alle gültigen Finishes mit höchstens maxDarts Darts, nach Produktregel sortiert.
export function rankedFinishes(rem, { end = 'double', maxDarts = 3, preferredDoubles = [] } = {}) {
  ends(end);
  checkPreferredDoubles(preferredDoubles);
  if (!isInt(rem, 2, 170)) throw new RangeError('Restzahl 2–170');
  if (!isInt(maxDarts, 1, 3)) throw new RangeError('maxDarts 1–3');
  const prefs = new Map(preferredDoubles.map((n, i) => [n, i]));
  const list = outs(rem, end, maxDarts).map((route) => {
    const last = route[route.length - 1];
    const rank = prefs.has(last.num) ? prefs.get(last.num) : 999;
    return { route, darts: route.length, finishDouble: last.num, rank, labels: route.map(label) };
  });
  list.sort((a, b) => a.darts - b.darts || a.rank - b.rank || b.route.at(-1).points - a.route.at(-1).points
    || a.labels.join(' ').localeCompare(b.labels.join(' ')));
  return list;
}

// Taktik: Hat der Spieler keinen Weg in den verbleibenden Darts, liefert der Plan eine Vorlage, die auf ein bevorzugtes
// Doppel ausläuft. Ein Vorschlag mit einem Dart, der Rest danach auf dem bevorzugten Doppel.
export function setupSuggestion(rem, { dartsLeft = 3, preferredDoubles = [], end = 'double' } = {}) {
  ends(end);
  if (!isInt(rem, 2, 170)) throw new RangeError('Restzahl 2–170');
  checkPreferredDoubles(preferredDoubles);
  if (!isInt(dartsLeft, 1, 3)) throw new RangeError('dartsLeft 1–3');
  const pref = preferredDoubles.length ? preferredDoubles : [20, 16, 8, 25, 18]; // Felder der Doppel in der Reihenfolge von DOUBLE_PREFERENCE
  if (dartsLeft < 2) return []; // mit einem Dart gibt es keine Vorlage, nur den direkten Weg
  const candidates = [];
  for (let n = 1; n <= 20; n++) {
    for (const mult of [1, 2, 3]) {
      const pts = n * mult;
      const left = rem - pts;
      if (left < 2 || left > 170) continue;
      const fin = rankedFinishes(left, { end, maxDarts: dartsLeft - 1, preferredDoubles: pref });
      if (fin.length === 0) continue;
      candidates.push({ first: { num: n, mult, label: label({ num: n, mult }) }, leaves: left, finish: fin[0] });
    }
  }
  candidates.sort((a, b) => a.finish.darts - b.finish.darts || a.finish.rank - b.finish.rank);
  return candidates.slice(0, 3);
}

// Empfehlung: direkter Weg, wenn möglich, sonst Vorlage. Gibt Alternativen zurück.
export function recommend(rem, options = {}) {
  const dartsLeft = options.dartsLeft ?? 3;
  const direct = rankedFinishes(rem, { ...options, maxDarts: dartsLeft });
  if (direct.length > 0) {
    return { mode: 'finish', best: direct[0], alternatives: direct.slice(1, 3) };
  }
  const setup = setupSuggestion(rem, options);
  return { mode: 'setup', best: setup[0] ?? null, alternatives: setup.slice(1) };
}
