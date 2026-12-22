// 0.18.0 P5: Schweizer System – Oberflächenlogik über die bestehende Engine.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as V from '../web/swiss-view.mjs';

const names = 'Anna\nBen\nCara\nDirk\n\n  Eva  \n';

test('Namen: Leerzeilen und Leerzeichen werden entfernt', () => {
  assert.deepEqual(V.parseNames(names), ['Anna', 'Ben', 'Cara', 'Dirk', 'Eva']);
});

test('Anlegen: zu wenige Teilnehmer und doppelte Namen werden abgelehnt', () => {
  assert.throws(() => V.newSwissRecord({ name: 'T', namesText: 'A\nB', seed: 1, id: 'x' }));
  assert.throws(() => V.newSwissRecord({ name: 'T', namesText: 'A\na\nC\nD', seed: 1, id: 'x' }));
  assert.throws(() => V.newSwissRecord({ name: ' ', namesText: names, seed: 1, id: 'x' }), RangeError);
});

test('Runde starten, Paarungen anzeigen, Ergebnis eintragen, Tabelle und Status', () => {
  let rec = V.newSwissRecord({ name: 'Clubabend', namesText: names, rounds: 2, seed: 7, id: 'sw1' });
  assert.equal(V.status(rec.t).phase, 'ready');
  rec = V.nextRound(rec);
  const open = V.openPairs(rec.t);
  assert.equal(open.length, 2, 'fünf Teilnehmer: zwei Paarungen und ein Freilos');
  assert.equal(V.status(rec.t).phase, 'running');
  for (const p of open) rec = V.enterResult(rec, { pair: p.value, legsA: 3, legsB: 1 });
  assert.equal(V.status(rec.t).phase, 'between');
  const rows = V.standingRows(rec.t);
  assert.equal(rows.length, 5);
  assert.equal(rows[0].place, 1);
  assert.ok(rows.every((r) => Number.isInteger(r.points)));
});

test('Unentschieden und bereits eingetragene Paarung werden abgelehnt', () => {
  let rec = V.newSwissRecord({ name: 'T', namesText: names, rounds: 1, seed: 3, id: 'sw2' });
  rec = V.nextRound(rec);
  const p = V.openPairs(rec.t)[0];
  assert.throws(() => V.enterResult(rec, { pair: p.value, legsA: 2, legsB: 2 }));
  rec = V.enterResult(rec, { pair: p.value, legsA: 3, legsB: 0 });
  assert.throws(() => V.enterResult(rec, { pair: p.value, legsA: 0, legsB: 3 }));
});

test('Turnier endet nach der letzten Runde', () => {
  let rec = V.newSwissRecord({ name: 'T', namesText: 'A\nB\nC\nD', rounds: 1, seed: 5, id: 'sw3' });
  rec = V.nextRound(rec);
  for (const p of V.openPairs(rec.t)) rec = V.enterResult(rec, { pair: p.value, legsA: 3, legsB: 2 });
  assert.equal(V.status(rec.t).phase, 'finished');
  assert.throws(() => V.nextRound(rec));
});
