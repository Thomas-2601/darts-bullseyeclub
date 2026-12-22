// Checkout PRO: Beispiele aus dem RC2-Auftrag, Gültigkeit aller Wege, Bogeys, Setup.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { finishRoutes, recommend, afterDart, isFinisher, BOGEYS_DOUBLE_3, RULES } from '../src/engine/checkout-pro.js';

test('RC2-Beispiel: 82 mit 3 Darts, DB D16 führt zum Finish (Double-Out)', () => {
  const r = finishRoutes(82, 'double', 3);
  assert.ok(r.some((x) => x.darts.join(' ') === 'DB D16'));
});

test('RC2-Beispiel: bei SB bleiben 57, Finish S17 D20', () => {
  const r = recommend({ remaining: 57, dartsLeft: 2, rule: 'double' });
  assert.equal(r.kind, 'finish');
  assert.deepEqual(r.route, ['S17', 'D20']);
});

test('RC2-Beispiel: 40 mit S20 führt auf 20, D10 beendet', () => {
  const r = recommend({ remaining: 40, dartsLeft: 2, rule: 'double' });
  assert.ok(r.route.includes('D10') || r.route.includes('D20'));
  assert.equal(afterDart(40, { points: 20, label: 'S20', mult: 1, num: 20 }, 'double'), 20);
  assert.equal(afterDart(20, { points: 20, label: 'D10', mult: 2, num: 10 }, 'double'), 0);
});

test('RC2-Beispiel: 62 mit T10 führt auf 32, D16 beendet', () => {
  assert.equal(afterDart(62, { points: 30, label: 'T10', mult: 3, num: 10 }, 'double'), 32);
  assert.ok(finishRoutes(32, 'double', 1).some((r) => r.darts[0] === 'D16'));
});

test('RC2-Beispiel: 70 mit T18 führt auf 16, D8 beendet', () => {
  assert.equal(afterDart(70, { points: 54, label: 'T18', mult: 3, num: 18 }, 'double'), 16);
  assert.ok(finishRoutes(16, 'double', 1).some((r) => r.darts[0] === 'D8'));
});

test('Keine ungültigen Wege: jeder Weg endet auf 0 mit gültigem Finishwurf, nie Bust', () => {
  for (const rule of RULES) for (let rem = 2; rem <= 170; rem++) {
    for (const r of finishRoutes(rem, rule, 3)) {
      let left = rem;
      for (let i = 0; i < r.darts.length; i++) {
        const d = parseLabel(r.darts[i]);
        const n = afterDart(left, d, rule);
        assert.notEqual(n, null, `Bust in ${rem} ${rule} ${r.darts}`);
        left = n;
        if (i < r.darts.length - 1) assert.notEqual(left, 0, 'vorzeitiges Finish im Weg');
      }
      assert.equal(left, 0, `Weg endet nicht auf 0: ${rem} ${rule} ${r.darts}`);
      assert.ok(isFinisher(parseLabel(r.darts.at(-1)), rule));
      assert.ok(r.darts.length <= 3);
    }
  }
});

test('Bogeys: 169, 168, 166, 165, 163, 162, 159 haben bei Double-Out mit 3 Darts keinen Weg', () => {
  for (const b of BOGEYS_DOUBLE_3) assert.equal(finishRoutes(b, 'double', 3).length, 0, `Bogey ${b}`);
  assert.ok(finishRoutes(170, 'double', 3).length > 0);
});

test('Straight-Out erlaubt jeden Finishwurf (Single), Double-Out nicht', () => {
  assert.ok(finishRoutes(20, 'straight', 1).some((r) => r.darts[0] === 'S20'));
  assert.ok(!finishRoutes(20, 'double', 1).some((r) => r.darts[0] === 'S20'));
});

test('Master-Out: Triple ist Finish, Single nicht', () => {
  assert.ok(finishRoutes(30, 'master', 1).some((r) => r.darts[0] === 'T10'));
  assert.ok(!finishRoutes(30, 'master', 1).some((r) => r.darts[0] === 'S30'));
});

test('Setup oberhalb der Finishzone: Reste 181–350 liefern einen Setup-Vorschlag mit ≥2 Darts', () => {
  for (let rem = 181; rem <= 350; rem += 7) {
    const r = recommend({ remaining: rem, dartsLeft: 3, rule: 'double' });
    assert.ok(['setup', 'none'].includes(r.kind), `kind ${r.kind} für ${rem}`);
    if (r.kind === 'setup') assert.ok(r.left >= 2 && r.left <= 170);
  }
});

test('Nach jedem Dart neu: Empfehlung mit weniger Darts ist konsistent', () => {
  const a = recommend({ remaining: 60, dartsLeft: 3, rule: 'double' });
  const b = recommend({ remaining: 60, dartsLeft: 2, rule: 'double' });
  assert.equal(a.kind, 'finish');
  assert.equal(b.kind, 'finish');
});

test('Eingaben: ungültige Reste und Dartzahlen werden abgelehnt', () => {
  assert.throws(() => recommend({ remaining: -1, dartsLeft: 3 }), RangeError);
  assert.throws(() => recommend({ remaining: 40, dartsLeft: 4 }), RangeError);
  assert.throws(() => finishRoutes(40, 'unbekannt', 1), RangeError);
});

test('Empfehlung nie Bust: Rest 1 hat keinen Weg', () => {
  assert.equal(recommend({ remaining: 1, dartsLeft: 3, rule: 'double' }).kind, 'none');
});

function parseLabel(l) {
  if (l === 'SB') return { label: l, num: 25, mult: 1, points: 25 };
  if (l === 'DB') return { label: l, num: 25, mult: 2, points: 50 };
  const mult = { S: 1, D: 2, T: 3 }[l[0]];
  const num = Number(l.slice(1));
  return { label: l, num, mult, points: mult * num };
}
