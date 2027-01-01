// Bob's 27, Originalregel (wie vom Auftraggeber festgelegt):
// - Start mit 27 Punkten. Ziele in Reihenfolge 1, 2, … 20, dann Bull.
// - Jeder Dart, der das Double des Ziels N trifft, addiert 2N (Double-Bull: 50).
// - Nur wenn alle drei Darts das Ziel verfehlen (kein Double), wird 2N einmal abgezogen.
// - Fällt der Stand nach einer Aufnahme unter 0, scheidet der Spieler aus.
// - Maximalpunktzahl: 1437 (27 + drei Doubles auf jedem Ziel).
// Solo: alle Ziele werden gespielt, bis das Spiel durch Bull oder durch Ausscheiden endet.
// Mehrspieler: das Spiel endet, wenn nur noch ein Spieler übrig ist oder nach dem Bull.
import { dart, label } from './board.js';

export const BOB_TARGETS = Object.freeze([...Array.from({ length: 20 }, (_, i) => i + 1), 25]);
export const BOB_START = 27;
export const BOB_MAX = 1437;

export function createBob(names) {
  if (!Array.isArray(names) || names.length < 1 || names.length > 8) throw new RangeError('1 bis 8 Spieler');
  return {
    version: 2,
    players: names.map((name, i) => ({ index: i, name: String(name), score: BOB_START, alive: true })),
    targetIdx: 0,
    turn: 0,
    dartNo: 0,
    doublesThisVisit: 0,
    doneThisTarget: [],
    log: [],
    finished: false,
    winner: null,
  };
}

export function bobTarget(m) {
  return BOB_TARGETS[m.targetIdx];
}

function unitOf(N) {
  return N === 25 ? 50 : 2 * N;
}

function nextPlayer(m, from) {
  const n = m.players.length;
  for (let k = 1; k <= n; k++) {
    const idx = (from + k) % n;
    const p = m.players[idx];
    if (p.alive && !m.doneThisTarget.includes(idx)) return idx;
  }
  return null;
}

// Ein Dart des aktuellen Spielers. Die Eingabe wird zuerst geprüft.
export function bobThrow(m, input) {
  if (m.finished) throw new Error('Bob’s 27 ist beendet.');
  if (input === null || typeof input !== 'object' || !Number.isInteger(input.num)) throw new TypeError('Dart muss {num, mult} sein');
  const d = input.num === 0 ? dart(0) : dart(input.num, input.mult);
  const N = bobTarget(m);
  const p = m.players[m.turn];
  const isDouble = d.num === N && d.mult === 2;
  const unit = unitOf(N);

  m.dartNo++;
  if (isDouble) {
    m.doublesThisVisit++;
    p.score += unit;
  }
  m.log.push({
    type: 'dart',
    target: label({ num: N, mult: 1 }),
    player: p.index,
    dartNo: m.dartNo,
    hit: { num: d.num, mult: d.mult, label: label(d) },
    delta: isDouble ? unit : 0,
    scoreAfter: p.score,
  });
  if (m.dartNo < 3) return m.log[m.log.length - 1];

  // Aufnahme für dieses Ziel abgeschlossen
  if (m.doublesThisVisit === 0) {
    p.score -= unit;
    m.log.push({
      type: 'penalty',
      target: label({ num: N, mult: 1 }),
      player: p.index,
      delta: -unit,
      scoreAfter: p.score,
    });
  }
  m.dartNo = 0;
  m.doublesThisVisit = 0;
  if (p.score < 0) p.alive = false;
  m.doneThisTarget.push(p.index);

  const alive = m.players.filter((q) => q.alive);
  const solo = m.players.length === 1;
  if ((!solo && alive.length <= 1) || (solo && alive.length === 0)) {
    finish(m);
    return m.log[m.log.length - 1];
  }

  const next = nextPlayer(m, m.turn);
  if (next !== null) {
    m.turn = next;
    return m.log[m.log.length - 1];
  }

  // Alle verbliebenen Spieler haben das Ziel geworfen
  if (m.targetIdx === BOB_TARGETS.length - 1) {
    finish(m);
    return m.log[m.log.length - 1];
  }
  m.targetIdx++;
  m.doneThisTarget = [];
  m.turn = alive[0].index;
  return m.log[m.log.length - 1];
}

function finish(m) {
  m.finished = true;
  const alive = m.players.filter((p) => p.alive);
  if (alive.length) m.winner = alive.reduce((a, b) => (b.score > a.score ? b : a)).index;
}
