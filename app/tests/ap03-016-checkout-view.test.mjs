// 0.17.0 P1: Checkout-Ansicht (Sicher / Typisch / Aggressiv, Fehlwürfe, Bogey, Vorbereitung > 170).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkoutPlan } from '../web/checkout-view.mjs';

test('Finish 170 mit 3 Darts: sicherer Weg vorhanden, Fehlwürfe mit Status', () => {
  const p = checkoutPlan(170, 3, 'double');
  assert.equal(p.kind, 'finish');
  assert.deepEqual(p.route, ['T20', 'T20', 'DB']);
  assert.ok(p.misses.length > 0);
  for (const m of p.misses) assert.ok(['possible', 'finish', 'bust', 'no-finish'].includes(m.status));
});

test('Typisch = klassischer Weg aus Tabelle; Sicher = Engine-Empfehlung', () => {
  const p = checkoutPlan(80, 3, 'double');
  assert.ok(p.safe && p.typical);
  assert.ok(Array.isArray(p.typical));
});

test('Bogey-Zahl mit 3 Darts und Double-Out wird erklärt', () => {
  const p = checkoutPlan(169, 3, 'double');
  assert.equal(p.kind, 'none');
  assert.equal(p.bogey, true);
  assert.match(p.text, /Bogey-Zahl 169/);
});

test('Über 170: Vorbereitungswurf statt Finish', () => {
  const p = checkoutPlan(200, 3, 'double');
  assert.equal(p.kind, 'setup');
  assert.ok(p.setup.length >= 1);
  assert.ok(p.left <= 170);
});

test('Ein Dart verbleibend: Fehlwürfe gibt es, Restweg nur wenn Finish in einem Dart', () => {
  const p = checkoutPlan(40, 1, 'double');
  assert.equal(p.kind, 'finish');
  assert.deepEqual(p.route, ['D20']);
});

test('Eingabe wird abgelehnt', () => {
  assert.throws(() => checkoutPlan(0, 3), RangeError);
  assert.throws(() => checkoutPlan(60, 4), RangeError);
  assert.throws(() => checkoutPlan(60, 3, 'foo'), RangeError);
});

import { planLines, missLines } from '../web/checkout-view.mjs';

test('Zeilen: Finish zeigt Sicher, Aggressiv bei Alternative; Setup zeigt Vorbereitung', () => {
  const f = planLines(checkoutPlan(80, 3, 'double'));
  assert.equal(f[0].label, 'Sicher');
  const s = planLines(checkoutPlan(200, 3, 'double'));
  assert.equal(s[0].label, 'Vorbereitung');
  assert.ok(planLines(checkoutPlan(169, 3, 'double')).some((l) => l.label === 'Hinweis' || l.label === 'Bogey'));
});

test('Fehlwurfzeilen: jeder Ausgang hat Treffer und Text, ohne Prozentwerte', () => {
  const m = missLines(checkoutPlan(80, 3, 'double'));
  assert.ok(m.length > 2);
  for (const l of m) { assert.ok(l.hit && l.text); assert.doesNotMatch(l.text, /%/); }
});
