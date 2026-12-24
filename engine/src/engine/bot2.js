// Computergegner 2.0 für X01 (Engine 0.10.0). Versioniert: nur Matches mit config.botVersion === 2 nutzen diese Logik.
// Matches ohne botVersion (Version 1) laufen unverändert über bot.js.
//
// Modell (Annahmen, NICHT gegen echte Spieler kalibriert):
//   Trefferwahrscheinlichkeit auf das Ziel: acc = clamp(base(L) × Feldfaktor × Typfaktor × Tagesform, 0,02, 0,95)
//     base(L)      = CALIBRATION_V2 (siehe unten)
//     Feldfaktor   = Single 1 · Double 0,62 · Triple 0,55 · Bull (25, Double) 0,60
//   Fehlwurf (vier Zufallszahlen je Dart, immer verbraucht):
//     Treffer ⇒ Ziel. Sonst bei Bull: 50 % Single-Bull, sonst Fehlwurf (MISS).
//     Sonst mit Anteil nb(L) = 0,42 − 0,02 × (L − 1): Single des Nachbarsegments (Seite per Zufall).
//     Sonst bei Double/Triple: Single des gleichen Segments mit 50 %, sonst MISS.
//   Spielertypen (Typfaktoren, Streuung der Tagesform) wie in modes/bot-profile.js, plus taktische Präferenzen (TYPE_TACTICS).
//   Zielwahl je Dart (keine Zufallszahlen): Erwartungswert über alle 60 Felder, siehe chooseAimV2.
import { BOARD, MISS, dart, allDarts } from './board.js';
import { outs, isFinish } from './checkout.js';
import { nextRandom, validateRng } from './rng.js';
import { drawForm, checkType } from './modes/bot-profile.js';
import { throwDelayMs } from './tuning.js';
import { isInt } from './validate.js';

export const BOT_VERSION = 2;

export const LEVEL_NAMES = Object.freeze(['Rookie', 'Anfänger', 'Gelegenheitsspieler', 'Hobbyspieler', 'Fortgeschrittener',
  'Vereinsspieler', 'Ligaspieler', 'Experte', 'Profi', 'Weltklasse']);

// Feldfaktoren steigen mit der Stufe: Stufe 1 → Triple 0,50, Doppel 0,55, Bull 0,55; Stufe 10 → 0,60, 0,66, 0,62.
export const FIELD_RANGE = Object.freeze({
  triple: [0.50, 0.60], double: [0.55, 0.66], bull: [0.55, 0.62],
});

function fieldBase(kind, level) {
  const [lo, hi] = FIELD_RANGE[kind];
  return lo + (hi - lo) * (level - 1) / 9;
}

// Typfaktoren: Scoring (Triple), Doppel, Bull. Die Tagesform-Streuung kommt aus bot-profile.js (drawForm).
export const TYPE_TACTICS = Object.freeze({
  balanced:   { single: 1, double: 1, triple: 1, bull: 1, preferDouble: [20, 16, 8, 25, 18], safety: 0.5 },
  scorer:     { single: 1, double: 0.92, triple: 1.1, bull: 1, preferDouble: [20, 16, 8, 25, 18], safety: 0.3 },
  doubles:    { single: 1, double: 1.12, triple: 0.95, bull: 1.1, preferDouble: [16, 8, 4, 20, 2], safety: 0.6 },
  consistent: { single: 1, double: 1, triple: 1, bull: 1, preferDouble: [20, 16, 8, 25, 18], safety: 0.9 },
  streaky:    { single: 1, double: 1, triple: 1, bull: 1, preferDouble: [20, 16, 8, 25, 18], safety: 0.2 },
});

// Kalibrierung der Grundtrefferquote (tools/calibrate-v2.mjs). base(L) = base0 + step × (L − 1).
// Änderungen wirken nur auf neue Berechnungen; gespeicherte v2-Matches werden über Replay mit demselben Wert geprüft.
export const CALIBRATION_V2 = { base0: 0.10, step: 0.10 };

