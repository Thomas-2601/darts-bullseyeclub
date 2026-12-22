// 0.20.0 AP02: Voreinstellung im Spielstart liefert den Zielwert aus dem Profil.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { presetTarget, opponentPresets } from '../web/cpu-profile.mjs';

test('ohne Vorgabe bleibt die Empfehlung unverändert (null)', () => {
  assert.equal(presetTarget('', 60), null);
  assert.equal(presetTarget(undefined, 60), null);
});

test('jede Voreinstellung entspricht dem Profilwert mit Offset', () => {
  assert.equal(presetTarget('equal', 60), 60);
  assert.equal(presetTarget('plus5', 60), 65);
  assert.equal(presetTarget('plus10', 60), 70);
  assert.equal(presetTarget('training', 60), 45);
});

test('Voreinstellungen bleiben im Stärkebereich 20–110', () => {
  assert.equal(presetTarget('plus10', 105), 110);
  assert.equal(presetTarget('training', 25), 20);
  assert.deepEqual(opponentPresets(60), { equal: 60, plus5: 65, plus10: 70, training: 45 });
});

test('unbekannte Voreinstellung wird abgelehnt', () => {
  assert.throws(() => presetTarget('boss', 60), /Voreinstellung unbekannt/);
});

test('ohne Profilwert gibt es keine Voreinstellung', () => {
  assert.equal(opponentPresets(null), null);
  assert.throws(() => presetTarget('equal', null), /Voreinstellung unbekannt/);
});
