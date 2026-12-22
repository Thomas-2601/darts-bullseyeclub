// 0.14.0 AP03: Fixtures aus dem Mega-Auftrag. Jeder genannte Rest braucht eine legale Route mit höchstens 3 Darts,
// die auf ein Doppel endet (Double-Out). Gleiche Eingabe liefert immer dieselbe Empfehlung.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { finishRoutes, recommend, afterDart } from '../src/engine/checkout-pro.js';

const FIXTURES = [61, 62, 70, 72, 81, 82, 86, 90, 92, 100, 110, 121, 126, 130, 132, 135, 136, 141, 156, 161, 164, 167, 170];

test('Fixtures: jeder Rest hat eine Doppel-Route mit höchstens 3 Darts', () => {
  for (const rem of FIXTURES) {
    const routes = finishRoutes(rem, 'double', 3);
    assert.ok(routes.length > 0, `Rest ${rem} ohne Route`);
    for (const r of routes) {
      assert.ok(r.darts.length >= 1 && r.darts.length <= 3, `Rest ${rem}: ${r.darts.length} Darts`);
      assert.ok(r.last.startsWith('D') || r.last === 'DB', `Rest ${rem}: endet auf ${r.last}`);
    }
  }
});

test('Fixtures: Empfehlung ist deterministisch und lehnt ungültige Eingaben ab', () => {
  for (const rem of FIXTURES) {
    const a = JSON.stringify(recommend({ remaining: rem, dartsLeft: 3, rule: 'double' }));
    const b = JSON.stringify(recommend({ remaining: rem, dartsLeft: 3, rule: 'double' }));
    assert.equal(a, b, `Rest ${rem}`);
  }
  assert.equal(recommend({ remaining: 0, dartsLeft: 3, rule: 'double' }).kind, 'done'); // Leg bereits beendet, kein Fehler
  assert.throws(() => recommend({ remaining: 80, dartsLeft: 0, rule: 'double' }), RangeError);
});

test('Fehlwurf-Ausweg: afterDart liefert für Bust null und für Restwert 1 (Double-Out) null', () => {
  assert.equal(afterDart(10, { num: 20, mult: 1, points: 20 }, 'double'), null); // Rest würde -10
  assert.equal(afterDart(3, { num: 1, mult: 2, points: 2 }, 'double'), null); // Rest 1 ist bei Double-Out Bust
});
