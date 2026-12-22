// B (0.12.0): kontinuierliche Zielstärke, opt-in. Mischung, Determinismus, Modi, sanfte Anpassung.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mixFor, levelForVisit, hash01, targetFromProfile, adjustTarget, describeStrength, STRENGTH_MIN, STRENGTH_MAX, MAX_STEP_PER_MATCH } from '../src/engine/strength.js';

test('Stufenmitten werden exakt getroffen (20 = Stufe 1, 110 = Stufe 10)', () => {
  assert.deepEqual([mixFor(20).lower, mixFor(20).weight], [1, 0]);
  assert.equal(mixFor(110).upper, 10);
});

test('Zwischenwerte: Gewichte ergeben 1 und liegen zwischen zwei benachbarten Stufen', () => {
  for (let t = 20; t <= 110; t += 0.5) {
    const m = mixFor(t);
    assert.equal(m.upper, m.lower + 1 <= 10 ? m.lower + 1 : 10);
    assert.ok(m.weight >= 0 && m.weight <= 1);
  }
  const m = mixFor(25);
  assert.equal(m.lower, 1);
  assert.equal(m.upper, 2);
  assert.ok(Math.abs(m.weight - 0.5) < 1e-9);
});

test('Außerhalb 20–110 wird geklemmt und als geklemmt ausgewiesen', () => {
  assert.equal(mixFor(5).target, STRENGTH_MIN);
  assert.equal(mixFor(5).clamped, true);
  assert.equal(mixFor(200).target, STRENGTH_MAX);
});

test('Eingabe: keine Zahl wird abgelehnt', () => {
  assert.throws(() => mixFor('50'), TypeError);
  assert.throws(() => mixFor(NaN), TypeError);
});

test('Determinismus: gleicher Seed und gleiche Aufnahme geben immer dieselbe Stufe', () => {
  for (let v = 1; v <= 200; v++) assert.equal(levelForVisit(45, 7, v), levelForVisit(45, 7, v));
  assert.equal(hash01(7, 3), hash01(7, 3));
});

test('Aufnahmen-Mischung trifft den Anteil der oberen Stufe (grob, 20000 Aufnahmen)', () => {
  const m = mixFor(45);
  let up = 0;
  for (let v = 1; v <= 20000; v++) if (levelForVisit(45, 11, v) === m.upper) up++;
  assert.ok(Math.abs(up / 20000 - m.weight) < 0.02, `Anteil ${up / 20000} vs ${m.weight}`);
});

test('Modi: gleich / +5 / +10 verschieben das Ziel um den Modus-Wert', () => {
  assert.equal(targetFromProfile(60, 'equal'), 60);
  assert.equal(targetFromProfile(60, 'plus5'), 65);
  assert.equal(targetFromProfile(60, 'plus10'), 70);
  assert.throws(() => targetFromProfile(60, 'plus20'), RangeError);
});

test('Sanfte Anpassung: nie während eines Matches, nie manuell, höchstens 5 Punkte', () => {
  assert.equal(adjustTarget({ current: 50, proposed: 80, matchInProgress: true }).changed, false);
  assert.equal(adjustTarget({ current: 50, proposed: 80, manual: true }).changed, false);
  const a = adjustTarget({ current: 50, proposed: 80 });
  assert.equal(a.target, 50 + MAX_STEP_PER_MATCH);
  assert.equal(adjustTarget({ current: 50, proposed: 40 }).target, 45);
  assert.equal(adjustTarget({ current: 50, proposed: 51 }).target, 51);
});

test('Anpassung bleibt im Bereich 20–110', () => {
  assert.equal(adjustTarget({ current: 109, proposed: 200 }).target, STRENGTH_MAX);
  assert.equal(adjustTarget({ current: 21, proposed: -50 }).target, STRENGTH_MIN);
});

test('Ausweis kennzeichnet, dass das Ziel nicht gemessen ist', () => {
  const d = describeStrength(60, 1);
  assert.equal(d.measured, false);
  assert.equal(d.version, 1);
});
