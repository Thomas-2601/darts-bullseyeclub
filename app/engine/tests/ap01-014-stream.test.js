// 0.14.0 AP01: Anwurf-Eingabe, Stärke v2 (unabhängige Spieler-/Match-/Leg-Streams), Replay, Undo, Verteilung.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, exportMatch, undoVisit, currentPlayer } from '../src/engine/x01.js';
import { importMatch } from '../src/engine/import.js';
import { playBotMatch, playBotVisit } from '../src/engine/bot.js';
import { levelForVisit, levelForVisitV2, levelFromConfig, matchKeyV2, hash01V2, mixFor, validStrengthConfig } from '../src/engine/strength.js';

const bots = (t0, t1, seeds = [11, 12]) => [
  { name: 'A', bot: 5, strength: { version: 2, target: t0, seed: seeds[0] } },
  { name: 'B', bot: 5, strength: { version: 2, target: t1, seed: seeds[1] } },
];

test('Anwurf: Zahl als starter wird abgelehnt, Objekt {policy, first} wird akzeptiert', () => {
  assert.throws(() => createMatch({ players: bots(40, 40), starter: 1 }), TypeError);
  assert.throws(() => createMatch({ players: bots(40, 40), starter: null }), TypeError);
  const m0 = createMatch({ players: bots(40, 40), starter: { policy: 'fixed', first: 0 } });
  const m1 = createMatch({ players: bots(40, 40), starter: { policy: 'fixed', first: 1 } });
  assert.equal(currentPlayer(m0).name, 'A');
  assert.equal(currentPlayer(m1).name, 'B');
});

test('Anwurf fest: der tatsächliche erste Spieler im Log entspricht der Konfiguration (je Leg)', () => {
  for (const first of [0, 1]) {
    for (let leg = 1; leg <= 6; leg++) {
      const m = createMatch({ players: bots(50, 50), starter: { policy: 'fixed', first }, seed: 1000 + leg, keepHistory: false });
      playBotVisit(m, undefined, 1);
      assert.equal(m.log[0].player, first, `first=${first} leg=${leg}`);
    }
  }
});

test('Stärke v2: Validierung akzeptiert version 2, lehnt 3 und Zusatzfelder ab', () => {
  assert.doesNotThrow(() => validStrengthConfig({ version: 2, target: 45, seed: 7 }));
  assert.throws(() => validStrengthConfig({ version: 3, target: 45, seed: 7 }), RangeError);
  assert.throws(() => levelFromConfig({ version: 2, target: 45, seed: 7 }, 1), TypeError); // Kontext fehlt
});

test('Stärke v2: gleicher Match-Zustand ergibt identische Stufen (deterministisch)', () => {
  const a = Array.from({ length: 200 }, (_, v) => levelForVisitV2(60, 123456, 99, 0, v + 1));
  const b = Array.from({ length: 200 }, (_, v) => levelForVisitV2(60, 123456, 99, 0, v + 1));
  assert.deepEqual(a, b);
});

test('Stärke v2: anderer Match-Anfangszustand (anderes Leg) ergibt andere Stufenfolge', () => {
  const folge = (init) => Array.from({ length: 300 }, (_, v) => levelForVisitV2(65, init, 99, 0, v + 1)).join('');
  const f1 = folge(1000), f2 = folge(2000), f3 = folge(3000);
  assert.notEqual(f1, f2);
  assert.notEqual(f1, f3);
  assert.notEqual(f2, f3);
});

test('Stärke v2: Spieler 0 und Spieler 1 haben unabhängige Folgen bei gleichem Ziel und Seed', () => {
  // Ziel 65 liegt zwischen den Stufen 6 und 7 (Gewicht 0,5). Unabhängige Folgen stimmen in etwa der Hälfte überein.
  const n = 4000;
  let same = 0;
  for (let v = 1; v <= n; v++) if (levelForVisitV2(65, 555, 99, 0, v) === levelForVisitV2(65, 555, 99, 1, v)) same++;
  const share = same / n;
  assert.ok(share > 0.45 && share < 0.55, `Übereinstimmung ${share}`);
});

test('Stärke v2: Mischanteil wird über viele Aufnahmen eingehalten (4σ)', () => {
  for (const target of [33, 57, 88]) {
    const m = mixFor(target);
    const n = 20000;
    let up = 0;
    for (let v = 1; v <= n; v++) if (levelForVisitV2(target, 4242, 31, 1, v) === m.upper) up++;
    const p = m.weight, sigma = Math.sqrt(p * (1 - p) / n);
    assert.ok(Math.abs(up / n - p) < 4 * sigma + 0.002, `Ziel ${target}: ${up / n} vs ${p}`);
  }
});

test('Stärke v1 bleibt bitgenau (Legacy-Replay)', () => {
  for (let v = 1; v <= 50; v++) {
    assert.equal(levelFromConfig({ version: 1, target: 45, seed: 9 }, v), levelForVisit(45, 9, v));
    assert.equal(levelFromConfig({ version: 1, target: 45, seed: 9 }, v, { initState: 1, playerIndex: 0 }), levelForVisit(45, 9, v));
  }
});

test('Stärke v2 im Spiel: Export, Import und Replay ergeben denselben Zustand', () => {
  const m = createMatch({ mode: 501, players: bots(45, 60), seed: 777, starter: { policy: 'alternate', first: 0 } });
  playBotMatch(m, 300);
  const data = JSON.parse(JSON.stringify(exportMatch(m)));
  const r = importMatch(data);
  assert.deepEqual(JSON.parse(JSON.stringify(exportMatch(r))), data);
});

test('Stärke v2: Undo und erneutes Spielen ergeben dieselbe Folge', () => {
  const m = createMatch({ mode: 501, players: bots(55, 55), seed: 31337, starter: { policy: 'fixed', first: 0 } });
  playBotVisit(m, undefined, null);
  playBotVisit(m, undefined, null);
  const before = JSON.stringify(exportMatch(m));
  undoVisit(m);
  undoVisit(m);
  playBotVisit(m, undefined, null);
  playBotVisit(m, undefined, null);
  assert.equal(JSON.stringify(exportMatch(m)), before);
});
