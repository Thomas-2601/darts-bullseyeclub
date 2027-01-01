// Around the Clock: Standard, Double, Triple. Reine Daten, ohne DOM.
// Ziele: 1..20, danach Bull (25). Ein Treffer rückt einen Schritt vor.
//   standard: jeder Treffer auf das Zielfeld zählt (Single, Double oder Triple)
//   double:   nur Doppel zählen; Bull zählt als Bull (50)
//   triple:   nur Dreifache zählen; es gibt kein Triple-Bull, daher zählt der Bull (50) für das letzte Ziel
// Eine Aufnahme hat höchstens 3 Darts. Wer zuerst den Bull trifft, gewinnt.
import { validateRng } from '../rng.js';
import { MISS, dart } from '../board.js';
import { assertKeys, isInt, isPlainObject } from '../validate.js';
import { fork, restore } from './history.js';
import { formen, botSpec, botThrow } from './bot-profile.js';
import { wirfModus4, waehleAtc } from '../bot4.js';

export const ATC_VARIANTS = Object.freeze(['standard', 'double', 'triple']);
export const ATC_FORMAT = 1;
export const ATC_TARGETS = Object.freeze([...Array.from({ length: 20 }, (_, i) => i + 1), 25]);
const MAX_PLAYERS = 8;
const ATC_TOP = ['format', 'variant', 'players', 'turn', 'visitDarts', 'finished', 'winner', 'rng', 'initRng', 'seed', 'history', 'log', 'botModell'];

function targetDart(variant, num) {
  if (num === 25) return dart(25, 2); // Bull (50)
  if (variant === 'triple') return dart(num, 3);
  if (variant === 'double') return dart(num, 2);
  return dart(num, 1);
}

function isHit(variant, target, d) {
  if (!d || d.num !== target.num || d.mult < 1) return false;
  if (target.num === 25) return d.mult === 2 || (variant === 'standard' && d.mult === 1);
  if (variant === 'double') return d.mult === 2;
  if (variant === 'triple') return d.mult === 3;
  return true;
}

function validDart(d) {
  if (!isPlainObject(d)) throw new TypeError('Dart: Objekt erwartet');
  if (d.num === 0 && d.mult === 0) return;
  if (!isInt(d.num, 1, 25) || !isInt(d.mult, 1, 3)) throw new RangeError('Dart: ungültiges Feld');
  if (d.num === 25 && d.mult === 3) throw new RangeError('Dart: Triple-Bull gibt es nicht');
  if (d.num !== 25 && d.num > 20) throw new RangeError('Dart: ungültiges Feld');
}

export function createAtc({ variant = 'standard', players, seed = 1, botModell = null } = {}) {
  if (!ATC_VARIANTS.includes(variant)) throw new RangeError(`unbekannte Variante: ${variant}`);
  if (!Array.isArray(players) || players.length < 1 || players.length > MAX_PLAYERS) throw new RangeError('Spieleranzahl 1–8');
  if (!isInt(seed, 0, 2 ** 32 - 1)) throw new RangeError('seed: 0–2^32-1');
  const ps = players.map((p, i) => {
    if (!isPlainObject(p)) throw new TypeError('Spieler: Objekt erwartet');
    const name = typeof p.name === 'string' && p.name.trim() ? p.name.trim().slice(0, 40) : `Spieler ${i + 1}`;
    const { bot, type } = botSpec(p);
    return { name, bot, type, form: 1, targetIdx: 0, darts: 0 };
  });
  const { rng, initRng } = formen(ps, seed, botModell);
  return {
    format: ATC_FORMAT, variant, players: ps, turn: 0, visitDarts: 0,
    finished: false, winner: null, rng: { algo: rng.algo, state: rng.state }, initRng,
    seed, history: [], log: [], ...(botModell ? { botModell } : {}),
  };
}


export function currentTarget(s) {
  return ATC_TARGETS[s.players[s.turn].targetIdx];
}

// Ein Dart für einen Spieler. Menschen liefern das Feld; Computergegner würfeln mit dem Zustands-RNG.
export function throwAtc(s, input) {
  if (s.finished) throw new Error('Spiel ist beendet');
  const next = fork(s);
  const p = next.players[next.turn];
  const tnum = ATC_TARGETS[p.targetIdx];
  const target = targetDart(next.variant, tnum);
  let d;
  if (p.bot == null) {
    validDart(input);
    d = input.num === 0 ? MISS : dart(input.num, input.mult);
  } else {
    const res = next.botModell === 4 ? wirfModus4(next, p, waehleAtc(next, p, tnum)) : botThrow({ algo: next.rng.algo, state: next.rng.state }, p, target);
    d = res.dart;
    next.rng = res.rng;
  }
  const hit = isHit(next.variant, target, d);
  p.darts += 1;
  next.visitDarts += 1;
  if (hit) {
    p.targetIdx += 1;
    if (p.targetIdx >= ATC_TARGETS.length) {
      next.finished = true;
      next.winner = next.turn;
    }
  }
  next.log.push({ player: next.turn, target: tnum, hit, num: d.num, mult: d.mult, visitDart: next.visitDarts });
  if (!next.finished && (next.visitDarts >= 3)) {
    next.visitDarts = 0;
    next.turn = (next.turn + 1) % next.players.length;
  }
  return next;
}

// Genau eine Aufnahme des aktuellen Computergegners (bis zu 3 Darts, dann ist der nächste dran).
export function playBotAtcVisit(s) {
  let st = s;
  if (st.finished || st.players[st.turn].bot == null) return st;
  for (let i = 0; i < 3 && !st.finished; i++) st = throwAtc(st, null);
  return st;
}

// Letzten Dart zurücknehmen. Gibt null zurück, wenn es nichts gibt.
export function undoAtc(s) {
  return restore(s);
}

export function exportAtc(s) {
  return structuredClone(s);
}

export function importAtc(data) {
  if (!isPlainObject(data)) throw new TypeError('ATC-Speicherstand: Objekt erwartet');
  if (data.format !== ATC_FORMAT) throw new RangeError(`ATC-Format ${data.format} wird nicht unterstützt`);
  assertKeys(data, ATC_TOP, 'ATC-Speicherstand', ATC_TOP.filter(k => k !== 'history' && k !== 'seed' && k !== 'botModell'));
  const fresh = createAtc({ variant: data.variant, botModell: data.botModell, seed: data.seed ?? 1, players: data.players.map(p => ({ name: p.name, bot: p.bot, type: p.type ?? null })) });
  // Gespeicherte Dartfolge wird erneut ausgeführt und mit dem Stand verglichen.
  let st = { ...fresh, initRng: fresh.initRng };
  for (const e of data.log) {
    if (!isPlainObject(e)) throw new TypeError('ATC-Protokoll: Eintrag ungültig');
    if (st.finished) throw new Error('Speicherstand nicht verifiziert: Eintrag nach Spielende');
    if (st.players[st.turn].bot != null) {
      st = throwAtc(st, null);
    } else {
      st = throwAtc(st, { num: e.num, mult: e.mult });
    }
  }
  const same = JSON.stringify({ ...st, history: [] }) === JSON.stringify({ ...data, history: [] });
  if (!same) throw new Error('ATC-Speicherstand nicht verifiziert');
  return { ...data, history: [] };
}
