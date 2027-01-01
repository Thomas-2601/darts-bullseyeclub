// Kalibrierungstabelle für Stärke v2 (0.14.0). Bildet den gewünschten Ziel-Average auf den effektiven Mischwert
// je Modus ab. Ohne Tabelle (oder für einen Modus ohne Eintrag) gilt die Identität: ungeprüftes Verhalten.
// Die Tabelle wird aus Entwicklungs-Seeds bestimmt und auf unabhängigen Validierungs-Seeds geprüft (tools/strength-calibrate.mjs).
// Tools dürfen die Tabelle für Rohmessungen mit setCalibrationTable(null) abschalten.

export const CALIBRATION_VERSION = 1;
import { CALIBRATION_TABLE } from './strength-calibration-table.js';
import { CALIBRATION_V3 } from './strength-calibration-v3-table.js';
export const DEFAULT_TABLE = CALIBRATION_TABLE; // generiert von tools/strength-calibrate-014.mjs; siehe docs/CALIBRATION-0.14.0.md
export const UNCALIBRATED_MAX = 110;

let active = DEFAULT_TABLE ? validateTable(DEFAULT_TABLE) : null;
let activeV3 = CALIBRATION_V3 && Object.keys(CALIBRATION_V3.styles).length ? CALIBRATION_V3 : null;

export function validateTable(t) {
  if (t === null || typeof t !== 'object' || Array.isArray(t)) throw new TypeError('Kalibrierung: Objekt erwartet');
  if (t.version !== CALIBRATION_VERSION) throw new RangeError(`Kalibrierung: Version ${t.version} unbekannt`);
  if (t.table === null || typeof t.table !== 'object') throw new TypeError('Kalibrierung: table fehlt');
  for (const [mode, entry] of Object.entries(t.table)) {
    const pts = entry && entry.points;
    if (!Array.isArray(pts) || pts.length < 2) throw new RangeError(`Kalibrierung ${mode}: mindestens zwei Stützpunkte`);
    let prev = -Infinity;
    for (const [target, eff] of pts) {
      if (!Number.isFinite(target) || !Number.isFinite(eff)) throw new TypeError(`Kalibrierung ${mode}: endliche Zahlen`);
      if (target <= prev) throw new RangeError(`Kalibrierung ${mode}: Stützpunkte nicht aufsteigend`);
      prev = target;
    }
  }
  return t;
}
export function setCalibrationTable(t) { active = t ? validateTable(t) : null; activeV3 = t ? activeV3 : null; }
// NUR für Kalibrierwerkzeuge: erlaubt Matches mit Stil ohne Tabelle (Rohmessung). Produktion bleibt streng.
let allowUncalibratedV3 = false;
export function setAllowUncalibratedV3(v) { allowUncalibratedV3 = v === true; }
export function allowsUncalibratedV3() { return allowUncalibratedV3; }
// Stil-Tabelle (Version 3) gezielt setzen oder null für Rohmessung.
export function setCalibrationTableV3(t) { activeV3 = t; }
export function getCalibrationTable() { return active; }

// Effektiver Ziel-Average für einen Modus (lineare Interpolation zwischen Stützpunkten, außerhalb geklemmt).
export function effectiveTarget(target, mode) {
  if (!active || mode === null || mode === undefined) return target;
  const entry = active.table[String(mode)];
  if (!entry) return target;
  const pts = entry.points;
  if (target <= pts[0][0]) return pts[0][1] + (target - pts[0][0]);
  const last = pts[pts.length - 1];
  if (target >= last[0]) return last[1] + (target - last[0]);
  for (let i = 1; i < pts.length; i++) {
    const [x1, y1] = pts[i - 1], [x2, y2] = pts[i];
    if (target <= x2) return y1 + (y2 - y1) * ((target - x1) / (x2 - x1));
  }
  return target;
}

// Höchstes Ziel, das in diesem Modus mit der Kalibrierung erreichbar ist (ohne Tabelle: UNCALIBRATED_MAX).
export function maxTargetFor(mode) {
  if (!active || mode === null || mode === undefined) return UNCALIBRATED_MAX;
  const entry = active.table[String(mode)];
  return entry ? entry.maxTarget : UNCALIBRATED_MAX;
}

// Version 3: Stütztabelle je Stil und Modus. Ohne Eintrag: Identität.
export function effectiveTargetV3(target, mode, style) {
  if (!activeV3 || mode === null || mode === undefined) return target;
  const st = activeV3.styles[style];
  const entry = st && st[String(mode)];
  if (!entry) return target; // Rohmessung (Kalibrierung aus); createMatch verlangt eine Tabelle
  return interpolate(entry.points, target);
}
// Version 3 ohne Kalibrierung für Stil und Modus: null (nicht spielbar). Keine stille Identität.
export function maxTargetForStyle(mode, style) {
  if (!activeV3 || mode === null || mode === undefined) return null;
  const st = activeV3.styles[style];
  const entry = st && st[String(mode)];
  return entry ? entry.maxTarget : null;
}
function interpolate(pts, target) {
  if (target <= pts[0][0]) return pts[0][1] + (target - pts[0][0]);
  const last = pts[pts.length - 1];
  if (target >= last[0]) return last[1] + (target - last[0]);
  for (let i = 1; i < pts.length; i++) {
    const [x1, y1] = pts[i - 1], [x2, y2] = pts[i];
    if (target <= x2) return y1 + (y2 - y1) * ((target - x1) / (x2 - x1));
  }
  return target;
}
