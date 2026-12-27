// Kontinuierliche Zielstärke des CPU-Gegners (Version 1, OPT-IN). Standardbetrieb (Stufen 1–10) bleibt unverändert.
// Alte Replay-Hashes V1/V2/V3 sind nicht betroffen. Nur wenn ein Spiel strengthMode 'continuous' setzt, wird diese Datei genutzt.
//
// Prinzip: Ein Ziel-Average zwischen zwei Stufenmitten wird als Mischung der beiden benachbarten, bestehenden Stufen gespielt.
// Pro Aufnahme entscheidet eine deterministische Zufallszahl aus Seed und Aufnahmenummer, welche Stufe spielt.
// Damit ist jedes Spiel reproduzierbar und Replay-Import bleibt möglich.
//
// Ehrlich: Dass der Mittelwert der Mischung dem Ziel entspricht, ist NICHT gemessen. Dafür sind die Simulationen nötig.
export const STRENGTH_VERSION = 1;      // Legacy (0.13.0): Stufenfolge nur aus Seed und Aufnahme, unverändert für Replays
export const STRENGTH_VERSION_V2 = 2;   // 0.14.0: Stufenfolge je Spieler aus Match-Anfangszustand, Seed, Spielerindex, Aufnahme
export const STRENGTH_VERSION_V3 = 3;   // 0.15.0: wie v2 plus CPU-Stil (styles.js), eigene Kalibrierung je Stil
export const STRENGTH_VERSION_V4 = 4; // Computergegner 4 mit Zwischenstufe (bot4-ziel.js)
export const STRENGTH_MIN = 20;      // Mitte Stufe 1
export const STRENGTH_MAX = 110;     // Mitte Stufe 10
export const MODES = Object.freeze({ equal: 0, plus5: 5, plus10: 10 });
export const MAX_STEP_PER_MATCH = 5; // sanfte Anpassung: höchstens 5 Punkte Ziel-Average pro Match
import { effectiveTarget, effectiveTargetV3 } from './strength-calibration.js';
import { validStyle } from './styles.js';
// Stufenmitten der Stufen 1–10 (entspricht LEVEL_TARGETS in bot.js; dort per Test abgeglichen).
const midpoints = [20, 30, 40, 50, 60, 70, 80, 90, 100, 110];

export function validSeed(seed) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw new RangeError('Seed: ganze Zahl 0–4294967295');
  return seed;
}
export function validVisit(visitNo) {
  if (!Number.isInteger(visitNo) || visitNo < 1 || visitNo > 1000000) throw new RangeError('Aufnahme: ganze Zahl 1–1000000');
  return visitNo;
}
function finiteNumber(v, name) {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new TypeError(`${name}: endliche Zahl erwartet`);
  return v;
}

// Ziel-Average → { lower, upper, weight, target, clamped }. weight = Anteil der oberen Stufe.
export function mixFor(target) {
  finiteNumber(target, 'Ziel-Average');
  const clamped = Math.min(STRENGTH_MAX, Math.max(STRENGTH_MIN, target));
  const idx = Math.min(midpoints.length - 2, Math.floor((clamped - STRENGTH_MIN) / 10));
  const lo = midpoints[idx], hi = midpoints[idx + 1];
  const weight = (clamped - lo) / (hi - lo);
  return { lower: idx + 1, upper: idx + 2, weight: Number(weight.toFixed(6)), target: clamped, clamped: clamped !== target };
}

// Deterministische Zufallszahl 0..1 aus Seed und Aufnahmenummer (ST-02). Ersetzt FNV-1a.
// Zwei Runden der finalen Mischstufe von MurmurHash3 (fmix32), damit Seed und Aufnahme voll in die Bits wirken.
function fmix32(h) {
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}
export function hash01(seed, visitNo) {
  validSeed(seed);
  validVisit(visitNo);
  const a = fmix32((seed ^ 0x9e3779b9) >>> 0);
  const b = fmix32((a + Math.imul(visitNo, 0x27d4eb2f)) >>> 0);
  return fmix32((b ^ a) >>> 0) / 4294967296;
}

// Welche Stufe (1–10) spielt Aufnahme visitNo?
export function levelForVisit(target, seed, visitNo) {
  const m = mixFor(target);
  return hash01(seed, visitNo) < m.weight ? m.upper : m.lower;
}

