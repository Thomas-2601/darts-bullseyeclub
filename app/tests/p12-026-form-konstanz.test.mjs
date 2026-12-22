// 0.26.0 AP02: Form und Konstanz passen das Ziel nur defensiv an; Gründe werden angegeben.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { goalAdjustment, ADJUST_LIMITS } from '../web/cpu-profile.mjs';

test('ohne ausreichende Stichprobe keine Anpassung', () => {
  assert.equal(goalAdjustment({ enough: false, consistency: 90, averageChange: 9 }).points, 0);
});
test('steigende Form erhöht höchstens um +1', () => {
  const r = goalAdjustment({ enough: true, consistency: 20, averageChange: 6 });
  assert.equal(r.points, 1);
  assert.match(r.reasons.join(' '), /steigend/);
});
test('starke Schwankung senkt um −1', () => {
  assert.equal(goalAdjustment({ enough: true, consistency: 45, averageChange: 0 }).points, -1);
});
test('fallende Form und Schwankung zusammen bleiben im Limit −2', () => {
  const r = goalAdjustment({ enough: true, consistency: 60, averageChange: -5 });
  assert.equal(r.points, -2);
  assert.ok(r.points >= ADJUST_LIMITS.min && r.points <= ADJUST_LIMITS.max);
});
test('unauffällige Werte ergeben keine Anpassung mit Begründung', () => {
  const r = goalAdjustment({ enough: true, consistency: 20, averageChange: 0 });
  assert.equal(r.points, 0);
  assert.match(r.reasons.join(' '), /unauffällig/);
});
test('fehlende Konstanz- oder Formwerte werden nicht geraten', () => {
  assert.equal(goalAdjustment({ enough: true, consistency: null, averageChange: null }).points, 0);
});
