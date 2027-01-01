// Computergegner 3.0 (Engine 0.11.0, AP 01). Versioniert: nur Matches mit config.botVersion === 3.
// Versionen 1 (bot.js) und 2 (bot2.js) bleiben unverändert und werden nicht neu berechnet.
//
// MODELLANNAHMEN (keine Messdaten echter Spieler; siehe docs/AI-SYSTEM-0.11.0.md):
//  - Grundtrefferquote je Stufe wie in bot2.js (CALIBRATION_V3, gleiche Werte wie v2).
//  - Feldfaktoren je Persönlichkeit für Single, Double, Triple, Bull.
//  - Segmentstreuung: je Persönlichkeit und Segment ein fester Faktor in ±5 % (deterministisch, aus Hash).
//  - Tagesform je Computer einmal pro Match (0,82–1,18 je nach Persönlichkeit).
//  - Aufnahmeschwankung: je Aufnahme ein Faktor aus einem Hash des Match-Startzustands, Aufnahmenummer und Spieler.
//    Kein Verbrauch des Zufallsgenerators, daher bleibt der Dart-Zufallszustand vom v2-Muster unverändert.
//  - Drucksituation: liegt der Computer hinter dem gegnerischen Rest und der Gegner ist unter 170, sinkt die Quote
//    um (1 − Druckfaktor). Druckresistente Persönlichkeiten verlieren dabei nicht.
//  - Checkout-Fähigkeit: multipliziert Doppelfelder, wenn der eigene Rest ≤ 170 ist.
//  - Vier Zufallszahlen je Dart (wie v2). Eine Entscheidung benutzt keine Zeit und keine externen Quellen.
import { BOARD, MISS, dart, allDarts } from './board.js';
import { outs, isFinish } from './checkout.js';
import { nextRandom, validateRng } from './rng.js';
import { isInt } from './validate.js';

export const BOT_VERSION_3 = 3;

// Zehn Persönlichkeiten. Parameter sind Modellannahmen.
//   single/double/triple/bull: Feldfaktoren · prefer: bevorzugte Doppel (Feldnummern) · aggression 0–1 (Scoring-Gewicht)
//   safety 0–1 (Abneigung gegen Bust) · checkout: Faktor auf Doppelfelder bei Finish · amp: Tagesform-Streuung
//   noise: Aufnahmeschwankung (±) · pressure: Faktor unter Druck (1 = keine Verschlechterung) · delay: Wurfdauerfaktor
export const PERSONAS = Object.freeze({
  balanced:   { name: 'Ausgewogener Spieler',         single: 1,    double: 1,    triple: 1,    bull: 1,    prefer: [20, 16, 8, 25, 18], aggression: 0.5, safety: 0.5, checkout: 1,    amp: 0.06, noise: 0.03, pressure: 0.97, delay: 1 },
  scorer:     { name: 'Scoring-Spezialist',           single: 1,    double: 0.92, triple: 1.12, bull: 1,    prefer: [20, 16, 8, 25, 18], aggression: 0.9, safety: 0.3, checkout: 0.92, amp: 0.08, noise: 0.04, pressure: 0.96, delay: 1 },
  doubles:    { name: 'Doppel-Spezialist',            single: 1,    double: 1.12, triple: 0.95, bull: 1.1,  prefer: [16, 8, 4, 20, 2],   aggression: 0.4, safety: 0.6, checkout: 1.12, amp: 0.06, noise: 0.03, pressure: 0.97, delay: 1 },
  consistent: { name: 'Konstanter Spieler',           single: 1,    double: 1,    triple: 1,    bull: 1,    prefer: [20, 16, 8, 25, 18], aggression: 0.5, safety: 0.6, checkout: 1,    amp: 0.02, noise: 0.01, pressure: 0.98, delay: 1 },
  streaky:    { name: 'Unbeständiger Spieler',        single: 1,    double: 1,    triple: 1,    bull: 1,    prefer: [20, 16, 8, 25, 18], aggression: 0.6, safety: 0.2, checkout: 1,    amp: 0.18, noise: 0.08, pressure: 0.92, delay: 1 },
  tactician:  { name: 'Taktiker',                     single: 1,    double: 1.04, triple: 1,    bull: 1,    prefer: [20, 16, 8, 4, 2],   aggression: 0.3, safety: 0.9, checkout: 1.08, amp: 0.05, noise: 0.03, pressure: 0.97, delay: 1.1 },
  finisher:   { name: 'Aggressiver Finisher',         single: 1,    double: 1.05, triple: 1.03, bull: 1.05, prefer: [20, 16, 25, 8, 12], aggression: 0.7, safety: 0.1, checkout: 1.1, amp: 0.07, noise: 0.05, pressure: 0.99, delay: 0.9 },
  safe:       { name: 'Sicherheitsorientierter Spieler', single: 1.02, double: 0.98, triple: 0.94, bull: 0.98, prefer: [20, 8, 16, 25, 18], aggression: 0.2, safety: 1, checkout: 0.98, amp: 0.03, noise: 0.02, pressure: 0.98, delay: 1.2 },
  pressure:   { name: 'Druckresistenter Spieler',     single: 1,    double: 1,    triple: 1,    bull: 1,    prefer: [20, 16, 8, 25, 18], aggression: 0.6, safety: 0.5, checkout: 1.02, amp: 0.05, noise: 0.03, pressure: 1, delay: 1 },
  fast:       { name: 'Schneller Spieler',            single: 0.98, double: 0.97, triple: 0.97, bull: 0.97, prefer: [20, 16, 8, 25, 18], aggression: 0.8, safety: 0.2, checkout: 0.97, amp: 0.05, noise: 0.05, pressure: 0.95, delay: 0.6 },
});
export const PERSONA_IDS = Object.freeze(Object.keys(PERSONAS));