// Zielwert aus Profil und Modus. Nur endliche Zahlen; der Modus muss ein eigener Schlüssel sein (ST-03).
export function targetFromProfile(baseAverage, mode = 'equal') {
  finiteNumber(baseAverage, 'Profil-Average');
  if (typeof mode !== 'string' || !Object.hasOwn(MODES, mode)) throw new RangeError(`Modus unbekannt: ${mode} (gleich, plus5, plus10)`);
  return Math.min(STRENGTH_MAX, Math.max(STRENGTH_MIN, baseAverage + MODES[mode]));
}

// Sanfte Anpassung zwischen Matches. Nie während eines Matches oder bei manueller Wahl. Höchstens 5 Punkte.
export function adjustTarget({ current, proposed, matchInProgress = false, manual = false }) {
  finiteNumber(current, 'current');
  finiteNumber(proposed, 'proposed');
  if (typeof matchInProgress !== 'boolean' || typeof manual !== 'boolean') throw new TypeError('Flags müssen boolean sein');
  const curC = Math.min(STRENGTH_MAX, Math.max(STRENGTH_MIN, current));
  if (matchInProgress) return { target: curC, changed: false, reason: 'Match läuft: keine Änderung' };
  if (manual) return { target: curC, changed: false, reason: 'Manuelle Wahl: keine automatische Anpassung' };
  const delta = proposed - curC;
  const step = Math.max(-MAX_STEP_PER_MATCH, Math.min(MAX_STEP_PER_MATCH, delta));
  const target = Math.min(STRENGTH_MAX, Math.max(STRENGTH_MIN, curC + step));
  return { target, changed: target !== current, reason: step === delta ? 'Anpassung' : `Anpassung auf ${MAX_STEP_PER_MATCH} begrenzt` };
}

// Profil aus gespielten Aufnahmen (ST-03). Mindeststichprobe MIN_VISITS; darunter kein Profilwert, sondern ein neutraler Fallback.
// Eingabe: Array von Aufnahmen-Punkten (0–180). Ergebnis enthält Unsicherheit (Standardfehler), nie eine stille Schätzung.
export const MIN_VISITS = 30;
export const NEUTRAL_FALLBACK = 45;
export function profileFromVisits(points) {
  if (!Array.isArray(points)) throw new TypeError('Aufnahmen: Array erwartet');
  for (const p of points) if (!Number.isFinite(p) || p < 0 || p > 180) throw new RangeError('Aufnahmepunkte müssen zwischen 0 und 180 liegen');
  const n = points.length;
  if (n < MIN_VISITS) return { measured: false, target: NEUTRAL_FALLBACK, n, reason: `Zu wenige Aufnahmen (${n} von mindestens ${MIN_VISITS}): neutraler Fallback ${NEUTRAL_FALLBACK}, kein Profilwert` };
  const mean = points.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(points.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1));
  const se = sd / Math.sqrt(n);
  return { measured: true, target: Math.min(STRENGTH_MAX, Math.max(STRENGTH_MIN, Number(mean.toFixed(2)))), n, mean: Number(mean.toFixed(2)), standardError: Number(se.toFixed(2)), reason: `Ø ${mean.toFixed(2)} aus ${n} Aufnahmen (Standardfehler ${se.toFixed(2)})` };
}

// Ausweis für Anzeige und Speicherstand. Das Ziel ist nicht gemessen.
// Schema für config.strength im Speicherstand: genau {version, target, seed}. Wirft bei Abweichung.
export function validStrengthConfig(c) {
  if (c === null || typeof c !== 'object' || Array.isArray(c)) throw new TypeError('config.strength: Objekt erwartet');
  const keys = Object.keys(c).sort().join(',');
  const expect = c.version === STRENGTH_VERSION_V4 ? 'target,version' : c.version === STRENGTH_VERSION_V3 ? 'seed,style,target,version' : 'seed,target,version';
  if (keys !== expect) throw new RangeError(`config.strength: Felder ${keys} (erwartet ${expect})`);
  if (c.version !== STRENGTH_VERSION && c.version !== STRENGTH_VERSION_V2 && c.version !== STRENGTH_VERSION_V3 && c.version !== STRENGTH_VERSION_V4) throw new RangeError(`config.strength.version ${c.version} unbekannt (erwartet 1 bis 4)`);
  finiteNumber(c.target, 'config.strength.target');
  if (c.target < STRENGTH_MIN || c.target > STRENGTH_MAX) throw new RangeError(`config.strength.target außerhalb ${STRENGTH_MIN}–${STRENGTH_MAX}`);
  if (c.version === STRENGTH_VERSION_V4) return { version: c.version, target: c.target }; // nur mit botVersion 4, Stil steht beim Spieler
  validSeed(c.seed);
  if (c.version === STRENGTH_VERSION_V3) return { version: c.version, target: c.target, seed: c.seed, style: validStyle(c.style) };
  return { version: c.version, target: c.target, seed: c.seed };
}