export function levelParamsV2(id, type = 'balanced') {
  if (!isInt(id, 1, 10)) throw new RangeError('Stufe 1–10');
  checkType(type);
  return { id, name: LEVEL_NAMES[id - 1], base: CALIBRATION_V2.base0 + CALIBRATION_V2.step * (id - 1), nb: 0.42 - 0.02 * (id - 1), type };
}

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

function fieldFactor(aim, tt, level) {
  if (aim.num === 25) return fieldBase('bull', level) * tt.bull;
  if (aim.mult === 1) return tt.single;
  if (aim.mult === 2) return fieldBase('double', level) * tt.double;
  return fieldBase('triple', level) * tt.triple;
}

// Trefferwahrscheinlichkeit für ein Ziel. p = { bot: Stufe, type, form }.
export function accuracyV2(p, aim) {
  const par = levelParamsV2(p.bot, p.type);
  const tt = TYPE_TACTICS[p.type];
  return clamp(par.base * fieldFactor(aim, tt, p.bot) * p.form, 0.02, 0.95);
}

// Ein Wurf. Verbraucht immer genau vier Zufallszahlen (auch wenn sie nicht gebraucht werden).
// Rückgabe: { dart, rng }.
export function throwV2(rngObj, p, aim) {
  const r = validateRng(rngObj);
  const u1 = nextRandom(r);
  const u2 = nextRandom(r);
  const u3 = nextRandom(r);
  const u4 = nextRandom(r);
  const par = levelParamsV2(p.bot, p.type);
  let d = MISS;
  if (u1 < accuracyV2(p, aim)) {
    d = dart(aim.num, aim.mult);
  } else if (aim.num === 25) {
    if (u2 < 0.5) d = dart(25, 1);
  } else if (u2 < par.nb) {
    const idx = BOARD.indexOf(aim.num);
    const side = u3 < 0.5 ? -1 : 1;
    // Ein Fehlwurf auf das Nachbarsegment landet im Single-Bereich (nicht im Triple/Double des Nachbarn).
    d = dart(BOARD[(idx + side + 20) % 20], 1);
  } else if (aim.mult > 1 && u4 < 0.5) {
    d = dart(aim.num, 1);
  }
  return { dart: d, rng: { algo: r.algo, state: r.state } };
}

// Bester Erwartungswert, dass ein Rest in k Darts ausgecheckt wird (Produkt der Trefferwahrscheinlichkeiten je Weg).
function finishProb(rem, end, k, p) {
  if (rem === 0) return 1;
  if (k < 1) return 0;
  let best = 0;
  for (const route of outs(rem, end, k)) {
    let pr = 1;
    for (const d of route) pr *= accuracyV2(p, { num: d.num, mult: d.mult });
    if (pr > best) best = pr;
  }
  return best;
}

// Wert eines Restes für den Erwartungswert: sicheres Finish in k Darts, sonst Vorbereitung auf die nächste Aufnahme.
function worth(rem, end, k, p, tt) {
  if (rem === 0) return 1;
  const now = finishProb(rem, end, k, p);
  if (now > 0) return now;
  // Vorbereitung: nächste Aufnahme mit drei Darts, Doppel-Präferenz belohnt, Restpunkte zählen wenig.
  const next = finishProb(rem, end, 3, p);
  const pref = outs(rem, end, 3)[0];
  const prefBonus = pref && tt.preferDouble.includes(pref[pref.length - 1].num) && pref[pref.length - 1].mult === 2 ? 1.05 : 1;
  return Math.min(0.99, next * 0.45 * prefBonus);
}