// Kalibrierung wie in bot2.js. base(L) = base0 + step × (L − 1). Feldgrenzen steigen mit der Stufe.
export const CALIBRATION_V3 = { base0: 0.10, step: 0.10 };
export const FIELD_RANGE_V3 = Object.freeze({ triple: [0.50, 0.60], double: [0.55, 0.66], bull: [0.55, 0.62] });

function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

export function checkPersona(id) {
  if (!PERSONA_IDS.includes(id)) throw new RangeError(`Persönlichkeit „${id}“ unbekannt (erlaubt: ${PERSONA_IDS.join(', ')})`);
  return id;
}

// Deterministischer Hash in [0,1) aus ganzen Zahlen.
export function hash01(...parts) {
  let h = 2166136261;
  for (const v of parts) {
    h ^= Number(v) >>> 0;
    h = Math.imul(h, 16777619) >>> 0;
    h ^= h >>> 13;
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507) >>> 0;
  return (h >>> 0) / 4294967296;
}

// Segmentstreuung je Persönlichkeit: fester Faktor 0,95–1,05 je Segment (Modellannahme).
export function segmentBias(personaId, num) {
  const idx = PERSONA_IDS.indexOf(personaId);
  return 1 + 0.05 * (hash01(idx + 1, num, 7919) * 2 - 1);
}

function fieldBase(kind, level) {
  const [lo, hi] = FIELD_RANGE_V3[kind];
  return lo + (hi - lo) * (level - 1) / 9;
}

// Trefferquote für einen Dart. p = { bot, type (Persönlichkeit), form, visitForm, pressured, finishing }.
export function accuracyV3(p, aim) {
  const P = PERSONAS[checkPersona(p.type)];
  const base = CALIBRATION_V3.base0 + CALIBRATION_V3.step * (p.bot - 1);
  let field;
  if (aim.num === 25) field = fieldBase('bull', p.bot) * P.bull;
  else if (aim.mult === 1) field = P[aim.num === 25 ? 'bull' : 'single'];
  else if (aim.mult === 2) field = fieldBase('double', p.bot) * P.double * (p.finishing ? P.checkout : 1);
  else field = fieldBase('triple', p.bot) * P.triple;
  if (aim.num !== 25) field *= segmentBias(p.type, aim.num);
  const pressure = p.pressured ? P.pressure : 1;
  return clamp(base * field * p.form * (p.visitForm ?? 1) * pressure, 0.02, 0.95);
}

