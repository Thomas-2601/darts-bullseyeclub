// Universelle Dart-Ereignisschnittstelle (AP 08). Herstellerneutral: nimmt Wurfereignisse aus beliebigen Quellen
// (manuelle Eingabe, externe Erkennung, Nachlieferung) entgegen und führt sie in eine feste Reihenfolge.
// Keine Adapter, keine Endpunkte, keine Zugangsdaten. Adapter und Kamera-Auswertung liegen bei ChatGPT.
//
// Ein Ereignis gehört zu einem Platz (Match, Spieler, Aufnahme, Dart). Ein Platz hat genau einen gültigen Wurf.
// Ereignisse dürfen in beliebiger Reihenfolge eintreffen; angewendet wird in der Reihenfolge der Plätze.
// Eine Korrektur ersetzt den Wurf eines Platzes und bleibt im Verlauf nachvollziehbar.
import { dart, label, allDarts } from './board.js';
import { isPlainObject, isInt } from './validate.js';
import { throwDart, endVisit, currentPlayer, currentIndex } from './x01.js';

export const EVENT_FORMAT = 'darts-event-hub';
export const EVENT_VERSION = 1;
export const COORD_SYSTEM = 'board-mm-v1'; // Mittelpunkt (0,0), Einheit Millimeter, positive x nach rechts, y nach oben.

const ID_RE = /^[A-Za-z0-9._:-]{1,64}$/;
const SOURCE_RE = /^[A-Za-z0-9._-]{1,40}$/;

export function createEventHub({ matchId }) {
  if (typeof matchId !== 'string' || !ID_RE.test(matchId)) throw new RangeError('matchId: gültige ID');
  return { format: EVENT_FORMAT, version: EVENT_VERSION, matchId, events: [], byId: {}, bySlot: {}, byExternal: {}, history: [] };
}

function slotKey(player, visit, dartNo) {
  return `${player}|${visit}|${dartNo}`;
}

