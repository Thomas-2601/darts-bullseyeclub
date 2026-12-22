// Direktduelle: eigene Zielstärke je Computer (opt-in). Erzeugung, Ablehnung, Replay mit gemischten Zielen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, exportMatch } from '../src/engine/x01.js';
import { playBotMatch } from '../src/engine/bot.js';
import { importMatch } from '../src/engine/import.js';

test('Zwei Computer mit verschiedenen Zielen: Spiel endet, Export und Import reproduzieren den Sieger', () => {
  const m = createMatch({ mode: 501, seed: 5, players: [{ name: 'A', bot: 5, strength: { version: 1, target: 45, seed: 1 } }, { name: 'B', bot: 5, strength: { version: 1, target: 60, seed: 2 } }] });
  assert.equal(playBotMatch(m, 5000), true);
  const data = JSON.parse(JSON.stringify(exportMatch(m)));
  assert.deepEqual(data.players[0].strength, { version: 1, target: 45, seed: 1 });
  const back = importMatch(data);
  assert.equal(back.winner, m.winner);
  assert.equal(back.log.length, m.log.length);
});

test('Spielerziel überschreibt das Match-Ziel für diesen Computer', () => {
  const m = createMatch({ mode: 501, seed: 5, strength: { version: 1, target: 20, seed: 9 }, players: [{ name: 'A', bot: 5, strength: { version: 1, target: 110, seed: 1 } }, { name: 'B', bot: 5 }] });
  assert.equal(m.players[0].strength.target, 110);
  assert.equal(m.players[1].strength, undefined);
});

test('Ablehnung: strength am Menschen, mit botVersion 2 oder ungültige Werte', () => {
  assert.throws(() => createMatch({ players: [{ name: 'Mensch', strength: { version: 1, target: 45, seed: 1 } }, { name: 'C', bot: 3 }] }), RangeError);
  assert.throws(() => createMatch({ botVersion: 2, players: [{ name: 'A', bot: 3, strength: { version: 1, target: 45, seed: 1 } }, { name: 'B', bot: 3 }] }), RangeError);
  assert.throws(() => createMatch({ players: [{ name: 'A', bot: 3, strength: { version: 1, target: NaN, seed: 1 } }, { name: 'B', bot: 3 }] }), TypeError);
});

test('Manipulation: geändertes Spielerziel im Speicherstand wird beim Import abgelehnt', () => {
  const m = createMatch({ mode: 501, seed: 5, players: [{ name: 'A', bot: 5, strength: { version: 1, target: 45, seed: 1 } }, { name: 'B', bot: 5 }] });
  playBotMatch(m, 5000);
  const data = JSON.parse(JSON.stringify(exportMatch(m)));
  data.players[0].strength.target = 70;
  assert.throws(() => importMatch(data), RangeError);
});

test('Ohne Spielerziel bleiben Speicherstände unverändert (kein strength-Feld in players)', () => {
  const m = createMatch({ mode: 501, seed: 5, players: [{ name: 'A', bot: 5 }, { name: 'B', bot: 5 }] });
  for (const p of exportMatch(m).players) assert.equal('strength' in p, false);
});
