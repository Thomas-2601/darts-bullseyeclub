// Adaptive Schwierigkeit 2.0 (AP 04, Engine 0.11.1). Reine Funktion, keine Seiteneffekte.
// Die alte Funktion adaptLevel (adaptive.js, 0.10.0) bleibt unverändert und gültig.
//
// Eingabe: history = abgeschlossene Matches eines Menschen gegen Computer, in Reihenfolge, jeweils
//   { average (3-Dart-Ø des Menschen, 0–180), visits (Aufnahmen, ≥1), won (boolean),
//     checkoutAttempts (≥0, optional), checkoutHits (≥0, optional), botLevel (1–10, optional) }
// Ausgabe: Vorschlag für die Stufe des NÄCHSTEN Matches, mit Begründung und Kennzahlen.
//
// Entscheidungen (dokumentiert in docs/ADAPTIVE-2.0.md):
//   E1  Datenbasis: letzte 20 Matches; Fenster 5, 10, 20 getrennt ausgewertet.
//   E2  Ausreißer: jedes Match-Ø wird auf ±OUTLIER_CLAMP um den Median der Fenster-20 begrenzt.
//   E3  Spielstärke = gewichteter Mittelwert: 0,5·Ø10 + 0,3·Ø5 + 0,2·Ø20 (gewichtet nach Aufnahmen).
//   E9  Konstanz: Streuung der Match-Ø (10er-Fenster) über SPREAD_LIMIT → keine Anpassung.
//   E10 Entwicklung (Steigung je Match) und First-9 nur ausgewiesen.
//   E4  Aussagekraft: confidence = min(1, Aufnahmen im 20er-Fenster / FULL_CONFIDENCE_VISITS).
//       Unter MIN_CONFIDENCE wird nicht verändert.
//   E5  Form = Ø5 − Ø20 (Trend, nur angegeben, beeinflusst die Stufe nicht direkt).
//   E6  Checkout-Quote und Siegquote werden angegeben, fließen aber NICHT in die Stufe ein
//       (zu wenig Daten für eine verlässliche Gewichtung; dokumentiert als offene Entscheidung).
//   E7  Totband DEADBAND_V2 um die Mitte der aktuellen Stufe; höchstens eine Stufe je Vorschlag.
//   E8  manual: true oder matchInProgress: true ändern nichts.
import { isInt } from './validate.js';
import { nearestLevel, levelMidpoint } from './adaptive.js';

export const MIN_CONFIDENCE = 0.5;
export const FULL_CONFIDENCE_VISITS = 150;
export const OUTLIER_CLAMP = 25;
export const DEADBAND_V2 = 4;
export const MIN_MATCHES_V2 = 3;
export const SPREAD_LIMIT = 20;      // E9: Standardabweichung der Match-Ø im 10er-Fenster über diesem Wert: keine Anpassung

function validateEntry(h, i) {
  if (!h || typeof h !== 'object') throw new TypeError(`history[${i}]: Objekt erwartet`);
  if (typeof h.average !== 'number' || !Number.isFinite(h.average) || h.average < 0 || h.average > 180) throw new RangeError(`history[${i}].average: 0–180`);
  if (!isInt(h.visits, 1, 10000)) throw new RangeError(`history[${i}].visits: positive ganze Zahl`);
  if (typeof h.won !== 'boolean') throw new TypeError(`history[${i}].won: boolean erwartet`);
  for (const k of ['checkoutAttempts', 'checkoutHits']) {
    if (h[k] !== undefined && !isInt(h[k], 0, 10000)) throw new RangeError(`history[${i}].${k}: ganze Zahl ≥ 0`);
  }
  if (h.first9 !== undefined && (typeof h.first9 !== 'number' || !Number.isFinite(h.first9) || h.first9 < 0 || h.first9 > 180)) {
    throw new RangeError(`history[${i}].first9: 0–180`);
  }
  if (h.checkoutHits !== undefined && h.checkoutAttempts !== undefined && h.checkoutHits > h.checkoutAttempts) {
    throw new RangeError(`history[${i}]: checkoutHits größer als checkoutAttempts`);
  }
}

function weightedAverage(rows) {
  const v = rows.reduce((a, r) => a + r.visits, 0);
  return v ? rows.reduce((a, r) => a + r.average * r.visits, 0) / v : null;
}

function stdDev(xs) {
  const m = xs.reduce((a, b) => a + b, 0) / xs.length;
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length);
}

// Lineare Steigung je Match (Punkte pro Match) als Entwicklung über die Zeit.
function slope(xs) {
  const n = xs.length;
  if (n < 2) return 0;
  const mx = (n - 1) / 2, my = xs.reduce((a, b) => a + b, 0) / n;
  let num = 0, den = 0;
  xs.forEach((y, i) => { num += (i - mx) * (y - my); den += (i - mx) ** 2; });
  return den ? num / den : 0;
}

