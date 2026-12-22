// AP 02: taktische Checkout-Engine (checkout-tactics.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rankCheckoutRoutes, recommendRoute } from '../src/engine/checkout-tactics.js';
import { outs } from '../src/engine/checkout.js';

test('AP02: Die Rangliste ist nach Trefferwahrscheinlichkeit sortiert und enthält nur gültige Wege', () => {
  for (const rem of [32, 40, 50, 81, 110, 150]) {
    const r = rankCheckoutRoutes(rem, 'double', 3, { persona: 'doubles', level: 6 });
    for (let i = 1; i < r.options.length; i++) assert.ok(r.options[i - 1].probability >= r.options[i].probability, `rem ${rem}`);
    for (const o of r.options) {
      const sum = o.route.reduce((a, l) => a + (l.startsWith('DB') ? 50 : l.startsWith('SB') ? 25 : Number(l.replace(/^[TDS]/, '')) * ({ T: 3, D: 2, S: 1 }[l[0]])), 0);
      assert.equal(sum, rem, `Weg ${o.route.join(' ')} trifft den Rest ${rem}`);
      assert.ok(o.route.at(-1).startsWith('D') || o.route.at(-1) === 'DB', 'Double-Out endet auf Doppel');
    }
  }
});

test('AP02: Jede Empfehlung hat eine Begründung mit Wahrscheinlichkeit und Dartzahl', () => {
  const r = recommendRoute(32, 'double', 1, { persona: 'balanced', level: 7 });
  assert.equal(r.recommended.route[0], 'D16');
  assert.match(r.reason, /Trefferwahrscheinlichkeit \d+\.\d %/);
  assert.match(r.reason, /1 Dart/);
  assert.match(r.reason, /bevorzugtem Doppel D16/);
});

test('AP02: Bogey-Rest ohne Finish in der gegebenen Dartzahl gibt keine Empfehlung, sondern eine Begründung', () => {
  const r = recommendRoute(169, 'double', 3);
  assert.equal(r.bogey, true);
  assert.equal(r.recommended, null);
  assert.match(r.reason, /nicht auszuchecken/);
  assert.equal(outs(169, 'double', 3).length, 0);
});

test('AP02: Straight-Out und Master-Out werden unterstützt', () => {
  const s = recommendRoute(2, 'straight', 1, { persona: 'balanced', level: 8 });
  assert.deepEqual(s.recommended.route, ['S2']);
  const m = rankCheckoutRoutes(36, 'master', 3, { persona: 'balanced', level: 8 });
  for (const o of m.options) assert.ok(o.route.at(-1).startsWith('T') || o.route.at(-1).startsWith('D') || o.route.at(-1) === 'DB' || o.route.at(-1).startsWith('S'), 'Master-Out-Ende gültig');
});

test('AP02: Erwartete Dartanzahl steigt mit geringerer Trefferwahrscheinlichkeit', () => {
  const weak = rankCheckoutRoutes(40, 'double', 3, { persona: 'balanced', level: 1 }).options[0];
  const strong = rankCheckoutRoutes(40, 'double', 3, { persona: 'balanced', level: 10 }).options[0];
  assert.ok(weak.expectedDarts > strong.expectedDarts);
});

test('AP02: Eingaben werden geprüft', () => {
  assert.throws(() => rankCheckoutRoutes(1, 'double', 3), /Rest/);
  assert.throws(() => rankCheckoutRoutes(40, 'double', 4), /dartsLeft/);
  assert.throws(() => rankCheckoutRoutes(40, 'double', 2, { persona: 'gibtsnicht' }), /unbekannt/);
});