// Zielwahl für den nächsten Dart. state: { remaining, opened, start, end }; dartsLeft 1–3.
// ctx: { type, bot, form, opponentRemaining (optional) }. Keine Zufallszahlen.
export function chooseAimV2(state, dartsLeft, p) {
  if (!isInt(dartsLeft, 1, 3)) throw new RangeError('dartsLeft muss 1–3 sein');
  if (!state.opened) return state.start === 'double' ? dart(20, 2) : dart(20, 3);
  const tt = TYPE_TACTICS[p.type];
  const rem = state.remaining;
  const end = state.end;
  const k = dartsLeft - 1;
  // Gegner: bin ich hinten, suche ich eher das Finish (höherer Wert für sofortige Finishs); sonst mehr Sicherheit.
  const behind = p.opponentRemaining !== undefined && p.opponentRemaining < rem;
  let best = null;
  let bestVal = -Infinity;
  for (const T of allDarts()) {
    if (T.num === 0) continue;
    const pHit = accuracyV2(p, { num: T.num, mult: T.mult });
    const r = rem - T.points;
    let hitVal;
    if (r < 0 || (r === 0 && !isFinish(T, end)) || (r === 1 && end !== 'straight')) {
      hitVal = 0; // Bust: Aufnahme verloren
    } else {
      hitVal = worth(r, end, k, p, tt);
      if (r > 0 && r < rem) hitVal += 1e-4 * (rem - r) / rem;
    }
    const missVal = worth(rem, end, k, p, tt) * (1 - tt.safety * 0.1);
    let val = pHit * hitVal + (1 - pHit) * missVal;
    if (behind && r === 0) val += 0.05;
    if (val > bestVal + 1e-12 || (Math.abs(val - bestVal) <= 1e-12 && best && T.points > best.points)) {
      bestVal = val;
      best = T;
    }
  }
  return best ?? dart(20, 3);
}

// Assign Typ und Tagesform für Computergegner aus dem Match-Zufallszustand (feste Reihenfolge, je Computer ein Typ).
// Menschen erhalten keinen Typ und keine Zufallszahl. Rückgabe: neuer Zustand des Zufallsgenerators.
export function assignFormsV2(players, rng, types = []) {
  let cur = rng;
  players.forEach((p, i) => {
    if (p.bot == null) { p.type = null; p.form = 1; return; }
    p.type = checkType(types[i] ?? 'balanced');
    const d = drawForm(cur, p.type);
    p.form = d.form;
    cur = d.rng;
  });
  return cur;
}

// Eine Aufnahme eines Computers mit v2-Logik. api = { throwDart, currentPlayer } aus x01.js (keine Importe aus x01.js,
// damit es keine Zyklen gibt). limit: harte Dartgrenze wie in bot.js. Gibt die Protokollzeilen zurück.
export function playBotVisitV2(m, api, limit = null) {
  const p = api.currentPlayer(m);
  if (!p.bot) throw new Error('Am Zug ist kein Computer.');
  const visitAt = m.visitNo;
  const out = [];
  let guard = 0;
  while (!m.finished && m.visitNo === visitAt) {
    if (limit !== null && m.log.length >= limit) break;
    if (guard++ > 3) throw new Error('Aufnahme ohne Ende (interner Fehler)');
    const rngBefore = m.rng.state;
    const meta = botMeta(m, p);
    const aim = chooseAimV2({ remaining: p.remaining, opened: p.opened, start: m.config.start, end: m.config.end }, 3 - m.visitDarts, meta);
    const res = throwV2(m.rng, meta, aim);
    m.rng = res.rng;
    out.push(api.throwDart(m, res.dart, aim, { rngBefore }));
  }
  return out;
}

// Gegnerischer Rest: der kleinste Rest der übrigen Spieler mit noch offenem Scoring-Ziel.
function botMeta(m, p) {
  const others = m.players.filter((q) => q.index !== p.index);
  const oppRem = others.length ? Math.min(...others.map((q) => q.remaining)) : undefined;
  return { bot: p.bot, type: p.type, form: p.form, opponentRemaining: oppRem };
}

export { throwDelayMs };