function median(xs) {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export function adaptLevel2({ current, history, matchInProgress = false, manual = false }) {
  if (!isInt(current, 1, 10)) throw new RangeError('Stufe 1–10');
  if (!Array.isArray(history)) throw new TypeError('history: Liste erwartet');
  history.forEach(validateEntry);

  const base = { level: current, changed: false, manual: false };
  if (manual) return { ...base, manual: true, reason: 'manuelle Stärke aktiv, Automatik ruht' };
  if (matchInProgress) return { ...base, reason: 'Match läuft, Anpassung erst zwischen Matches' };

  const w20 = history.slice(-20);
  if (w20.length < MIN_MATCHES_V2) {
    return { ...base, reason: `zu wenige Matches (mindestens ${MIN_MATCHES_V2})`, samples: { matches: w20.length } };
  }

  // E2: Ausreißer begrenzen (Median des 20er-Fensters als Bezug).
  const med = median(w20.map((h) => h.average));
  const clamped = w20.map((h) => ({ ...h, average: Math.min(med + OUTLIER_CLAMP, Math.max(med - OUTLIER_CLAMP, h.average)) }));
  const outliers = w20.filter((h, i) => clamped[i].average !== h.average).length;

  const w5 = clamped.slice(-5), w10 = clamped.slice(-10);
  const avg5 = weightedAverage(w5), avg10 = weightedAverage(w10), avg20 = weightedAverage(clamped);
  const visits20 = clamped.reduce((a, r) => a + r.visits, 0);
  const confidence = Math.min(1, visits20 / FULL_CONFIDENCE_VISITS);
  // E9: Konstanz. Stark schwankende Leistung verhindert jede Anpassung.
  const spread = stdDev(clamped.slice(-10).map((h) => h.average));
  const unsteady = spread > SPREAD_LIMIT;
  // E10: Entwicklung über die Zeit (nur angegeben, nicht gewichtet).
  const trend = slope(clamped.slice(-10).map((h) => h.average));
  const f9 = w20.filter((h) => h.first9 !== undefined);
  const first9 = f9.length ? weightedAverage(f9.map((h) => ({ average: h.first9, visits: h.visits }))) : null;

  // E6: Kennzahlen nur angeben.
  const coHist = w20.filter((h) => h.checkoutAttempts !== undefined);
  const coAtt = coHist.reduce((a, h) => a + h.checkoutAttempts, 0);
  const coHit = coHist.reduce((a, h) => a + (h.checkoutHits ?? 0), 0);
  const wins10 = w10.filter((h) => h.won).length;
  const stats = {
    matches: w20.length, visits: visits20, outliersClamped: outliers,
    average5: round(avg5), average10: round(avg10), average20: round(avg20),
    form: round(avg5 - avg20),
    checkoutRate: coAtt ? round((coHit / coAtt) * 100) : null,
    winRate10: Math.round((wins10 / w10.length) * 100),
    confidence: round(confidence),
    spread: round(spread), unsteady, trend: round(trend), first9: round(first9),
  };

  if (unsteady) {
    return { ...base, samples: stats, reason: `Leistung schwankt stark (Streuung ${stats.spread}, Grenze ${SPREAD_LIMIT}); keine Anpassung` };
  }
  if (confidence < MIN_CONFIDENCE) {
    return { ...base, samples: stats, reason: `Stichprobe zu klein (Aussagekraft ${stats.confidence}, nötig ${MIN_CONFIDENCE})` };
  }

  // E3: gewichtete Spielstärke.
  const skill = 0.5 * avg10 + 0.3 * avg5 + 0.2 * avg20;
  const rounded = round(skill);
  const target = nearestLevel(skill);
  const deviation = skill - levelMidpoint(current);
  if (Math.abs(deviation) < DEADBAND_V2) {
    return { ...base, samples: stats, skillAverage: rounded, target, reason: 'Abweichung innerhalb des Totbands' };
  }
  // E7: Richtung aus der nächstgelegenen Stufe; höchstens eine Stufe.
  if (target === current) {
    return { ...base, samples: stats, skillAverage: rounded, target, reason: 'Spielstärke entspricht der aktuellen Stufe' };
  }
  const step = target > current ? 1 : -1;
  const level = Math.min(10, Math.max(1, current + step));
  if (level === current) {
    return { ...base, samples: stats, skillAverage: rounded, target, reason: 'bereits an der Grenze der Skala' };
  }
  return {
    level, changed: true, manual: false, samples: stats, skillAverage: rounded, target,
    reason: `Spielstärke ${rounded} liegt näher an Stufe ${target}; eine Stufe ${step > 0 ? 'nach oben' : 'nach unten'}`,
  };
}

function round(x) { return x === null ? null : Math.round(x * 10) / 10; }

