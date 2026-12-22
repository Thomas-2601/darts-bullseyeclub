import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rankedFinishes, setupSuggestion, recommend } from '../src/engine/checkout-plan.js';
import { outs } from '../src/engine/checkout.js';
import { label } from '../src/engine/board.js';

test('C09: Alle Finishes stimmen mit der Engine überein und enden auf Double', () => {
  for (const rem of [2, 32, 40, 100, 170]) {
    const list = rankedFinishes(rem, { end: 'double', maxDarts: 3 });
    assert.equal(list.length, outs(rem, 'double', 3).length);
    for (const f of list) {
      const last = f.route.at(-1);
      assert.ok(last.mult === 2 || (last.num === 25 && last.mult === 2), 'Finish auf Double');
      assert.equal(f.route.reduce((a, d) => a + d.points, 0), rem);
    }
  }
});

test('C09: Rangfolge: weniger Darts zuerst, bevorzugtes Doppel vor anderem', () => {
  const list = rankedFinishes(32, { maxDarts: 3, preferredDoubles: [16] });
  assert.equal(list[0].labels.at(-1), 'D16');
  assert.ok(list[0].darts <= list.at(-1).darts);
});

test('C09: Rest 170 hat einen Weg in drei Darts (T20 T20 DB)', () => {
  const best = recommend(170, { dartsLeft: 3 });
  assert.equal(best.mode, 'finish');
  assert.deepEqual(best.best.labels, ['T20', 'T20', 'DB']);
});

test('C09: Mit einem Dart und ohne Weg liefert die Empfehlung keine Vorlage', () => {
  const r = recommend(100, { dartsLeft: 1 });
  assert.equal(r.mode, 'setup');
  assert.equal(r.best, null);
});

test('C09: Vorlage lässt ein bevorzugtes Doppel übrig', () => {
  const sugg = setupSuggestion(60, { dartsLeft: 3, preferredDoubles: [20] });
  assert.ok(sugg.length > 0);
  assert.ok(sugg.some((s) => s.finish.labels.at(-1) === 'D20'), 'mindestens eine Vorlage endet auf D20');
  for (const s of sugg) assert.ok(s.finish.darts <= 2, 'Vorlage hat höchstens zwei Darts Rest');
});

test('C09: Eingaben werden geprüft', () => {
  assert.throws(() => rankedFinishes(40, { end: 'falsch' }), /Out-Regel/);
  assert.throws(() => rankedFinishes(1, {}), /Restzahl/);
  assert.throws(() => recommend(40, { dartsLeft: 4 }), RangeError);
  assert.equal(label({ num: 20, mult: 2 }), 'D20');
});
