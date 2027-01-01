// Finish-Wege für X01. Reine Funktionen mit Cache.
// Der Cache liefert eingefrorene Arrays. Äußere Änderungen sind dadurch nicht möglich.
import { allDarts, label } from './board.js';

const ALL = allDarts();
export const RULES = Object.freeze(['straight', 'double', 'master']);

// Bevorzugte Doppelfelder (Punkte des Doppels), beste zuerst.
// D20 (40), D16 (32), D8 (16), Bull (50), D18, D12, D10, D4, D9, D17, D13, D1, D2, D3, D5, D6, D7, D11, D14, D15, D19.
export const DOUBLE_PREFERENCE = Object.freeze([40, 32, 16, 50, 36, 24, 20, 8, 18, 34, 26, 2, 4, 6, 10, 12, 14, 22, 28, 30, 38]);

export function doubleRank(d) {
  const i = DOUBLE_PREFERENCE.indexOf(d.points);
  return i === -1 ? DOUBLE_PREFERENCE.length : i;
}

// Ist dieser Dart als letzter Dart für das Ausmachen zulässig?
export function isFinish(d, end) {
  if (!d || d.num === 0) return false;
  if (end === 'straight') return true;
  if (end === 'double') return d.mult === 2;
  if (end === 'master') return d.mult >= 2;
  throw new RangeError(`unbekannte Out-Regel: ${end}`);
}

const cache = new Map();

export function clearCheckoutCache() {
  cache.clear();
}

function freezeRoute(route) {
  return Object.freeze(route.map((d) => Object.freeze({ ...d })));
}

// Sortierung: wenige Darts zuerst, dann bevorzugtes Schlussdoppel, dann hohe Punkte der Vorwürfe.
function compareRoutes(a, b) {
  if (a.length !== b.length) return a.length - b.length;
  const la = a[a.length - 1];
  const lb = b[b.length - 1];
  const dr = doubleRank(la) - doubleRank(lb);
  if (dr !== 0) return dr;
  for (let i = 0; i < a.length - 1; i++) {
    if (a[i].points !== b[i].points) return b[i].points - a[i].points;
  }
  return 0;
}

// Alle Wege mit höchstens maxDarts Darts, die den Rest genau ausmachen.
// Rückgabe: eingefrorene Liste, beste Wege zuerst.
export function outs(rem, end = 'double', maxDarts = 3) {
  if (!Number.isInteger(rem) || !Number.isInteger(maxDarts)) throw new RangeError('Rest und Dartanzahl müssen ganze Zahlen sein');
  if (!RULES.includes(end)) throw new RangeError(`unbekannte Out-Regel: ${end}`);
  if (rem <= 0 || rem > 180 || maxDarts < 1 || maxDarts > 3) return Object.freeze([]); // höchster Finish mit 3 Darts ist 180
  const key = `${rem}|${end}|${maxDarts}`;
  if (cache.has(key)) return cache.get(key);
  const res = [];
  const rec = (r, path) => {
    for (const d of ALL) {
      if (d.points > r) continue;
      if (d.points === r) {
        if (isFinish(d, end)) res.push([...path, d]);
        continue;
      }
      if (path.length + 1 < maxDarts) rec(r - d.points, [...path, d]);
    }
  };
  rec(rem, []);
  res.sort(compareRoutes);
  const frozen = Object.freeze(res.map(freezeRoute));
  cache.set(key, frozen);
  return frozen;
}

// Bester Weg, der mit den verbleibenden Darts machbar ist, oder null.
export function bestRoute(rem, end, dartsLeft) {
  const r = outs(rem, end, dartsLeft);
  return r.length ? r[0] : null;
}

// Qualität eines Weges als Zahl (kleiner = besser): Darts und Schlussdoppel.
export function routeCost(route) {
  return (route.length - 1) * 100 + doubleRank(route[route.length - 1]);
}

export function routeLabel(route) {
  return route.map(label).join(' → ');
}