// Version 2 (0.14.0): Die Stufenfolge hängt zusätzlich am Anfangszustand des Match-RNG (initState) und am
// Spielerindex. Dadurch wiederholt sich die Folge nicht über Legs und ist nicht an eine feste Sitzrolle gebunden.
// Die Aufnahmenummer ist global im Match und damit je Spieler und Leg eindeutig.
export function matchKeyV2(initState, seed) {
  validSeed(seed);
  if (!Number.isInteger(initState) || initState < 0 || initState > 0xffffffff) throw new RangeError('initState: uint32 erwartet');
  return fmix32((fmix32((initState ^ 0x6a09e667) >>> 0) ^ fmix32((seed ^ 0xbb67ae85) >>> 0)) >>> 0);
}
export function hash01V2(key, playerIndex, visitNo) {
  if (!Number.isInteger(playerIndex) || playerIndex < 0 || playerIndex > 1000) throw new RangeError('playerIndex: ganze Zahl 0–1000');
  validVisit(visitNo);
  const a = fmix32((key ^ Math.imul(playerIndex + 1, 0x9e3779b9)) >>> 0);
  const b = fmix32((a + Math.imul(visitNo, 0x27d4eb2f)) >>> 0);
  return fmix32((b ^ a) >>> 0) / 4294967296;
}
export function levelForVisitV2(target, initState, seed, playerIndex, visitNo, mode = null) {
  const m = mixFor(effectiveTarget(target, mode));
  return hash01V2(matchKeyV2(initState, seed), playerIndex, visitNo) < m.weight ? m.upper : m.lower;
}

// Stufe (1–10) für Aufnahme visitNo aus der Konfiguration des Matches.
// ctx = { initState, playerIndex } ist für Version 2 Pflicht; Version 1 ignoriert es.
// Version 3: wie v2, Kalibrierung je Stil.
export function levelForVisitV3(target, initState, seed, playerIndex, visitNo, mode, style) {
  const m = mixFor(effectiveTargetV3(target, mode, style));
  return hash01V2(matchKeyV2(initState, seed), playerIndex, visitNo) < m.weight ? m.upper : m.lower;
}
// Zweiter, unabhängiger Strom für die Tagesform (streaky). Anderer Schlüssel als die Stufenfolge.
export function formValue(initState, seed, playerIndex, visitNo) {
  return hash01V2(matchKeyV2(initState, (seed ^ 0x9e3779b9) >>> 0), playerIndex, visitNo);
}

export function levelFromConfig(c, visitNo, ctx = null) {
  if (c.version === STRENGTH_VERSION) return levelForVisit(c.target, c.seed, visitNo);
  if (c.version === STRENGTH_VERSION_V3) {
    if (ctx === null || typeof ctx !== 'object') throw new TypeError('strength v3 braucht Kontext (initState, playerIndex)');
    return levelForVisitV3(c.target, ctx.initState, c.seed, ctx.playerIndex, visitNo, ctx.mode ?? null, c.style);
  }
  if (c.version === STRENGTH_VERSION_V2) {
    if (ctx === null || typeof ctx !== 'object') throw new TypeError('strength v2 braucht Kontext (initState, playerIndex)');
    return levelForVisitV2(c.target, ctx.initState, c.seed, ctx.playerIndex, visitNo, ctx.mode ?? null);
  }
  throw new RangeError(`config.strength.version ${c.version} unbekannt`);
}

export function describeStrength(target, seed) {
  const m = mixFor(target);
  validSeed(seed);
  return { version: STRENGTH_VERSION, target: m.target, lower: m.lower, upper: m.upper, weight: m.weight, seed, measured: false, note: 'Ziel nicht gemessen; Simulation ausstehend' };
}