// Aufnahmefaktor: deterministisch aus Match-Startzustand, Aufnahmenummer und Spielerindex. Kein Zufallsverbrauch.
export function visitFormV3(p, initState, visitNo, playerIndex) {
  const P = PERSONAS[checkPersona(p.type)];
  return 1 + P.noise * (2 * hash01(initState, visitNo, playerIndex, 31) - 1);
}

// Ein Wurf: vier Zufallszahlen, Ergebnis { dart, rng }.
export function throwV3(rngObj, p, aim) {
  const r = validateRng(rngObj);
  const u1 = nextRandom(r), u2 = nextRandom(r), u3 = nextRandom(r), u4 = nextRandom(r);
  const par = { nb: 0.42 - 0.02 * (p.bot - 1) };
  let d = MISS;
  if (u1 < accuracyV3(p, aim)) d = dart(aim.num, aim.mult);
  else if (aim.num === 25) { if (u2 < 0.5) d = dart(25, 1); }
  else if (u2 < par.nb) {
    const idx = BOARD.indexOf(aim.num);
    d = dart(BOARD[(idx + (u3 < 0.5 ? -1 : 1) + 20) % 20], 1);
  } else if (aim.mult > 1 && u4 < 0.5) d = dart(aim.num, 1);
  return { dart: d, rng: { algo: r.algo, state: r.state } };
}

// Wahrscheinlichkeit, mit k Darts zu finishen (bester Weg, Produkt der Trefferquoten).
function finishProb(rem, end, k, p) {
  if (rem === 0) return 1;
  if (k < 1) return 0;
  let best = 0;
  for (const route of outs(rem, end, k)) {
    let pr = 1;
    for (const d of route) pr *= accuracyV3({ ...p, finishing: true }, { num: d.num, mult: d.mult });
    if (pr > best) best = pr;
  }
  return best;
}

function worth(rem, end, k, p) {
  if (rem === 0) return 1;
  const now = finishProb(rem, end, k, p);
  if (now > 0) return now;
  const next = finishProb(rem, end, 3, p);
  const pref = outs(rem, end, 3)[0];
  const last = pref ? pref[pref.length - 1] : null;
  const prefBonus = last && last.mult === 2 && PERSONAS[p.type].prefer.includes(last.num) ? 1.05 : 1;
  return Math.min(0.99, next * 0.45 * prefBonus);
}

// Zielwahl: Erwartungswert je Feld. Gewichte: Scoring (aggression), Bust-Abneigung (safety), Checkout-Vorbereitung.
// state: { remaining, opened, start, end }; dartsLeft 1–3; ctx: { type, bot, form, visitForm, opponentRemaining }.
export function chooseAimV3(state, dartsLeft, p) {
  if (!isInt(dartsLeft, 1, 3)) throw new RangeError('dartsLeft muss 1–3 sein');
  if (!state.opened) return state.start === 'double' ? dart(20, 2) : dart(20, 3);
  const P = PERSONAS[checkPersona(p.type)];
  const rem = state.remaining, end = state.end, k = dartsLeft - 1;
  const finishing = rem <= 170;
  const ctx = { ...p, finishing };
  const behind = p.opponentRemaining !== undefined && p.opponentRemaining < rem;
  const missVal = worth(rem, end, k, ctx);
  let best = null, bestVal = -Infinity;
  for (const T of allDarts()) {
    if (T.num === 0) continue;
    const pHit = accuracyV3(ctx, { num: T.num, mult: T.mult });
    const r = rem - T.points;
    let hitVal;
    if (r < 0 || (r === 0 && !isFinish(T, end)) || (r === 1 && end !== 'straight')) hitVal = -0.05 * P.safety; // Bust
    else hitVal = worth(r, end, k, ctx) + (r > 0 ? 1e-4 * (rem - r) / rem : 0);
    let val = pHit * hitVal + (1 - pHit) * missVal;
    val += P.aggression * pHit * T.points / 180 * 0.02; // Scoring-Gewicht (Tie-Break und frühe Phase)
    if (behind && r === 0) val += 0.05;
    if (val > bestVal + 1e-12 || (Math.abs(val - bestVal) <= 1e-12 && best && T.points > best.points)) {
      bestVal = val; best = T;
    }
  }
  return best ?? dart(20, 3);
}