// Prüft und normiert ein Ereignis. Keine Seiteneffekte.
export function normalizeDartEvent(raw, matchId) {
  if (!isPlainObject(raw)) throw new RangeError('Ereignis: Objekt erwartet');
  const allowed = ['id', 'matchId', 'source', 'externalId', 'player', 'visit', 'dartNo', 'ts', 'field', 'points', 'target', 'coords', 'confidence', 'corrects', 'seq'];
  for (const k of Object.keys(raw)) if (!allowed.includes(k)) throw new RangeError(`Ereignis: unbekanntes Feld „${k}“`);
  if (typeof raw.id !== 'string' || !ID_RE.test(raw.id)) throw new RangeError('id: gültige ID (1–64 Zeichen)');
  if (raw.matchId !== matchId) throw new RangeError('matchId passt nicht zum Stream');
  if (typeof raw.source !== 'string' || !SOURCE_RE.test(raw.source)) throw new RangeError('source: gültige Quellenkennung');
  if (raw.externalId !== undefined && (typeof raw.externalId !== 'string' || !ID_RE.test(raw.externalId))) throw new RangeError('externalId: gültige ID');
  if (!isInt(raw.player, 0, 7)) throw new RangeError('player: Index 0–7');
  if (!isInt(raw.visit, 1, 1000000)) throw new RangeError('visit: positive ganze Zahl');
  if (!isInt(raw.dartNo, 1, 3)) throw new RangeError('dartNo: 1–3');
  if (typeof raw.ts !== 'string' || Number.isNaN(Date.parse(raw.ts))) throw new RangeError('ts: ISO-Zeitstempel');
  if (!isPlainObject(raw.field) || !Number.isInteger(raw.field.num) || !Number.isInteger(raw.field.mult)) throw new RangeError('field: {num, mult} erwartet');
  const known = allDarts().some((d) => d.num === raw.field.num && d.mult === raw.field.mult);
  if (!known) throw new RangeError(`field: ${raw.field.num}×${raw.field.mult} gibt es nicht`);
  const d = dart(raw.field.num, raw.field.mult);
  // Punktwert: wird aus dem Feld berechnet. Eine mitgelieferte Angabe muss übereinstimmen.
  if (raw.points !== undefined && raw.points !== d.points) throw new RangeError(`points ${raw.points} passt nicht zum Feld (${d.points})`);
  let target = null;
  if (raw.target !== undefined && raw.target !== null) {
    if (!isPlainObject(raw.target) || !Number.isInteger(raw.target.num) || !Number.isInteger(raw.target.mult)) throw new RangeError('target: {num, mult}');
    if (!allDarts().some((x) => x.num === raw.target.num && x.mult === raw.target.mult)) throw new RangeError('target: Feld gibt es nicht');
    target = { num: raw.target.num, mult: raw.target.mult };
  }
  let coords = null;
  if (raw.coords !== undefined && raw.coords !== null) {
    const c = raw.coords;
    if (!isPlainObject(c) || typeof c.x !== 'number' || typeof c.y !== 'number' || !Number.isFinite(c.x) || !Number.isFinite(c.y)) throw new RangeError('coords: x, y als Zahl');
    if (c.system !== COORD_SYSTEM) throw new RangeError(`coords.system muss ${COORD_SYSTEM} sein`);
    if (c.unit !== 'mm') throw new RangeError('coords.unit muss mm sein');
    if (c.calibrationId !== undefined && (typeof c.calibrationId !== 'string' || !ID_RE.test(c.calibrationId))) throw new RangeError('calibrationId: gültige ID');
    coords = { x: c.x, y: c.y, system: COORD_SYSTEM, unit: 'mm', calibrationId: c.calibrationId ?? null };
  }
  if (raw.confidence !== undefined && (typeof raw.confidence !== 'number' || raw.confidence < 0 || raw.confidence > 1)) throw new RangeError('confidence: 0–1');
  if (raw.corrects !== undefined && (typeof raw.corrects !== 'string' || !ID_RE.test(raw.corrects))) throw new RangeError('corrects: gültige ID');
  if (raw.corrects === raw.id) throw new RangeError('Ein Ereignis kann sich nicht selbst korrigieren');
  if (raw.seq !== undefined && !isInt(raw.seq, 0, 1e12)) throw new RangeError('seq: nichtnegative ganze Zahl');
  return {
    id: raw.id, matchId, source: raw.source, externalId: raw.externalId ?? null,
    player: raw.player, visit: raw.visit, dartNo: raw.dartNo, ts: new Date(raw.ts).toISOString(),
    field: { num: d.num, mult: d.mult, label: label(d), points: d.points },
    target, coords, confidence: raw.confidence ?? null, corrects: raw.corrects ?? null, seq: raw.seq ?? null,
  };
}

