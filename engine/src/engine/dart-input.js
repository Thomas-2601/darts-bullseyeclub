// Externe Dart-Eingabeschnittstelle für eine spätere Autodarts-Anbindung (C10).
// Die Normalform ist eine eigene Entscheidung, kein offizielles Schema. Sie nimmt Wurf-IDs, Trefferfelder,
// optionale Koordinaten in mm (Mitte = 0,0; x nach rechts, y nach oben), Zeitstempel, Korrekturen und Duplikate auf.
// Ein Ereignis wird nie still verändert: abgelehnte Ereignisse stehen mit Grund im Bericht.
import { dart, BOARD, MISS } from './board.js';
import { isPlainObject } from './validate.js';

export const DART_INPUT_VERSION = 1;
const ID_RE = /^[A-Za-z0-9_.:-]{1,64}$/;
const SOURCE_RE = /^[A-Za-z0-9_.:-]{1,40}$/;

// Geometrie des Boards in mm (Standardmaße, Annahme: Kalibrierung der Kamera muss das bestätigen).
export const GEOMETRY = Object.freeze({ bullDouble: 6.35, bullSingle: 15.9, tripleInner: 99, tripleOuter: 107, doubleInner: 162, doubleOuter: 170 });

// Koordinaten zu Feld. Winkel: 20 liegt oben, die Felder laufen im Uhrzeigersinn, je 18 Grad.
export function coordsToDart(x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > 300 || Math.abs(y) > 300) throw new RangeError('Koordinaten in mm, −300 bis 300');
  const r = Math.hypot(x, y);
  if (r <= GEOMETRY.bullDouble) return dart(25, 2);
  if (r <= GEOMETRY.bullSingle) return dart(25, 1);
  if (r > GEOMETRY.doubleOuter) return dart(0, 0);
  const deg = (Math.atan2(x, y) * 180) / Math.PI;
  const sector = Math.floor((((deg + 9) % 360) + 360) % 360 / 18);
  const num = BOARD[sector];
  if (r >= GEOMETRY.doubleInner) return dart(num, 2);
  if (r >= GEOMETRY.tripleInner && r <= GEOMETRY.tripleOuter) return dart(num, 3);
  return dart(num, 1);
}

// Ein Rohereignis prüfen. Gibt ein normalisiertes Ereignis zurück oder wirft RangeError mit Grund.
export function normalizeEvent(raw) {
  if (!isPlainObject(raw)) throw new TypeError('Ereignis: Objekt erwartet');
  // C07: Ziel (aim), Treffer (num/mult), Koordinaten, Spieler, externe Ereignis-ID und Zeit sind getrennte Felder.
  const allowed = ['id', 'source', 'ts', 'num', 'mult', 'x', 'y', 'corrects', 'target', 'player', 'externalId'];
  for (const k of Object.keys(raw)) if (!allowed.includes(k)) throw new RangeError(`unbekanntes Feld: ${k}`);
  if (typeof raw.id !== 'string' || !ID_RE.test(raw.id)) throw new RangeError('id: 1–64 Zeichen (A–Z, a–z, 0–9, _ . : -)');
  if (typeof raw.source !== 'string' || !SOURCE_RE.test(raw.source)) throw new RangeError('source: 1–40 Zeichen');
  if (typeof raw.ts !== 'string' || Number.isNaN(Date.parse(raw.ts))) throw new RangeError('ts: ISO-Zeitstempel');
  const hasXY = raw.x !== undefined || raw.y !== undefined;
  if (hasXY && (!Number.isFinite(raw.x) || !Number.isFinite(raw.y))) throw new RangeError('x und y gemeinsam, endliche Zahlen');
  let d;
  if (raw.num === undefined && hasXY) {
    d = coordsToDart(raw.x, raw.y);
  } else {
    if (!Number.isInteger(raw.num) || raw.num < 0 || raw.num > 25) throw new RangeError('num: 0–25');
    if (raw.num === 0) d = MISS;
    else if (raw.num === 25) {
      if (raw.mult !== 1 && raw.mult !== 2) throw new RangeError('Bull: mult 1 oder 2');
      d = dart(25, raw.mult);
    } else {
      if (![1, 2, 3].includes(raw.mult)) throw new RangeError('mult 1–3');
      d = dart(raw.num, raw.mult);
    }
    if (hasXY) {
      const c = coordsToDart(raw.x, raw.y);
      if (c.num !== d.num || c.mult !== d.mult) throw new RangeError('num/mult und Koordinaten widersprechen sich');
    }
  }
  if (raw.corrects !== undefined && (typeof raw.corrects !== 'string' || !ID_RE.test(raw.corrects))) throw new RangeError('corrects: gültige id');
  if (raw.corrects === raw.id) throw new RangeError('Ein Ereignis kann sich nicht selbst korrigieren');
  let target = null;
  if (raw.target !== undefined && raw.target !== null) {
    const t = raw.target;
    if (!isPlainObject(t) || !Number.isInteger(t.num) || t.num < 0 || t.num > 25) throw new RangeError('target.num: 0–25');
    if (t.num === 25 ? ![1, 2].includes(t.mult) : (t.num === 0 ? t.mult !== 0 : ![1, 2, 3].includes(t.mult))) throw new RangeError('target.mult passt nicht zum Feld');
    target = { num: t.num, mult: t.mult };
  }
  if (raw.player !== undefined && (!Number.isInteger(raw.player) || raw.player < 0 || raw.player > 7)) throw new RangeError('player: Index 0–7');
  if (raw.externalId !== undefined && (typeof raw.externalId !== 'string' || !ID_RE.test(raw.externalId))) throw new RangeError('externalId: gültige ID');
  return {
    id: raw.id, source: raw.source, ts: new Date(raw.ts).toISOString(),
    num: d.num, mult: d.mult, label: d.num === 0 ? 'Fehl' : undefined,
    x: hasXY ? raw.x : null, y: hasXY ? raw.y : null,
    corrects: raw.corrects ?? null,
    target, player: raw.player ?? null, externalId: raw.externalId ?? null,
  };
}

