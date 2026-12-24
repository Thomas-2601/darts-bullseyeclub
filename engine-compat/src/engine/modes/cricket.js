// Cricket: Standard, Cut-Throat, No Score, Tactics. Reine Daten, ohne DOM.
// Ziele: 15, 16, 17, 18, 19, 20, Bull (25). Ein Treffer setzt 1 Mark (Single), 2 (Double) oder 3 (Triple).
// Bull: einfacher Bull = 1 Mark, Bull (Double) = 2 Marks. Ein Ziel ist mit 3 Marks geschlossen.
//
// Punkte (Entscheidungen, siehe GAME-RULES.md):
//   standard:  Marks über 3 auf einem Ziel, das ein Gegner noch offen hat, bringen dem Werfer Punkte (Feldwert, Bull 25).
//              Auch der Dart, der das Ziel schließt, darf Überschuss-Marks punkten.
//   tactics:   wie standard, aber ein schließender Dart punktet nie (nur Marks nach dem Schließen zählen).
//   cutthroat: wie standard, die Punkte gehen an jeden Gegner, der das Ziel noch offen hat. Niedrigste Punktzahl gewinnt.
//   noscore:   keine Punkte. Wer zuerst alle Ziele geschlossen hat, gewinnt.
// Sieg (standard, tactics, cutthroat): wer alle Ziele geschlossen hat und die beste (bzw. bei Cut-Throat niedrigste) Punktzahl hat.
// Gleichstand am Ende: winner = null.
import { createRng, nextRandom, validateRng } from '../rng.js';
import { isInt, isPlainObject, assertKeys } from '../validate.js';
import { fork, restore } from './history.js';

export const CRICKET_VARIANTS = Object.freeze(['standard', 'cutthroat', 'noscore', 'tactics']);
export const CRICKET_TARGETS = Object.freeze([15, 16, 17, 18, 19, 20, 25]);
export const CRICKET_FORMAT = 1;
const MAX_PLAYERS = 8;
const TOP = ['format', 'game', 'variant', 'players', 'turn', 'visitDarts', 'finished', 'winner', 'rng', 'initRng', 'seed', 'history', 'log'];

function value(t) { return t === 25 ? 25 : t; }

export function createCricket({ variant = 'standard', players, seed = 1 } = {}) {
  if (!CRICKET_VARIANTS.includes(variant)) throw new RangeError(`unbekannte Variante: ${variant}`);
  if (!Array.isArray(players) || players.length < 1 || players.length > MAX_PLAYERS) throw new RangeError('Spieleranzahl 1–8');
  if (!isInt(seed, 0, 2 ** 32 - 1)) throw new RangeError('seed: 0–2^32-1');
  const ps = players.map((p, i) => {
    if (!isPlainObject(p)) throw new TypeError('Spieler: Objekt erwartet');
    const name = typeof p.name === 'string' && p.name.trim() ? p.name.trim().slice(0, 40) : `Spieler ${i + 1}`;
    const bot = p.bot == null ? null : p.bot;
    if (bot !== null && !isInt(bot, 1, 10)) throw new RangeError('bot muss null oder 1–10 sein');
    const marks = Object.fromEntries(CRICKET_TARGETS.map(t => [t, 0]));
    return { name, bot, marks, score: 0 };
  });
  const rng = createRng(seed);
  return {
    format: CRICKET_FORMAT, game: 'cricket', variant, players: ps, turn: 0, visitDarts: 0,
    finished: false, winner: null,
    rng: { algo: rng.algo, state: rng.state }, initRng: { algo: rng.algo, state: rng.state },
    seed, history: [], log: [],
  };
}

function closedAll(p) { return CRICKET_TARGETS.every(t => p.marks[t] >= 3); }

// Marks eines Darts auf ein Ziel. Gibt 0 zurück, wenn das Feld kein Cricket-Ziel ist.
function marksOf(num, mult) {
  if (num === 25) return mult === 2 ? 2 : mult === 1 ? 1 : 0;
  if (CRICKET_TARGETS.includes(num)) return mult;
  return 0;
}

function apply(s, pIdx, num, mult) {
  const p = s.players[pIdx];
  const k = marksOf(num, mult);
  if (k === 0) return;
  const before = p.marks[num];
  p.marks[num] = before + k;
  const beforeClosed = Math.max(before, 3);
  const extra = Math.max(0, p.marks[num] - beforeClosed);
  if (extra === 0) return;
  if (s.variant === 'noscore') return;
  const anyOpenOpp = s.players.some((o, i) => i !== pIdx && o.marks[num] < 3);
  if (!anyOpenOpp) return;
  if (s.variant === 'tactics' && before < 3) return; // schließender Dart punktet nicht
  const pts = extra * value(num);
  if (s.variant === 'cutthroat') {
    s.players.forEach((o, i) => { if (i !== pIdx && o.marks[num] < 3) o.score += pts; });
  } else {
    p.score += pts;
  }
}

