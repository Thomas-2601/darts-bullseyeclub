// 121-Checkout-Training mit Ladder-Regel (Trainingsmodus checkout-121, siehe GAME-RULES.md).
//   - Bereich 101 bis 170 (nur finishbare Restzahlen, Double-Out, höchstens 3 Darts je Ziel).
//   - Start: Ziel 121. Ein Versuch hat 9 Dart-Slots, das Training hat 10 Versuche.
//   - Erfolg (Finish mit Double auf 0): das nächste Ziel ist die nächsthöhere finishbare Restzahl (+1 in der Liste).
//   - Misserfolg (9 geworfene Darts ohne Finish): das nächste Ziel ist die nächstniedrigere finishbare Restzahl.
//   - Am Rand bleibt das Ziel: über 170 und unter 101 wird nicht weitergeschoben.
//   - Bust (Rest unter 0, Rest 1, oder 0 ohne Doppel): setzt nur die laufende Aufnahme zurück. Der Rest der Aufnahme
//     entfällt, die Restzahl kehrt zum Stand vor der Aufnahme zurück. Die bereits geworfenen Darts zählen zu den 9 Slots.
//   - Ein Versuch geht weiter, bis er gewonnen oder die 9 Slots verbraucht sind.
import { dart } from '../board.js';
import { outs, isFinish } from '../checkout.js';
import { isInt, isPlainObject, assertKeys } from '../validate.js';
import { fork, restore } from './history.js';
import { assignForms, botSpec, botThrow } from './bot-profile.js';

export const LADDER_FORMAT = 1;
export const LADDER_MIN = 101;
export const LADDER_MAX = 170;
export const LADDER_START = 121;
export const LADDER_SLOTS = 9;
export const LADDER_ATTEMPTS = 10;
const TOP = ['format', 'game', 'min', 'max', 'start', 'attempts', 'attempt', 'target', 'rem', 'attemptDarts', 'visitDarts', 'visitStart', 'results', 'finished', 'winner', 'player', 'rng', 'initRng', 'seed', 'history', 'log'];

// Finishbare Restzahlen im Bereich 101..170 (Double-Out, höchstens 3 Darts), aufsteigend.
export const FINISHABLE = Object.freeze(
  Array.from({ length: LADDER_MAX - LADDER_MIN + 1 }, (_, i) => i + LADDER_MIN).filter(r => outs(r, 'double', 3).length > 0),
);

function valueOf(num, mult) {
  if (num === 0) return 0;
  if (num === 25) return mult === 2 ? 50 : 25;
  return num * mult;
}

export function nextUp(target) {
  return FINISHABLE.find(f => f > target) ?? target;
}

export function nextDown(target) {
  let best = target;
  for (const f of FINISHABLE) { if (f < target) best = f; else break; }
  return best;
}

export function createLadder121({ attempts = LADDER_ATTEMPTS, bot = null, type = null, seed = 1 } = {}) {
  if (!isInt(attempts, 1, 100)) throw new RangeError('attempts: 1–100');
  if (!FINISHABLE.includes(LADDER_START)) throw new RangeError('Start 121 ist nicht finishbar');
  const { bot: b, type: t } = botSpec({ bot, type });
  const ps = [{ name: 'Training', bot: b, type: t, form: 1 }];
  const { rng, initRng } = assignForms(ps, seed);
  return {
    format: LADDER_FORMAT, game: 'checkout-121', min: LADDER_MIN, max: LADDER_MAX, start: LADDER_START,
    attempts, attempt: 0, target: LADDER_START, rem: LADDER_START,
    attemptDarts: 0, visitDarts: 0, visitStart: LADDER_START, results: [],
    finished: false, winner: null, player: ps[0],
    rng: { algo: rng.algo, state: rng.state }, initRng,
    seed, history: [], log: [],
  };
}

function startVisit(s) {
  s.visitDarts = 0;
  s.visitStart = s.rem;
}

// Versuch abschließen: ok = Erfolg (Ziel rückt eine finishbare Restzahl nach oben), sonst eine nach unten.
function endAttempt(s, ok) {
  s.results.push({ attempt: s.attempt, target: s.target, ok, darts: s.attemptDarts });
  s.target = ok ? nextUp(s.target) : nextDown(s.target);
  s.attempt += 1;
  s.rem = s.target;
  s.attemptDarts = 0;
  startVisit(s);
  if (s.attempt >= s.attempts) s.finished = true;
}

