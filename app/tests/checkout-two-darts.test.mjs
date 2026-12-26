import test from 'node:test';
import assert from 'node:assert/strict';
import {checkoutPlan} from '../web/checkout-view.mjs';

// Rest 42 mit 2 Darts (nach einem Dart in der Aufnahme) muss ein Finish zeigen, kein Bogey.
test('Rest 42 mit 2 Darts: Finish über S10 D16', () => {
  const p = checkoutPlan(42, 2, 'double');
  assert.equal(p.kind, 'finish');
  assert.deepEqual(p.route, ['S10', 'D16']);
});

test('Rest 42 mit 3 Darts bleibt ebenfalls ein Finish', () => {
  assert.equal(checkoutPlan(42, 3, 'double').kind, 'finish');
});
