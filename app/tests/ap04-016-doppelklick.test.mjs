// 0.19.0 P0: Doppelklick-Schutz. Ersetzt die 0.17-Fassung (350 ms, alle Wurfaktionen), die schnelle Würfe verschluckte.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRepeatGuard } from '../web/input-guard.mjs';

test('Drei schnell eingegebene T20 werden alle gezählt', () => {
  const g = createRepeatGuard();
  assert.equal(g('hit:T20', { x: 300, y: 200, t: 0 }), false);
  assert.equal(g('hit:T20', { x: 300, y: 200, t: 150 }), false);
  assert.equal(g('hit:T20', { x: 301, y: 199, t: 300 }), false);
});

test('Dieselbe Eingabe an derselben Stelle innerhalb 40 ms wird als Duplikat blockiert', () => {
  const g = createRepeatGuard();
  assert.equal(g('hit:T20', { x: 300, y: 200, t: 0 }), false);
  assert.equal(g('hit:T20', { x: 300, y: 200, t: 5 }), true);
});

test('Zwei verschiedene Stellen gleichzeitig sind keine Duplikate', () => {
  const g = createRepeatGuard();
  assert.equal(g('hit:T20', { x: 300, y: 200, t: 0 }), false);
  assert.equal(g('hit:S20', { x: 150, y: 200, t: 2 }), false);
});

test('Bestätigung einer Aufnahme: zweiter Klick innerhalb 40 ms blockiert, später nicht', () => {
  const g = createRepeatGuard();
  assert.equal(g('confirm-draft', { t: 0 }), false);
  assert.equal(g('confirm-draft', { t: 10 }), true);
  assert.equal(g('confirm-draft', { t: 500 }), false);
});

test('Navigation und Korrektur werden nie blockiert', () => {
  const g = createRepeatGuard();
  assert.equal(g('undo', { t: 0 }), false);
  assert.equal(g('undo', { t: 1 }), false);
});

test('Zeitstempel ohne Zeitrückgang: Rückwärtssprung blockiert nicht', () => {
  const g = createRepeatGuard();
  assert.equal(g('hit:D1', { x: 1, y: 1, t: 100 }), false);
  assert.equal(g('hit:D1', { x: 1, y: 1, t: 90 }), false);
});
