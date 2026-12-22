// 0.21.0 AP02: Ziel-Glättung zwischen Partien. Höchstens ±5 je Partie, im Stärkebereich 20–110.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextCpuTarget } from '../web/cpu-profile.mjs';

test('erste Partie übernimmt das Ziel direkt', () => {
  assert.equal(nextCpuTarget(null, 62), 62);
});
test('Änderung zwischen Partien ist auf ±5 begrenzt', () => {
  assert.equal(nextCpuTarget(60, 80), 65);
  assert.equal(nextCpuTarget(60, 30), 55);
  assert.equal(nextCpuTarget(60, 63), 63);
});
test('Ziel bleibt im Stärkebereich', () => {
  assert.equal(nextCpuTarget(null, 200), 110);
  assert.equal(nextCpuTarget(null, 5), 20);
});
test('fehlendes Profil lässt den bisherigen Wert stehen', () => {
  assert.equal(nextCpuTarget(60, null), 60);
  assert.equal(nextCpuTarget(null, null), null);
});