// Formen je Computer aus dem Zufallszustand (ein Zug je Computer, Menschen ohne Zug).
export function assignFormsV3(players, rng) {
  let cur = validateRng(rng);
  players.forEach((p) => {
    if (p.bot == null) { p.type = null; p.form = 1; return; }
    checkPersona(p.type);
    const u = nextRandom(cur);
    p.form = 1 + PERSONAS[p.type].amp * (2 * u - 1);
  });
  return cur;
}

function opponentRemaining(m, p) {
  const others = m.players.filter((q) => q.index !== p.index);
  return others.length ? Math.min(...others.map((q) => q.remaining)) : undefined;
}

// Kontext eines Computerdarts. m: Match, p: Spieler. Wird beim Spielen und beim Import gleich berechnet.
export function botContextV3(m, p) {
  const visitNo = m.visitNo;
  return {
    bot: p.bot, type: p.type, form: p.form,
    visitForm: visitFormV3(p, m.initRng?.state ?? m.initRng, visitNo, p.index),
    pressured: opponentRemaining(m, p) !== undefined && opponentRemaining(m, p) <= 170 && opponentRemaining(m, p) < p.remaining,
    opponentRemaining: opponentRemaining(m, p),
  };
}

// Eine Aufnahme eines Computers mit v3-Logik. api = { throwDart, currentPlayer } aus x01.js.
// actor (optional, für gemischte Teams): { bot, type, form, index } des Teammitglieds, das diese Aufnahme wirft.
// Stand und Restpunkte kommen weiterhin vom Spieler (Team) im Match; nur Stufe, Persona, Form und Index wechseln.
export function playBotVisitV3(m, api, limit = null, actor = null) {
  const base = api.currentPlayer(m);
  if (!actor && !base.bot) throw new Error('Am Zug ist kein Computer.');
  if (actor) { if (!isInt(actor.bot, 1, 10)) throw new RangeError('Akteur: Stufe 1–10'); checkPersona(actor.type); }
  const visitAt = m.visitNo;
  const out = [];
  let guard = 0;
  while (!m.finished && m.visitNo === visitAt) {
    if (limit !== null && m.log.length >= limit) break;
    if (guard++ > 3) throw new Error('Aufnahme ohne Ende (interner Fehler)');
    const p = actor ? actorPlayer(api.currentPlayer(m), actor) : api.currentPlayer(m);
    const rngBefore = m.rng.state;
    const ctx = botContextV3(m, p);
    const aim = chooseAimV3({ remaining: p.remaining, opened: p.opened, start: m.config.start, end: m.config.end }, 3 - m.visitDarts, ctx);
    const res = throwV3(m.rng, ctx, aim);
    m.rng = res.rng;
    out.push(api.throwDart(m, res.dart, aim, { rngBefore }));
  }
  return out;
}

// Spielersicht mit den Werten des Akteurs (ohne den gespeicherten Spieler zu verändern).
export function actorPlayer(player, actor) {
  return { ...player, bot: actor.bot, type: actor.type, form: actor.form, index: actor.index };
}
