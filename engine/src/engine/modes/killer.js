// Killer: jeder Spieler bekommt ein eigenes Feld (1–20, zufällig und eindeutig).
// Regeln (Entscheidungen, siehe GAME-RULES.md):
//   - Start mit 5 Leben. Wer sein eigenes Feld als Doppel trifft, wird Killer. Das gilt nur einmal.
//   - Killer kostet ein Leben, wenn er das Doppel eines Gegners mit Leben trifft.
//   - Killer, die ihr eigenes Doppel treffen, passiert nichts. Single und Triple zählen nie.
//   - Wer auf 0 Leben fällt, scheidet aus. Der letzte verbleibende Spieler gewinnt.
// Die Feldzuteilung läuft über den Zustands-RNG und ist daher reproduzierbar.
import { nextRandom, validateRng } from '../rng.js';
import { isInt, isPlainObject, assertKeys } from '../validate.js';
import { fork, restore } from './history.js';
import { formen, botSpec, botThrow } from './bot-profile.js';
import { wirfModus4, waehleKiller } from '../bot4.js';

export const KILLER_FORMAT = 1;
export const KILLER_LIVES = 5;
const MAX_PLAYERS = 8;
const TOP = ['format', 'game', 'players', 'turn', 'visitDarts', 'finished', 'winner', 'rng', 'initRng', 'seed', 'history', 'log', 'botModell'];

export function createKiller({ players, seed = 1, botModell = null } = {}) {
  if (!Array.isArray(players) || players.length < 2 || players.length > MAX_PLAYERS) throw new RangeError('Killer braucht 2–8 Spieler');
  if (!isInt(seed, 0, 2 ** 32 - 1)) throw new RangeError('seed: 0–2^32-1');
  const ps = players.map((p, i) => {
    if (!isPlainObject(p)) throw new TypeError('Spieler: Objekt erwartet');
    const name = typeof p.name === 'string' && p.name.trim() ? p.name.trim().slice(0, 40) : `Spieler ${i + 1}`;
    const { bot, type } = botSpec(p);
    return { name, bot, type, form: 1, number: 0, lives: KILLER_LIVES, killer: false };
  });
  const { rng, initRng } = formen(ps, seed, botModell);
  // Felder zuteilen: Fisher-Yates über 1..20 mit dem Zustands-RNG (nach den Tagesformen)
  const fields = Array.from({ length: 20 }, (_, i) => i + 1);
  const r = validateRng({ algo: rng.algo, state: rng.state });
  for (let i = fields.length - 1; i > 0; i--) {
    const j = Math.floor(nextRandom(r) * (i + 1));
    [fields[i], fields[j]] = [fields[j], fields[i]];
  }
  ps.forEach((p, i) => { p.number = fields[i]; });
  return {
    format: KILLER_FORMAT, game: 'killer', players: ps, turn: 0, visitDarts: 0,
    finished: false, winner: null,
    rng: { algo: r.algo, state: r.state }, initRng,
    seed, history: [], log: [], ...(botModell ? { botModell } : {}),
  };
}

function alive(s) { return s.players.map((p, i) => i).filter(i => s.players[i].lives > 0); }

function nextAlive(s, from) {
  for (let k = 1; k <= s.players.length; k++) {
    const i = (from + k) % s.players.length;
    if (s.players[i].lives > 0) return i;
  }
  return from;
}

export function throwKiller(s, input) {
  if (s.finished) throw new Error('Spiel ist beendet');
  const next = fork(s);
  const p = next.players[next.turn];
  let num = 0, mult = 0;
  if (p.bot == null) {
    if (!isPlainObject(input)) throw new TypeError('Dart: Objekt erwartet');
    if (!(input.num === 0 && input.mult === 0)) {
      if (!isInt(input.num, 1, 25) || !isInt(input.mult, 1, 3)) throw new RangeError('Dart: ungültiges Feld');
      if (input.num === 25 && input.mult === 3) throw new RangeError('Dart: Triple-Bull gibt es nicht');
      if (input.num !== 25 && input.num > 20) throw new RangeError('Dart: ungültiges Feld');
      num = input.num; mult = input.mult;
    }
  } else {
    // Ziel: vor Killer das eigene Feld als Doppel; als Killer das Doppel des nächsten lebenden Gegners (feste Reihenfolge)
    const others = alive(next).filter(i => i !== next.turn);
    let aim = { num: p.number, mult: 2 };
    if (p.killer && others.length) {
      const after = others.filter(i => i > next.turn);
      const pickIdx = (after.length ? after[0] : others[0]);
      aim = { num: next.players[pickIdx].number, mult: 2 };
    }
    const res = next.botModell === 4 ? wirfModus4(next, p, waehleKiller(next, next.turn)) : botThrow({ algo: next.rng.algo, state: next.rng.state }, p, aim);
    next.rng = res.rng;
    if (res.dart.num !== 0) { num = res.dart.num; mult = res.dart.mult; }
  }
  if (mult === 2) {
    if (!p.killer && num === p.number) p.killer = true;
    else if (p.killer) {
      const victim = next.players.findIndex((o, i) => i !== next.turn && o.lives > 0 && o.number === num);
      if (victim >= 0) next.players[victim].lives -= 1;
    }
  }
  next.visitDarts += 1;
  next.log.push({ player: next.turn, num, mult, visitDart: next.visitDarts });
  const left = alive(next);
  if (left.length === 1) { next.finished = true; next.winner = left[0]; }
  if (!next.finished && next.visitDarts >= 3) {
    next.visitDarts = 0;
    next.turn = nextAlive(next, next.turn);
  }
  return next;
}

export function playBotKillerVisit(s) {
  let st = s;
  if (st.finished || st.players[st.turn].bot == null) return st;
  for (let i = 0; i < 3 && !st.finished; i++) st = throwKiller(st, null);
  return st;
}

export function undoKiller(s) {
  return restore(s);
}

export function exportKiller(s) { return structuredClone(s); }

export function importKiller(data) {
  if (!isPlainObject(data)) throw new TypeError('Killer-Speicherstand: Objekt erwartet');
  if (data.format !== KILLER_FORMAT) throw new RangeError(`Killer-Format ${data.format} wird nicht unterstützt`);
  assertKeys(data, TOP, 'Killer-Speicherstand', TOP.filter(k => k !== 'history' && k !== 'seed' && k !== 'botModell'));
  if (!Array.isArray(data.log)) throw new TypeError('Killer-Protokoll: Liste erwartet');
  let st = createKiller({ players: data.players.map(p => ({ name: p.name, bot: p.bot, type: p.type })), seed: data.seed ?? 1, botModell: data.botModell });
  for (const e of data.log) {
    if (!isPlainObject(e)) throw new TypeError('Killer-Protokoll: Eintrag ungültig');
    if (st.finished) throw new Error('Speicherstand nicht verifiziert: Eintrag nach Spielende');
    st = st.players[st.turn].bot != null ? throwKiller(st, null) : throwKiller(st, { num: e.num, mult: e.mult });
  }
  const same = JSON.stringify({ ...st, history: [] }) === JSON.stringify({ ...data, history: [] });
  if (!same) throw new Error('Killer-Speicherstand nicht verifiziert');
  return { ...data, history: [] };
}
