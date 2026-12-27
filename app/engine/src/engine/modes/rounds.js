// Punkte-Spiele mit festen Runden: Count Up, High Score, Halve It, Shanghai. Reine Daten, ohne DOM.
// Entscheidungen (siehe GAME-RULES.md):
//   countup:   8 Runden. Jeder Dart zählt seinen Feldwert (Bull 25, Bull-Double 50). Höchste Summe gewinnt.
//   highscore: 20 Runden, sonst wie countup.
//   halveit:   Ziele 15,16,17,18,19,20,Bull. Trifft ein Spieler das Ziel seiner Aufnahme nicht, halbiert sich seine Gesamtpunktzahl (abgerundet).
//              Treffer auf das Ziel zählen den Feldwert. Höchste Punktzahl nach 7 Runden gewinnt.
//   shanghai:  20 Runden, Ziel = Rundenzahl. Treffer zählen Feldwert (Ziel × Multiplikator). Single, Double und Triple
//              des Ziels in derselben Aufnahme ergeben Shanghai: sofortiger Sieg.
import { validateRng } from '../rng.js';
import { isInt, isPlainObject, assertKeys } from '../validate.js';
import { fork, restore } from './history.js';
import { formen, botSpec, botThrow } from './bot-profile.js';
import { wirfModus4, waehleRunden } from '../bot4.js';

export const ROUND_GAMES = Object.freeze(['countup', 'highscore', 'halveit', 'shanghai']);
export const ROUNDS_FORMAT = 1;
const MAX_PLAYERS = 8;
const ROUNDS = Object.freeze({ countup: 8, highscore: 20, halveit: 7, shanghai: 20 });
const HALVE_TARGETS = Object.freeze([15, 16, 17, 18, 19, 20, 25]);
const TOP = ['format', 'game', 'rounds', 'players', 'round', 'turn', 'visitDarts', 'finished', 'winner', 'rng', 'initRng', 'seed', 'history', 'log', 'botModell'];

function targetFor(game, round) {
  if (game === 'halveit') return HALVE_TARGETS[round];
  if (game === 'shanghai') return round + 1;
  return null;
}

function valueOf(num, mult) {
  if (num === 0) return 0;
  if (num === 25) return mult === 2 ? 50 : 25;
  return num * mult;
}

export function createRounds({ game, players, seed = 1, botModell = null } = {}) {
  if (!ROUND_GAMES.includes(game)) throw new RangeError(`unbekanntes Spiel: ${game}`);
  if (!Array.isArray(players) || players.length < 1 || players.length > MAX_PLAYERS) throw new RangeError('Spieleranzahl 1–8');
  if (!isInt(seed, 0, 2 ** 32 - 1)) throw new RangeError('seed: 0–2^32-1');
  const ps = players.map((p, i) => {
    if (!isPlainObject(p)) throw new TypeError('Spieler: Objekt erwartet');
    const name = typeof p.name === 'string' && p.name.trim() ? p.name.trim().slice(0, 40) : `Spieler ${i + 1}`;
    const { bot, type } = botSpec(p);
    return { name, bot, type, form: 1, score: 0, visit: { hit: false, flags: [false, false, false] } };
  });
  const { rng, initRng } = formen(ps, seed, botModell);
  return {
    format: ROUNDS_FORMAT, game, rounds: ROUNDS[game], players: ps, round: 0, turn: 0, visitDarts: 0,
    finished: false, winner: null,
    rng: { algo: rng.algo, state: rng.state }, initRng,
    seed, history: [], log: [], ...(botModell ? { botModell } : {}),
  };
}

function endVisit(s, p) {
  if (s.game === 'halveit' && !p.visit.hit) p.score = Math.floor(p.score / 2);
  p.visit = { hit: false, flags: [false, false, false] };
}

export function throwRounds(s, input) {
  if (s.finished) throw new Error('Spiel ist beendet');
  const next = fork(s);
  const p = next.players[next.turn];
  const target = targetFor(next.game, next.round);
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
    // Ziel je Spiel: Countup/Highscore auf 20 als Triple, Shanghai auf das fehlende Feld, Halve It auf das Rundenziel
    let aim;
    if (target === null) aim = { num: 20, mult: 3 };
    else if (next.game === 'shanghai') aim = { num: target, mult: p.visit.flags.findIndex(f => !f) + 1 || 1 };
    else aim = { num: target, mult: target === 25 ? 2 : 3 };
    const res = next.botModell === 4 ? wirfModus4(next, p, waehleRunden(next, next.turn, target)) : botThrow({ algo: next.rng.algo, state: next.rng.state }, p, aim);
    next.rng = res.rng;
    if (res.dart.num !== 0) { num = res.dart.num; mult = res.dart.mult; }
  }
  if (num !== 0) {
    if (next.game === 'countup' || next.game === 'highscore') {
      p.score += valueOf(num, mult);
    } else if (num === target) {
      p.score += valueOf(num, mult);
      p.visit.hit = true;
      if (next.game === 'shanghai') p.visit.flags[mult - 1] = true;
    }
  }
  next.visitDarts += 1;
  next.log.push({ player: next.turn, round: next.round, target, num, mult, visitDart: next.visitDarts });
  const shanghai = next.game === 'shanghai' && p.visit.flags.every(Boolean);
  if (shanghai) {
    next.finished = true; next.winner = next.turn;
    return next;
  }
  if (next.visitDarts >= 3) {
    endVisit(next, p);
    next.visitDarts = 0;
    next.turn = (next.turn + 1) % next.players.length;
    if (next.turn === 0) {
      next.round += 1;
      if (next.round >= next.rounds) {
        next.finished = true;
        const best = Math.max(...next.players.map(q => q.score));
        const top = next.players.map((q, i) => i).filter(i => next.players[i].score === best);
        next.winner = top.length === 1 ? top[0] : null;
      }
    }
  }
  return next;
}

export function playBotRoundsVisit(s) {
  let st = s;
  if (st.finished || st.players[st.turn].bot == null) return st;
  for (let i = 0; i < 3 && !st.finished; i++) st = throwRounds(st, null);
  return st;
}

export function undoRounds(s) {
  return restore(s);
}

export function exportRounds(s) { return structuredClone(s); }

export function importRounds(data) {
  if (!isPlainObject(data)) throw new TypeError('Punktespiel-Speicherstand: Objekt erwartet');
  if (data.format !== ROUNDS_FORMAT) throw new RangeError(`Format ${data.format} wird nicht unterstützt`);
  assertKeys(data, TOP, 'Punktespiel-Speicherstand', TOP.filter(k => k !== 'history' && k !== 'seed' && k !== 'botModell'));
  if (!Array.isArray(data.log)) throw new TypeError('Protokoll: Liste erwartet');
  let st = createRounds({ game: data.game, players: data.players.map(p => ({ name: p.name, bot: p.bot, type: p.type })), seed: data.seed ?? 1, botModell: data.botModell });
  for (const e of data.log) {
    if (!isPlainObject(e)) throw new TypeError('Protokoll: Eintrag ungültig');
    if (st.finished) throw new Error('Speicherstand nicht verifiziert: Eintrag nach Spielende');
    st = st.players[st.turn].bot != null ? throwRounds(st, null) : throwRounds(st, { num: e.num, mult: e.mult });
  }
  const same = JSON.stringify({ ...st, history: [] }) === JSON.stringify({ ...data, history: [] });
  if (!same) throw new Error('Punktespiel-Speicherstand nicht verifiziert');
  return { ...data, history: [] };
}
