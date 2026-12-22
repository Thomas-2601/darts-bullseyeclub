import { test } from 'node:test';
import assert from 'node:assert/strict';
import { coordsToDart, normalizeEvent, ingest, GEOMETRY } from '../src/engine/dart-input.js';
import { label } from '../src/engine/board.js';

const TS = '2026-12-20T12:00:00Z';
const ev = (o) => ({ source: 'cam1', ts: TS, ...o });

test('C10: Koordinaten werden auf Felder abgebildet (20 oben, im Uhrzeigersinn)', () => {
  const L = (x, y) => label(coordsToDart(x, y));
  assert.equal(L(0, 50), 'S20');
  assert.equal(L(0, 103), 'T20');
  assert.equal(L(0, 165), 'D20');
  assert.equal(L(0, 3), 'DB');
  assert.equal(L(0, 12), 'SB');
  assert.equal(L(0, 0), 'DB');
  assert.equal(L(0, 300), 'Fehl');
  assert.equal(L(100, 0), 'T6');   // rechts, 6
  assert.equal(L(-100, 0), 'T11'); // links, 11
  assert.equal(L(0, -100), 'T3');  // unten, 3
  assert.equal(GEOMETRY.tripleOuter, 107);
});

test('C10: Koordinaten außerhalb des Bereichs werden abgelehnt', () => {
  assert.throws(() => coordsToDart(400, 0), RangeError);
  assert.throws(() => coordsToDart(NaN, 0), RangeError);
});

test('C10: Ereignis mit Feld und Koordinate muss übereinstimmen', () => {
  assert.throws(() => normalizeEvent(ev({ id: 'x1', num: 5, mult: 1, x: 0, y: 165 })), /widersprechen/);
  const ok = normalizeEvent(ev({ id: 'x2', num: 20, mult: 2, x: 0, y: 165 }));
  assert.equal(ok.num, 20);
  assert.equal(ok.mult, 2);
});

test('C10: Pflichtfelder, IDs und unbekannte Felder werden geprüft', () => {
  assert.throws(() => normalizeEvent(ev({ id: 'a b', num: 1, mult: 1 })), /id/);
  assert.throws(() => normalizeEvent({ id: 'x', source: 'c', ts: 'nicht', num: 1, mult: 1 }), /ts/);
  assert.throws(() => normalizeEvent(ev({ id: 'x3', num: 1, mult: 1, hack: true })), /unbekanntes Feld/);
  assert.throws(() => normalizeEvent(ev({ id: 'x4', num: 25, mult: 3 })), /Bull/);
  assert.throws(() => normalizeEvent(ev({ id: 'x5', num: 1, mult: 1, corrects: 'x5' })), /selbst/);
});

test('C10: Duplikate (gleiche id oder gleicher Wurf) werden gezählt, nicht doppelt gewertet', () => {
  const r = ingest([
    ev({ id: 'd1', num: 20, mult: 3 }),
    ev({ id: 'd1', num: 20, mult: 3 }),
    ev({ id: 'd2', num: 20, mult: 3 }),
    ev({ id: 'd3', num: 5, mult: 1, ts: '2026-12-20T12:00:01Z' }),
  ]);
  assert.equal(r.darts.length, 2);
  assert.equal(r.duplicates.length, 2);
  assert.equal(r.duplicates[0].reason, 'gleiche id, gleicher Inhalt');
});

test('C10: Konflikt bei gleicher id mit anderem Inhalt wird abgelehnt', () => {
  const r = ingest([ev({ id: 'c1', num: 20, mult: 3 }), ev({ id: 'c1', num: 19, mult: 3 })]);
  assert.equal(r.darts.length, 1);
  assert.match(r.rejected[0].reason, /Konflikt/);
});

test('C10: Korrektur ersetzt genau einen vorhandenen Dart, nur einmal', () => {
  const r = ingest([
    ev({ id: 'k1', num: 5, mult: 1, ts: '2026-12-20T12:00:01Z' }),
    ev({ id: 'k2', num: 19, mult: 1, ts: '2026-12-20T12:00:02Z', corrects: 'k1' }),
    ev({ id: 'k3', num: 18, mult: 1, ts: '2026-12-20T12:00:03Z', corrects: 'k1' }),
    ev({ id: 'k4', num: 18, mult: 1, ts: '2026-12-20T12:00:04Z', corrects: 'nichtda' }),
  ]);
  assert.deepEqual(r.darts.map((d) => d.num), [19]);
  assert.equal(r.rejected.length, 2);
  assert.ok(r.rejected.some((x) => /bereits korrigiert/.test(x.reason)));
});

test('C10: Ungültige Ereignisse werden im Bericht begründet, nicht still entfernt', () => {
  const r = ingest([ev({ id: 'g1', num: 99, mult: 1 }), ev({ id: 'g2', num: 0, mult: 0 })]);
  assert.equal(r.rejected.length, 1);
  assert.equal(r.darts.length, 1);
  assert.equal(r.darts[0].num, 0);
});