// Nimmt ein Ereignis entgegen. Ergebnisstatus:
//   accepted    neu, Platz frei
//   duplicate   identische Wiederlieferung (gleiche id, gleiche externe ID oder gleicher Wurf auf dem Platz)
//   corrected   Korrektur eines bestehenden Platzes (Verlauf bleibt erhalten)
//   conflict    anderer Wurf auf belegtem Platz ohne Korrektur → abgelehnt
//   rejected    Eingabefehler (Fehler, Hub unverändert)
// Die Reihenfolge der Eintreffens spielt keine Rolle: Anwendung erfolgt über Plätze (applyPending).
export function ingestDartEvent(hub, raw) {
  let e;
  try {
    e = normalizeDartEvent(raw, hub.matchId);
  } catch (err) {
    return { hub, status: 'rejected', reason: err.message };
  }
  const next = structuredClone(hub);
  if (next.byId[e.id]) {
    const same = JSON.stringify(stripMeta(next.byId[e.id])) === JSON.stringify(stripMeta(e));
    return { hub, status: same ? 'duplicate' : 'conflict', reason: same ? 'gleiche id' : `id ${e.id} mit anderem Inhalt` };
  }
  if (e.externalId && next.byExternal[`${e.source}|${e.externalId}`]) {
    return { hub, status: 'duplicate', reason: `externe ID ${e.externalId} bereits erfasst` };
  }
  const key = slotKey(e.player, e.visit, e.dartNo);
  const slot = next.bySlot[key];
  if (e.corrects) {
    const old = next.byId[e.corrects];
    if (!old) return { hub, status: 'rejected', reason: `korrigiert unbekanntes Ereignis ${e.corrects}` };
    if (old.corrects) return { hub, status: 'rejected', reason: 'Korrektur einer Korrektur ist nicht zulässig; auf das Original verweisen' };
    if (old.player !== e.player || old.visit !== e.visit || old.dartNo !== e.dartNo) return { hub, status: 'rejected', reason: 'Korrektur muss denselben Platz betreffen' };
    if (next.bySlot[key] !== old.id) return { hub, status: 'rejected', reason: 'Korrektur zu einem überholten Ereignis' };
    next.byId[e.id] = e;
    next.events.push(e);
    next.bySlot[key] = e.id;
    next.history.push({ replaced: old.id, by: e.id, reason: 'correction' });
    if (e.externalId) next.byExternal[`${e.source}|${e.externalId}`] = e.id;
    return { hub: next, status: 'corrected', reason: `Korrektur von ${old.id}` };
  }
  if (slot) {
    const prev = next.byId[slot];
    const same = prev.field.num === e.field.num && prev.field.mult === e.field.mult;
    if (same) {
      // Gleicher Wurf von einer anderen Quelle: als Duplikat markieren, nicht doppelt zählen.
      next.byId[e.id] = { ...e, duplicateOf: prev.id };
      next.history.push({ duplicateOf: prev.id, id: e.id, reason: 'duplicate' });
      return { hub: next, status: 'duplicate', reason: `Wurf auf Platz bereits von ${prev.id}` };
    }
    return { hub, status: 'conflict', reason: `Platz ${key} belegt mit anderem Wurf; Korrektur nötig` };
  }
  next.byId[e.id] = e;
  next.events.push(e);
  next.bySlot[key] = e.id;
  if (e.externalId) next.byExternal[`${e.source}|${e.externalId}`] = e.id;
  return { hub: next, status: 'accepted', reason: '' };
}

function stripMeta(e) {
  const { duplicateOf, ...rest } = e;
  return rest;
}

// Wendet alle Ereignisse in Platzreihenfolge auf ein Match an. Lücken (fehlende Plätze) halten die Anwendung an.
// Rückgabe: { match, applied, pending: [slot], stoppedAt }. Das Match wird nur durch throwDart/endVisit verändert.
export function applyPending(hub, match) {
  const applied = [];
  const stale = [];
  let stoppedAt = null;
  const slots = Object.entries(hub.bySlot).map(([k, id]) => {
    const [p, v, d] = k.split('|').map(Number);
    return { p, v, d, id };
  }).sort((a, b) => a.v - b.v || a.d - b.d || a.p - b.p);
  for (const s of slots) {
    if (match.finished) break;
    if (s.v < match.visitNo) { stale.push(s.id); continue; } // Spätes Ereignis: Platz liegt vor dem Matchfortschritt
    if (s.v > match.visitNo) {
      if (match.visitDarts > 0) endVisit(match); // Aufnahme wurde vorzeitig beendet
      if (s.v !== match.visitNo) { stoppedAt = s; break; }
    }
    if (currentIndex(match) !== s.p) { stoppedAt = s; break; } // falscher Spieler: Lücke vor diesem Platz
    if (s.d !== match.visitDarts + 1) { stoppedAt = s; break; } // Dart-Lücke
    const e = hub.byId[s.id];
    throwDart(match, dart(e.field.num, e.field.mult), e.target ? e.target : null, {});
    applied.push(s.id);
  }
  const pending = slots.filter((s) => !applied.includes(s.id)).map((s) => ({ player: s.p, visit: s.v, dartNo: s.d }));
  return { match, applied, pending, stale, stoppedAt };
}

export { currentPlayer };
