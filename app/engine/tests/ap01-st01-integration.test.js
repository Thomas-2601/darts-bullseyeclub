// ST-01: kontinuierliche Zielstärke in X01 (opt-in). Erzeugung, Spiel, Export, Replay, Manipulation, Undo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, exportMatch, undoVisit } from '../src/engine/x01.js';
import { playBotMatch, playBotVisit } from '../src/engine/bot.js';
import { importMatch } from '../src/engine/import.js';

const players = () => [{ name: 'CPU A', bot: 5 }, { name: 'CPU B', bot: 5 }];
const cfg = { version: 1, target: 45, seed: 7 };

test('Erzeugung: strength nur mit botVersion 1; Werte werden geprüft', () => {
  const m = createMatch({ mode: 501, players: players(), strength: cfg });
  assert.deepEqual(m.config.strength, cfg);
  assert.throws(() => createMatch({ players: players(), strength: cfg, botVersion: 2 }), RangeError);
  assert.throws(() => createMatch({ players: players(), strength: cfg, botVersion: 3 }), RangeError);
  for (const bad of [{ ...cfg, target: NaN }, { ...cfg, target: '45' }, { ...cfg, target: 5 }, { ...cfg, target: 200 }, { ...cfg, seed: -1 }, { ...cfg, seed: 1.5 }, { ...cfg, version: 3 }, { ...cfg, extra: 1 }, { target: 45, seed: 1 }]) {
    assert.throws(() => createMatch({ players: players(), strength: bad }), /.+/, JSON.stringify(bad));
  }
});

test('Ohne strength bleibt der Speicherstand unverändert (kein config.strength-Feld)', () => {
  const m = createMatch({ mode: 501, players: players() });
  assert.equal(m.config.strength, undefined);
  assert.equal(exportMatch(m).config.strength, undefined);
});

test('Spiel läuft zu Ende, ist deterministisch und reproduziert sich beim Import', () => {
  const a = createMatch({ mode: 501, players: players(), strength: cfg, seed: 99 });
  assert.equal(playBotMatch(a, 5000), true);
  const b = createMatch({ mode: 501, players: players(), strength: cfg, seed: 99 });
  playBotMatch(b, 5000);
  assert.deepEqual(a.log.map((d) => d.hit), b.log.map((d) => d.hit));
  const data = JSON.parse(JSON.stringify(exportMatch(a)));
  const back = importMatch(data);
  assert.equal(back.winner?.name, a.winner?.name);
  assert.equal(back.log.length, a.log.length);
});

test('Manipulation: geänderter Ziel-Average im Speicherstand wird beim Import abgelehnt', () => {
  const a = createMatch({ mode: 501, players: players(), strength: cfg });
  playBotMatch(a, 5000);
  const data = JSON.parse(JSON.stringify(exportMatch(a)));
  data.config.strength.target = 80;
  assert.throws(() => importMatch(data), RangeError);
});

test('Manipulation: geänderter Seed wird abgelehnt', () => {
  const a = createMatch({ mode: 501, players: players(), strength: cfg });
  playBotMatch(a, 5000);
  const data = JSON.parse(JSON.stringify(exportMatch(a)));
  data.config.strength.seed = 8;
  assert.throws(() => importMatch(data), RangeError);
});

test('Undo: nach Rücknahme einer Aufnahme und Neuspiel ergibt sich derselbe Verlauf', () => {
  const a = createMatch({ mode: 501, players: players(), strength: cfg });
  for (let i = 0; i < 4; i++) playBotVisit(a);
  const before = a.log.map((d) => d.hit);
  undoVisit(a);
  playBotVisit(a);
  const after = a.log.map((d) => d.hit);
  assert.deepEqual(after.slice(0, before.length - 3), before.slice(0, before.length - 3));
  assert.equal(importMatch(JSON.parse(JSON.stringify(exportMatch(a)))).log.length, a.log.length);
});

test('Replay-Identität: Konfiguration mit Stärkemodus bleibt im Export erhalten', () => {
  const a = createMatch({ mode: 501, players: players(), strength: { version: 1, target: 62.5, seed: 4294967295 } });
  playBotMatch(a, 5000);
  const data = JSON.parse(JSON.stringify(exportMatch(a)));
  assert.deepEqual(data.config.strength, { version: 1, target: 62.5, seed: 4294967295 });
  assert.equal(importMatch(data).log.length, a.log.length);
});