// Strom verarbeiten. Ergebnis: effektive Darts in Reihenfolge, angenommene, doppelte und abgelehnte Ereignisse.
// Duplikat: gleiche id mit gleichem Inhalt oder gleicher Wurf (source, Zeit, Feld) unter anderer id.
// Konflikt: gleiche id mit anderem Inhalt. Korrektur: ersetzt den referenzierten Dart, nur einmal und nur auf einen vorhandenen Dart.
export function ingest(events) {
  if (!Array.isArray(events)) throw new TypeError('Ereignisliste erwartet');
  const byId = new Map();
  const byThrow = new Map();
  const byExternal = new Map();
  const corrected = new Set();
  const darts = [];
  const accepted = [];
  const duplicates = [];
  const rejected = [];
  for (const raw of events) {
    let e;
    try {
      e = normalizeEvent(raw);
    } catch (err) {
      rejected.push({ id: raw?.id ?? null, reason: err.message });
      continue;
    }
    const content = JSON.stringify({ ...e, id: undefined });
    if (byId.has(e.id)) {
      if (byId.get(e.id) === content) duplicates.push({ id: e.id, reason: 'gleiche id, gleicher Inhalt' });
      else rejected.push({ id: e.id, reason: 'id mit anderem Inhalt (Konflikt)' });
      continue;
    }
    if (e.externalId !== null && byExternal.has(`${e.source}|${e.externalId}`)) {
      duplicates.push({ id: e.id, reason: `externe ID ${e.externalId} bereits erfasst als ${byExternal.get(`${e.source}|${e.externalId}`)}` });
      continue;
    }
    const throwKey = `${e.source}|${e.ts}|${e.num}|${e.mult}`;
    if (!e.corrects && byThrow.has(throwKey)) {
      duplicates.push({ id: e.id, reason: `Wurf bereits erfasst als ${byThrow.get(throwKey)}` });
      continue;
    }
    if (e.corrects) {
      if (corrected.has(e.corrects)) { rejected.push({ id: e.id, reason: 'bereits korrigiert' }); continue; }
      const idx = darts.findIndex((d) => d.id === e.corrects);
      if (idx < 0) { rejected.push({ id: e.id, reason: `korrigiert unbekannte id ${e.corrects}` }); continue; }
      corrected.add(e.corrects);
      darts[idx] = { ...e, replaces: e.corrects };
    } else {
      darts.push({ ...e });
      byThrow.set(throwKey, e.id);
      if (e.externalId !== null) byExternal.set(`${e.source}|${e.externalId}`, e.id);
    }
    byId.set(e.id, content);
    accepted.push(e.id);
  }
  return { darts: darts.map(({ corrects, ...d }) => d), accepted, duplicates, rejected };
}
