import { test } from 'node:test';
import assert from 'node:assert/strict';
import { throwDelayMs, suggestLevel, checkMonotonic } from '../src/engine/tuning.js';
import { readFileSync } from 'node:fs';

test('AP03: Wurfdauer sinkt mit der Stufe und hängt vom Spielertyp ab', () => {
  assert.equal(throwDelayMs(1), 4200);
  assert.equal(throwDelayMs(10), 2040);
  for (let l = 2; l <= 10; l++) assert.ok(throwDelayMs(l) < throwDelayMs(l - 1));
  assert.ok(throwDelayMs(5, 'scorer') < throwDelayMs(5, 'balanced'));
  assert.ok(throwDelayMs(5, 'streaky') > throwDelayMs(5, 'balanced'));
  assert.throws(() => throwDelayMs(0), RangeError);
  assert.throws(() => throwDelayMs(5, 'unbekannt'), RangeError);
});

test('AP03: Leistungsanpassung braucht mindestens fünf Aufnahmen', () => {
  const r = suggestLevel(5, [60, 70, 80]);
  assert.equal(r.changed, false);
  assert.equal(r.level, 5);
});

test('AP03: Leistungsanpassung ändert die Stufe höchstens um eins', () => {
  const up = suggestLevel(3, Array(10).fill(120));
  assert.equal(up.level, 4);
  assert.equal(up.changed, true);
  const down = suggestLevel(7, Array(10).fill(30));
  assert.equal(down.level, 6);
});

test('AP03: Leistungsanpassung bleibt in 1–10 und wirkt nur im Rahmen', () => {
  assert.equal(suggestLevel(10, Array(10).fill(170)).level, 10);
  assert.equal(suggestLevel(1, Array(10).fill(0)).level, 1);
  assert.throws(() => suggestLevel(5, [200, 50, 50, 50, 50]), RangeError);
  assert.throws(() => suggestLevel(11, Array(5).fill(50)), RangeError);
});

test('AP03: Leistungsanpassung ist deterministisch', () => {
  const a = suggestLevel(4, [45, 50, 55, 60, 65, 70]);
  const b = suggestLevel(4, [45, 50, 55, 60, 65, 70]);
  assert.deepEqual(a, b);
});

test('AP03: Kalibrierungsprüfung findet Verletzungen der Monotonie', () => {
  const rows = [
    { game: 'g', variant: 'v', type: 't', level: 1, mean_darts: 60 },
    { game: 'g', variant: 'v', type: 't', level: 2, mean_darts: 40 },
    { game: 'g', variant: 'v', type: 't', level: 3, mean_darts: 50 },
  ];
  const r = checkMonotonic(rows);
  assert.equal(r.checked, 1);
  assert.equal(r.violations.length, 1);
  assert.equal(r.violations[0].to, 3);
});

test('AP03: die Simulationsdatei verletzt die Monotonie nicht (Toleranz 0,5 Darts)', () => {
  const text = readFileSync(new URL('../out/modes-0.3.0-seed12345.csv', import.meta.url), 'utf8').trim().split('\n');
  const head = text[0].split(',');
  const rows = text.slice(1).map((l) => Object.fromEntries(l.split(',').map((v, i) => [head[i], v])));
  const r = checkMonotonic(rows);
  // 3 ATC + 4 Cricket + 1 Killer + 4 Runden + 1 Ladder = 13 Modi-Varianten, × 5 Spielertypen = 65 Reihen
  assert.equal(r.checked, 65);
  assert.deepEqual(r.violations, [], JSON.stringify(r.violations.slice(0, 3)));
});
