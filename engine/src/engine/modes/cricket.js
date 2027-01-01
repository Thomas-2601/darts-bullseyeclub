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
import { validateRng } from '../rng.js';
import { isInt, isPlainObject, assertKeys } from '../validate.js';
import { fork, restore } from './history.js';
import { formen, botSpec, botThrow } from './bot-profile.js';
import { wirfModus4, waehleCricket } from '../bot4.js';

export const CRICKET_VARIANTS = Object.freeze(['standard', 'cutthroat', 'noscore', 'tactics']);
export const CRICKET_TARGETS = Object.freeze([15, 16, 17, 18, 19, 20, 25]);
export const CRICKET_FORMAT = 1;
const MAX_PLAYERS = 8;
const TOP = ['format', 'game', 'variant', 'players', 'turn', 'visitDarts', 'finished', 'winner', 'rng', 'initRng', 'seed', 'history', 'log', 'botModell'];

function value(t) { return t === 25 ? 25 : t; }

export function createCricket({ variant = 'standard', players, seed = 1, botModell = null } = {}) {
  if (!CRICKET_VARIANTS.includes(variant)) throw new RangeError(`unbekannte Variante: ${variant}`);
  if (!Array.isArray(players) || players.length < 1 || players.length > MAX_PLAYERS) throw new RangeError('Spieleranzahl 1–8');
  if (!isInt(seed, 0, 2 ** 32 - 1)) throw new RangeError('seed: 0–2^32-1');
  const ps = players.map((p, i) => {
    if (!isPlainObject(p)) throw new TypeError('Spieler: Objekt erwartet');
    const name = typeof p.name === 'string' && p.name.trim() ? p.name.trim().slice(0, 40) : `Spieler ${i + 1}`;
    const { bot, type } = botSpec(p);
    const marks = Object.fromEntries(CRICKET_TARGETS.map(t => [t, 0]));
    return { name, bot, type, form: 1, marks, score: 0 };
  });
  const { rng, initRng } = formen(ps, seed, botModell);
  return {
    format: CRICKET_FORMAT, game: 'cricket', variant, players: ps, turn: 0, visitDarts: 0,
    finished: false, winner: null,
    rng: { algo: rng.algo, state: rng.state }, initRng,
    seed, history: [], log: [], ...(botModell ? { botModell } : {}),
  };
}

function closedAll(p) { return CRICKET_TARGETS.every(t => p.marks[t] >= 3); }

// Marks eines Darts auf ein Ziel. Gibt 0 zurück, wenn das Feld kein Cricket-Ziel ist.
function marksOf(num, mult) {
  if (num === 25) return mult === 2 ? 2 : mult === 1 ? 1 : 0;
  if (CRICKET_TARGETS.includes(num)) return mult;
  return 0;
}

// Zielwahl der Computergegner je Variante.
//   standard, tactics, noscore: niedrigstes noch offenes Ziel, Multiplikator nach Bedarf (bis Triple).
//   cutthroat: das offene Ziel, das die meisten Gegner noch offen haben. Dort gibt es bis zum Schließen Punkte, also zuerst schließen.
export function chooseCricketAim(s, pIdx) {
  const p = s.players[pIdx];
  const open = CRICKET_TARGETS.filter(t => p.marks[t] < 3);
  if (open.length === 0) return { num: 25, mult: 1 };
  let t = open[0];
  if (s.variant === 'cutthroat') {
    // Zuerst die Ziele, die noch die meisten Gegner offen haben: so gibt es für sie keine Punkte mehr
    const openOpp = (x) => s.players.filter((o, i) => i !== pIdx && o.marks[x] < 3).length;
    t = open.reduce((best, x) => (openOpp(x) > openOpp(best) ? x : best), open[0]);
  }
  const need = 3 - p.marks[t];
  const mult = t === 25 ? (need >= 2 ? 2 : 1) : Math.min(3, need);
  return { num: t, mult };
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
    const neu = next.botModell === 4, pick = neu ? waehleCricket(next, next.turn) : chooseCricketAim(next, next.turn);
    const res = neu ? wirfModus4(next, p, pick) : botThrow({ algo: next.rng.algo, state: next.rng.state }, p, { num: pick.num, mult: pick.mult });
    next.rng = res.rng;
    num = res.dart.num; mult = res.dart.mult;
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
  assertKeys(data, TOP, 'Cricket-Speicherstand', TOP.filter(k => k !== 'history' && k !== 'seed' && k !== 'botModell'));
  if (!Array.isArray(data.log)) throw new TypeError('Cricket-Protokoll: Liste erwartet');
  let st = createCricket({ variant: data.variant, botModell: data.botModell, seed: data.seed ?? 1, players: data.players.map(p => ({ name: p.name, bot: p.bot, type: p.type })) });
  for (const e of data.log) {
    if (!isPlainObject(e)) throw new TypeError('Cricket-Protokoll: Eintrag ungültig');
    if (st.finished) throw new Error('Speicherstand nicht verifiziert: Eintrag nach Spielende');
    st = st.players[st.turn].bot != null ? throwCricket(st, null) : throwCricket(st, { num: e.num, mult: e.mult });
  }
  const same = JSON.stringify({ ...st, history: [] }) === JSON.stringify({ ...data, history: [] });
  if (!same) throw new Error('Cricket-Speicherstand nicht verifiziert');
  return { ...data, history: [] };
}