export function throwLadder(s, input) {
  if (s.finished) throw new Error('Training ist beendet');
  const next = fork(s);
  let num = 0, mult = 0;
  if (next.player.bot == null) {
    if (!isPlainObject(input)) throw new TypeError('Dart: Objekt erwartet');
    if (!(input.num === 0 && input.mult === 0)) {
      if (!isInt(input.num, 1, 25) || !isInt(input.mult, 1, 3)) throw new RangeError('Dart: ungültiges Feld');
      if (input.num === 25 && input.mult === 3) throw new RangeError('Dart: Triple-Bull gibt es nicht');
      if (input.num !== 25 && input.num > 20) throw new RangeError('Dart: ungültiges Feld');
      num = input.num; mult = input.mult;
    }
  } else {
    // Ziel des Bots: erster Dart der besten Route mit den verbleibenden Slots, sonst auf 20 (Triple)
    const slotsLeft = LADDER_SLOTS - next.attemptDarts;
    const route = outs(next.rem, 'double', Math.min(3, slotsLeft))[0];
    const aim = route ? route[0] : { num: 20, mult: 3 };
    const res = botThrow({ algo: next.rng.algo, state: next.rng.state }, next.player, aim);
    next.rng = res.rng;
    num = res.dart.num; mult = res.dart.mult;
  }

  const before = next.rem;
  const after = before - valueOf(num, mult);
  next.attemptDarts += 1;
  next.visitDarts += 1;
  const throwDart = num !== 0 ? dart(num, mult) : null;
  const finish = throwDart !== null && after === 0 && isFinish(throwDart, 'double');
  const bust = throwDart !== null && !finish && (after < 0 || after === 0 || after === 1);
  next.log.push({ attempt: next.attempt, num, mult, rem: before, outcome: finish ? 'finish' : bust ? 'bust' : null, visitDart: next.visitDarts });

  if (finish) {
    next.rem = 0;
    endAttempt(next, true);
    return next;
  }
  if (bust) {
    // Nur die Aufnahme zurücksetzen: Restzahl zum Stand vor der Aufnahme, Rest der Aufnahme entfällt
    next.rem = next.visitStart;
    if (next.attemptDarts >= LADDER_SLOTS) { endAttempt(next, false); return next; }
    startVisit(next);
    return next;
  }
  if (throwDart !== null) next.rem = after;
  if (next.attemptDarts >= LADDER_SLOTS) { endAttempt(next, false); return next; }
  if (next.visitDarts >= 3) startVisit(next);
  return next;
}

// Empfohlener Finish-Weg für die aktuelle Restzahl mit den verbleibenden Slots des Versuchs.
export function suggestRoute(s) {
  const left = LADDER_SLOTS - s.attemptDarts;
  const r = outs(s.rem, 'double', Math.min(3, left));
  return r.length ? r[0] : null;
}

// Eine Aufnahme des Bots: bis zu drei Darts, bis die Aufnahme endet (Bust oder drei Darts) oder der Versuch.
export function playBotLadderVisit(s) {
  let st = s;
  if (st.finished || st.player.bot == null) return st;
  const attempt = st.attempt;
  do {
    st = throwLadder(st, null);
  } while (!st.finished && st.attempt === attempt && st.visitDarts !== 0);
  return st;
}

export function undoLadder(s) { return restore(s); }

export function exportLadder(s) { return structuredClone(s); }

export function importLadder(data) {
  if (!isPlainObject(data)) throw new TypeError('121-Speicherstand: Objekt erwartet');
  if (data.format !== LADDER_FORMAT) throw new RangeError(`121-Format ${data.format} wird nicht unterstützt`);
  assertKeys(data, TOP, '121-Speicherstand', TOP.filter(k => k !== 'history' && k !== 'seed'));
  if (!Array.isArray(data.log)) throw new TypeError('121-Protokoll: Liste erwartet');
  let st = createLadder121({ attempts: data.attempts, bot: data.player?.bot ?? null, type: data.player?.type ?? null, seed: data.seed ?? 1 });
  for (const e of data.log) {
    if (!isPlainObject(e)) throw new TypeError('121-Protokoll: Eintrag ungültig');
    if (st.finished) throw new Error('Speicherstand nicht verifiziert: Eintrag nach Trainingsende');
    st = st.player.bot != null ? throwLadder(st, null) : throwLadder(st, { num: e.num, mult: e.mult });
  }
  const same = JSON.stringify({ ...st, history: [] }) === JSON.stringify({ ...data, history: [] });
  if (!same) throw new Error('121-Speicherstand nicht verifiziert');
  return { ...data, history: [] };
}
