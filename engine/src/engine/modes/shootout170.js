// 170 Shootout (C02). Produktregel aus AUDIT-0.6.0:
// - Jeder Spieler hat 10 Versuche. Jeder Versuch startet neu bei 170.
// - Je Versuch 3, 6 oder 9 Darts (slots). Ein Finish auf Double (Bull-Double eingeschlossen) gewinnt den Versuch.
// - Bust (über 170 hinaus, 0 ohne Double oder Rest 1): der Rest springt auf den Stand zu Beginn der Aufnahme zurück,
//   die Aufnahme endet, die Darts zählen weiter zu den Slots des Versuchs.
// - Sind alle Slots verbraucht, ist der Versuch verloren.
// - Gewinner: meiste erfolgreiche Versuche; bei Gleichstand weniger tatsächlich benötigte Darts in den erfolgreichen Versuchen;
//   bei weiterem Gleichstand geteilter Platz.
// Computergegner werfen mit dem Zustands-RNG, Speicherstände werden durch Wiedergabe geprüft.
import { dart, MISS, label } from '../board.js';
import { tacticalAim } from '../tactics.js';
import { isInt, isPlainObject } from '../validate.js';
import { botSpec, botThrow, formen } from './bot-profile.js';
import { wirfModus4, waehleShootout } from '../bot4.js';

export const SHOOTOUT_FORMAT = 'shootout-170';
export const SHOOTOUT_START = 170;
export const SHOOTOUT_ATTEMPTS = 10;
export const SHOOTOUT_SLOTS = Object.freeze([3, 6, 9]);
const MAX_PLAYERS = 8;

export function createShootout({ players, slots = 9, seed = 1, botModell = null } = {}) {
  if (!Array.isArray(players) || players.length < 1 || players.length > MAX_PLAYERS) throw new RangeError('Spieleranzahl 1–8');
  if (!SHOOTOUT_SLOTS.includes(slots)) throw new RangeError('Slots: 3, 6 oder 9');
  if (!isInt(seed, 0, 2 ** 32 - 1)) throw new RangeError('seed: 0–2^32-1');
  const ps = players.map((p, i) => {
    if (!isPlainObject(p)) throw new TypeError('Spieler: Objekt erwartet');
    const name = typeof p.name === 'string' && p.name.trim() ? p.name.trim().slice(0, 40) : `Spieler ${i + 1}`;
    const { bot, type } = botSpec(p);
    return { name, bot, type, form: 1, attempt: 0, rem: SHOOTOUT_START, visitStart: SHOOTOUT_START, attemptDarts: 0, results: [] };
  });
  const names = new Set(ps.map((p) => p.name));
  if (names.size !== ps.length) throw new RangeError('Namen müssen eindeutig sein');
  const { rng, initRng } = formen(ps, seed, botModell);
  return {
    format: SHOOTOUT_FORMAT, config: { start: SHOOTOUT_START, end: 'double', attempts: SHOOTOUT_ATTEMPTS, slots },
    players: ps, turn: 0, visitDarts: 0, finished: false, winners: null,
    rng: { algo: rng.algo, state: rng.state }, initRng, seed, log: [], ...(botModell ? { botModell } : {}),
  };
}

function fork(s) {
  return structuredClone(s);
}

function isDouble(d) {
  return d.num === 25 ? d.mult === 2 : d.mult === 2;
}

// Nächster Spieler mit offenen Versuchen (zyklisch ab dem aktuellen Spieler). null, wenn alle fertig sind.
function nextOpen(s, from) {
  for (let k = 1; k <= s.players.length; k++) {
    const i = (from + k) % s.players.length;
    if (s.players[i].results.length < SHOOTOUT_ATTEMPTS) return i;
  }
  return null;
}

// Aim für Computergegner: taktische Empfehlung (Finish-Weg oder Vorlage) bei Rest bis 60, sonst Triple 20.
function botAim(p, dartsLeft) {
  const a = tacticalAim(p.rem, { dartsLeft: Math.min(3, Math.max(1, dartsLeft)), preferredDoubles: [] });
  return { num: a.num, mult: a.mult };
}

