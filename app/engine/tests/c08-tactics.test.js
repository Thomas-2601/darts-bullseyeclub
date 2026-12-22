import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tacticalAim } from '../src/engine/tactics.js';
import { outs } from '../src/engine/checkout.js';

test('C08: Taktik gibt für Rest über 60 Triple 20, sonst einen Plan', () => {
  assert.equal(tacticalAim(100, { dartsLeft: 3 }).num, 20);
  assert.equal(tacticalAim(100, { dartsLeft: 3 }).mult, 3);
  const a = tacticalAim(32, { dartsLeft: 1, preferredDoubles: [16] });
  assert.deepEqual([a.num, a.mult], [16, 2]);
});

test('C08: Der Aim ist immer ein gültiges Feld', () => {
  for (let rem = 2; rem <= 170; rem++) {
    for (const dl of [1, 2, 3]) {
      const a = tacticalAim(rem, { dartsLeft: dl });
      assert.ok(Number.isInteger(a.num) && a.num >= 1 && a.num <= 25, `num ${a.num} für ${rem}`);
      assert.ok([1, 2, 3].includes(a.mult));
      if (a.num === 25) assert.ok(a.mult === 1 || a.mult === 2, 'Bull hat kein Triple');
    }
  }
});

test('C08: Finish-Empfehlungen sind echte Finishes der Engine', () => {
  const a = tacticalAim(40, { dartsLeft: 1 });
  assert.ok(outs(40, 'double', 1).some((r) => r[0].num === a.num && r[0].mult === a.mult), 'D20 ist der einzige Weg in einem Dart');
});

test('C08: Ungültige Eingaben werden abgelehnt', () => {
  assert.throws(() => tacticalAim(1, {}), RangeError);
  assert.throws(() => tacticalAim(50, { dartsLeft: 4 }), RangeError);
});
