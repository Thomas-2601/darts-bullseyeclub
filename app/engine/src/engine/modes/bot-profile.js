// Computergegner der neuen Modi: Trefferwahrscheinlichkeit je Feldtyp, Spielertyp, Nachbarfeldfehler und Tagesform.
//
// Modell (Annahmen, NICHT gegen echte Spieler kalibriert):
//   Grundtreffer je Stufe:        base(L) = 0,25 + 0,07 × L
//   Feldtyp-Faktor (Ziel):        Single 1,00 · Double 0,60 · Triple 0,50 · Bull (Double) 0,55
//   Spielertyp (Multiplikator):   balanced: alle 1 · scorer: Triple ×1,15, Double ×0,90
//                                 doubles: Double ×1,15, Triple ×0,95, Bull ×1,10 · consistent: alle 1
//                                 streaky: alle 1, aber größere Tagesform-Schwankung
//   Tagesform je Spieler:         form = 1 + amp × (2u − 1), einmalig bei Spielbeginn ausgelost
//                                 (amp: balanced 0,06 · consistent 0,00 · streaky 0,18 · scorer/doubles 0,06)
//   Fehlwurf:                     mit Wahrscheinlichkeit nb(L) = 0,45 − 0,02 × L landet der Dart auf einem
//                                 Nachbarfeld (Single), sonst außerhalb (MISS). Bull-Fehlwürfe sind immer MISS.
// Der Wurf verbraucht immer genau drei Zufallszahlen. So bleibt jede Partie beim Import reproduzierbar.
import { createRng, nextRandom, validateRng } from '../rng.js';
import { BOARD, MISS, dart } from '../board.js';
import { isInt } from '../validate.js';
import { assignForms4 } from '../bot4.js';

export const PLAYER_TYPES = Object.freeze(['balanced', 'scorer', 'doubles', 'consistent', 'streaky']);
export const MULT_FACTOR = Object.freeze({ 1: 1, 2: 0.6, 3: 0.5 });
export const BULL_FACTOR = 0.55;

const TYPE = Object.freeze({
  balanced:   { single: 1, double: 1, triple: 1, bull: 1, amp: 0.06 },
  scorer:     { single: 1, double: 0.9, triple: 1.15, bull: 1, amp: 0.06 },
  doubles:    { single: 1, double: 1.15, triple: 0.95, bull: 1.1, amp: 0.06 },
  consistent: { single: 1, double: 1, triple: 1, bull: 1, amp: 0 },
  streaky:    { single: 1, double: 1, triple: 1, bull: 1, amp: 0.18 },
});

export function baseChance(level) {
  return 0.25 + 0.07 * level;
}

export function neighborShare(level) {
  return 0.45 - 0.02 * level;
}

export function checkType(type) {
  if (!PLAYER_TYPES.includes(type)) throw new RangeError(`unbekannter Spielertyp: ${type}`);
  return type;
}

// Tagesform einmalig auslosen. Rückgabe: Form und neuer Zufallszustand.
export function drawForm(rngObj, type) {
  const r = validateRng(rngObj);
  const u = nextRandom(r);
  const amp = TYPE[checkType(type)].amp;
  return {
    form: Math.round((1 + amp * (2 * u - 1)) * 10000) / 10000,
    rng: { algo: r.algo, state: r.state },
  };
}

// Spieler einrichten: jedem Computergegner werden Spielertyp und Tagesform zugewiesen.
// Menschen bekommen type null und form 1 ohne Zufallszahl. Die Reihenfolge ist fest (Spielerliste).
// Rückgabe: Zufallszustand nach der Einrichtung und der Zustand vor der Einrichtung (initRng).
export function assignForms(ps, seed) {
  const o = createRng(seed);
  const initRng = { algo: o.algo, state: o.state };
  let cur = { algo: o.algo, state: o.state };
  for (const p of ps) {
    if (p.bot == null) { p.type = null; p.form = 1; continue; }
    p.type = checkType(p.type ?? 'balanced');
    const d = drawForm(cur, p.type);
    p.form = d.form;
    cur = d.rng;
  }
  return { rng: cur, initRng };
}

// Wie assignForms, aber mit den Tagesformen des gewählten Wurfmodells (4 = räumlich, sonst bisheriges Modell).
export function formen(ps, seed, botModell = null) {
  if (botModell == null) return assignForms(ps, seed);
  if (botModell !== 4) throw new RangeError(`unbekanntes Wurfmodell: ${botModell}`);
  const o = createRng(seed), initRng = { algo: o.algo, state: o.state };
  return { rng: assignForms4(ps, o), initRng };
}

// Spieler-Eingabe prüfen: Typ optional, Stufe nur bei Computer.
export function botSpec(p) {
  const bot = p.bot == null ? null : p.bot;
  if (bot !== null && !isInt(bot, 1, 10)) throw new RangeError('bot muss null oder 1–10 sein');
  const type = bot === null ? null : checkType(p.type ?? 'balanced');
  return { bot, type };
}

// Trefferwahrscheinlichkeit auf das angezielte Feld.
export function accuracy(level, type, aim, form = 1) {
  if (!isInt(level, 1, 10)) throw new RangeError('Stufe 1–10');
  const t = TYPE[checkType(type)];
  let factor, typeMod;
  if (aim.num === 25) { factor = BULL_FACTOR; typeMod = t.bull; }
  else if (aim.mult === 1) { factor = MULT_FACTOR[1]; typeMod = t.single; }
  else if (aim.mult === 2) { factor = MULT_FACTOR[2]; typeMod = t.double; }
  else { factor = MULT_FACTOR[3]; typeMod = t.triple; }
  return Math.min(0.95, Math.max(0.02, baseChance(level) * factor * typeMod * form));
}

// Ein Wurf des Computergegners auf das Ziel aim = {num, mult}.
// p = { bot, type, form }. Gibt den Dart und den neuen Zufallszustand zurück.
export function botThrow(rngObj, p, aim) {
  const r = validateRng(rngObj);
  const u1 = nextRandom(r);
  const u2 = nextRandom(r);
  const u3 = nextRandom(r);
  const hit = u1 < accuracy(p.bot, p.type, aim, p.form);
  let d = MISS;
  if (hit) {
    d = dart(aim.num, aim.mult);
  } else if (aim.num !== 25 && u2 < neighborShare(p.bot)) {
    const idx = BOARD.indexOf(aim.num);
    const side = u3 < 0.5 ? -1 : 1;
    d = dart(BOARD[(idx + side + 20) % 20], 1);
  }
  return { dart: d, rng: { algo: r.algo, state: r.state } };
}
