// 0.15.0 AP03: Fehlwurf-Alternativen beim Checkout, Fixtures aus dem Megaauftrag, Ausgangslogik.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { missOutcomes, missAlternatives, BOARD_ORDER, recommend, afterDart } from '../src/engine/checkout-pro.js';

const L = (label) => ({ label });

test('Scheibe: 20 Felder, jedes Feld hat zwei Nachbarn, Reihenfolge stimmt', () => {
  assert.equal(new Set(BOARD_ORDER).size, 20);
  assert.deepEqual(BOARD_ORDER.slice(0, 3), [20, 1, 18]);
});

test('Ausgänge: geplanter Treffer, Single/Double/Triple desselben Feldes, Nachbarn, Fehlwurf', () => {
  const o = missOutcomes(L('T20')).map((x) => x.label);
  assert.equal(o[0], 'T20');
  assert.ok(o.includes('S20') && o.includes('D20'));
  assert.ok(o.includes('T1') && o.includes('T5'), 'Nachbarn 1 und 5 im Triple-Ring');
  assert.equal(o.at(-1), 'Fehlwurf');
  assert.equal(new Set(o).size, o.length, 'keine Doppelungen');
});

test('Ausgänge: Bullseye hat nur Treffer und Fehlwurf', () => {
  assert.deepEqual(missOutcomes(L('DB')).map((x) => x.label), ['DB', 'Fehlwurf']);
});

test('Fixture 80, Plan T20: Treffer lässt 20, Fehlwurf lässt 80', () => {
  const alt = missAlternatives({ remaining: 80, dartsLeft: 3, planned: L('T20'), rule: 'double', profile: 'pro' });
  const hit = alt.find((a) => a.outcome === 'planned');
  const miss = alt.find((a) => a.kind === 'fehlwurf');
  assert.equal(hit.remaining, 20);
  assert.equal(hit.recommendation.kind, 'finish');
  assert.deepEqual(hit.recommendation.route, ['D10']);
  assert.equal(miss.remaining, 80);
  assert.equal(miss.recommendation.kind, recommend({ remaining: 80, dartsLeft: 2, rule: 'double', profile: 'pro' }).kind);
});

test('Bust-Ausgänge sind sichtbar markiert und haben keinen Rest', () => {
  const alt = missAlternatives({ remaining: 40, dartsLeft: 2, planned: L('T20'), rule: 'double' });
  const bust = alt.filter((a) => a.bust);
  assert.ok(bust.length > 0);
  for (const b of bust) { assert.equal(b.remaining, null); assert.equal(b.recommendation.kind, 'bust'); }
});

test('Restweg wird je Ausgang neu berechnet (Rest und Empfehlung passen zusammen)', () => {
  const alt = missAlternatives({ remaining: 60, dartsLeft: 3, planned: L('S20'), rule: 'double' });
  for (const a of alt.filter((x) => !x.bust && x.remaining > 0)) {
    assert.equal(afterDart(60, { points: a.label === 'Fehlwurf' ? 0 : Number(a.label.slice(1)) * (a.label[0] === 'D' ? 2 : a.label[0] === 'T' ? 3 : 1), label: a.label }, 'double'), a.remaining, a.label);
  }
});

test('Ende des Visits: letzter Dart ohne Restdarts ergibt keine Folgeempfehlung', () => {
  const alt = missAlternatives({ remaining: 30, dartsLeft: 1, planned: L('S10'), rule: 'double' });
  const miss = alt.find((a) => a.kind === 'fehlwurf');
  assert.equal(miss.recommendation.kind, 'none');
});

test('Eingabe: ungültiger Plan oder Rest werden abgelehnt', () => {
  assert.throws(() => missAlternatives({ remaining: 60, dartsLeft: 3, planned: L('X9') }), TypeError);
  assert.throws(() => missAlternatives({ remaining: -1, dartsLeft: 3, planned: L('S20') }), RangeError);
  assert.throws(() => missAlternatives({ remaining: 60, dartsLeft: 4, planned: L('S20') }), RangeError);
});