// Ein Dart. Menschen liefern { num, mult }; Computergegner würfeln (input null).
export function throwShootout(s, input) {
  if (s.finished) throw new Error('Spiel ist beendet');
  const next = fork(s);
  const pi = next.turn;
  const p = next.players[pi];
  const slots = next.config.slots;
  let d;
  if (p.bot == null) {
    if (!isPlainObject(input) || !isInt(input.num, 0, 25) || !isInt(input.mult, 0, 3)) throw new RangeError('Dart ungültig');
    d = input.num === 0 ? MISS : dart(input.num, input.mult);
  } else {
    const res = next.botModell === 4 ? wirfModus4(next, p, waehleShootout(p, slots - p.attemptDarts, 3 - next.visitDarts)) : botThrow({ algo: next.rng.algo, state: next.rng.state }, p, botAim(p, slots - p.attemptDarts));
    d = res.dart;
    next.rng = res.rng;
  }
  const before = p.rem;
  const attemptNo = p.attempt + 1;
  p.attemptDarts += 1;
  next.visitDarts += 1;
  let outcome = null;
  let bust = false;
  const after = p.rem - d.points;
  if (after < 0 || after === 1 || (after === 0 && !isDouble(d))) {
    bust = true;
    p.rem = p.visitStart;
  } else {
    p.rem = after;
    if (after === 0) outcome = 'ok';
  }
  if (outcome === null && p.attemptDarts >= slots) outcome = 'fail';
  next.log.push({
    seq: next.log.length + 1, player: pi, attempt: attemptNo, visitDart: next.visitDarts,
    num: d.num, mult: d.mult, label: label(d), remainingBefore: before, remainingAfter: p.rem, bust,
  });

  let visitOver = bust || outcome !== null || next.visitDarts >= 3;
  if (outcome !== null) {
    p.results.push({ no: attemptNo, ok: outcome === 'ok', darts: p.attemptDarts });
    p.attempt = attemptNo;
    p.rem = SHOOTOUT_START;
    p.visitStart = SHOOTOUT_START;
    p.attemptDarts = 0;
  } else if (bust) {
    p.visitStart = p.rem; // Stand bleibt beim Zurücksetzen gleich dem Stand zu Beginn der Aufnahme
  }
  if (visitOver) {
    next.visitDarts = 0;
    if (outcome === null) p.visitStart = p.rem;
    const to = nextOpen(next, pi);
    if (to === null) {
      next.finished = true;
      next.winners = standings(next).winners;
    } else {
      next.turn = to;
    }
  }
  return next;
}

// Stand: Erfolge, Darts der erfolgreichen Versuche, Gewinner (alle mit Gleichstand gleichen Ranges).
export function standings(s) {
  const rows = s.players.map((p, i) => {
    const ok = p.results.filter((r) => r.ok);
    return {
      index: i, name: p.name, attemptsDone: p.results.length,
      successes: ok.length, dartsInSuccesses: ok.reduce((a, r) => a + r.darts, 0),
    };
  });
  const best = [...rows].sort((a, b) => b.successes - a.successes || a.dartsInSuccesses - b.dartsInSuccesses);
  const top = best[0];
  const winners = best.filter((r) => r.successes === top.successes && r.dartsInSuccesses === top.dartsInSuccesses).map((r) => r.index);
  return { rows: best, winners: winners.length === 0 ? null : winners };
}

// Genau eine Aufnahme eines Computergegners (bis zu 3 Darts, sofern der Versuch oder die Aufnahme es erlaubt).
export function playBotShootoutVisit(s) {
  let st = s;
  if (st.finished || st.players[st.turn].bot == null) return st;
  const pi = st.turn;
  // Eine Aufnahme hat höchstens drei Darts; danach ist der nächste Spieler an der Reihe.
  // C091-01: Der Aufruf endet an der Aufnahmegrenze. Bleibt ein Spieler allein am Zug, beginnt nach
  // Ende der Aufnahme keine neue, sondern der Aufruf ist fertig (visitDarts steht dann auf 0).
  let first = true;
  while (!st.finished && st.turn === pi && (first || st.visitDarts > 0)) {
    first = false;
    st = throwShootout(st, null);
  }
  return st;
}

export function exportShootout(s) {
  return structuredClone(s);
}

// Speicherstand prüfen: Spielt das Protokoll mit denselben Startwerten neu ab. Menschen-Darts kommen aus dem Protokoll,
// Computer-Darts müssen mit dem Wiederholungswurf übereinstimmen.
export function importShootout(data) {
  if (!isPlainObject(data)) throw new TypeError('Shootout-Speicherstand: Objekt erwartet');
  if (data.format !== SHOOTOUT_FORMAT) throw new RangeError(`Format ${data.format} wird nicht unterstützt`);
  const slots = data.config?.slots;
  const fresh = createShootout({
    players: data.players.map((p) => ({ name: p.name, bot: p.bot, type: p.type ?? undefined })),
    slots, seed: data.seed, botModell: data.botModell,
  });
  if (JSON.stringify(fresh.initRng) !== JSON.stringify(data.initRng)) throw new Error('Speicherstand nicht verifiziert: Startzustand');
  let st = fresh;
  for (const e of data.log) {
    if (st.finished) throw new Error('Speicherstand nicht verifiziert: Eintrag nach Spielende');
    if (st.players[st.turn].bot != null) {
      st = throwShootout(st, null);
      const last = st.log[st.log.length - 1];
      if (last.num !== e.num || last.mult !== e.mult) throw new Error('Speicherstand nicht verifiziert: Computerwurf weicht ab');
    } else {
      st = throwShootout(st, { num: e.num, mult: e.mult });
    }
  }
  if (JSON.stringify(st) !== JSON.stringify(data)) throw new Error('Speicherstand nicht verifiziert');
  return st;
}