function checkEnd(s) {
  if (s.variant === 'noscore') {
    const w = s.players.findIndex(closedAll);
    if (w >= 0) { s.finished = true; s.winner = w; }
    return;
  }
  const scores = s.players.map(p => p.score);
  const best = s.variant === 'cutthroat' ? Math.min(...scores) : Math.max(...scores);
  const cands = s.players.map((_, i) => i).filter(i => scores[i] === best);
  if (cands.length === 1 && closedAll(s.players[cands[0]])) {
    s.finished = true; s.winner = cands[0]; return;
  }
  if (CRICKET_TARGETS.every(t => s.players.every(p => p.marks[t] >= 3))) {
    s.finished = true; s.winner = null; // alle Ziele bei allen geschlossen, Gleichstand
  }
}


export function throwCricket(s, input) {
  if (s.finished) throw new Error('Spiel ist beendet');
  const next = fork(s);
  const p = next.players[next.turn];
  let num, mult;
  if (p.bot == null) {
    if (!isPlainObject(input)) throw new TypeError('Dart: Objekt erwartet');
    if (input.num === 0 && input.mult === 0) { num = 0; mult = 0; }
    else {
      if (!isInt(input.num, 1, 25) || !isInt(input.mult, 1, 3)) throw new RangeError('Dart: ungültiges Feld');
      if (input.num === 25 && input.mult === 3) throw new RangeError('Dart: Triple-Bull gibt es nicht');
      if (input.num !== 25 && input.num > 20) throw new RangeError('Dart: ungültiges Feld');
      num = input.num; mult = input.mult;
    }
  } else {
    const r = validateRng({ algo: next.rng.algo, state: next.rng.state });
    const u = nextRandom(r);
    next.rng = { algo: r.algo, state: r.state };
    const hitP = Math.min(0.95, 0.25 + 0.07 * p.bot);
    const open = CRICKET_TARGETS.find(t => p.marks[t] < 3) ?? 20;
    if (u < hitP) { num = open; mult = open === 25 ? 2 : 3; }
    else { num = 0; mult = 0; }
  }
  apply(next, next.turn, num, mult);
  next.visitDarts += 1;
  next.log.push({ player: next.turn, num, mult, visitDart: next.visitDarts });
  checkEnd(next);
  if (!next.finished && next.visitDarts >= 3) {
    next.visitDarts = 0;
    next.turn = (next.turn + 1) % next.players.length;
  }
  return next;
}

export function playBotCricketVisit(s) {
  let st = s;
  if (st.finished || st.players[st.turn].bot == null) return st;
  for (let i = 0; i < 3 && !st.finished; i++) st = throwCricket(st, null);
  return st;
}

export function undoCricket(s) {
  return restore(s);
}

export function exportCricket(s) { return structuredClone(s); }

export function importCricket(data) {
  if (!isPlainObject(data)) throw new TypeError('Cricket-Speicherstand: Objekt erwartet');
  if (data.format !== CRICKET_FORMAT) throw new RangeError(`Cricket-Format ${data.format} wird nicht unterstützt`);
  assertKeys(data, TOP, 'Cricket-Speicherstand', TOP.filter(k => k !== 'history' && k !== 'seed'));
  if (!Array.isArray(data.log)) throw new TypeError('Cricket-Protokoll: Liste erwartet');
  let st = createCricket({ variant: data.variant, seed: data.seed ?? 1, players: data.players.map(p => ({ name: p.name, bot: p.bot })) });
  for (const e of data.log) {
    if (!isPlainObject(e)) throw new TypeError('Cricket-Protokoll: Eintrag ungültig');
    if (st.finished) throw new Error('Speicherstand nicht verifiziert: Eintrag nach Spielende');
    st = st.players[st.turn].bot != null ? throwCricket(st, null) : throwCricket(st, { num: e.num, mult: e.mult });
  }
  const same = JSON.stringify({ ...st, history: [] }) === JSON.stringify({ ...data, history: [] });
  if (!same) throw new Error('Cricket-Speicherstand nicht verifiziert');
  return { ...data, history: [] };
}
