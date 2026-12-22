import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bullOff, starterOptionFromBullOff } from '../src/engine/bullin.js';
import { pauseGame, resumeGame } from '../src/engine/session.js';
import { createMatch, throwDart, exportMatch, playBotVisit, endVisit, currentIndex } from '../src/engine/index.js';
import { createShootout, throwShootout, exportShootout } from '../src/engine/modes/shootout170.js';
import { createAtc, throwAtc, exportAtc } from '../src/engine/modes/around-the-clock.js';

test('C04: Ausbullen ergibt genau einen Gewinner und ist deterministisch', () => {
  const a = bullOff({ players: ['A', 'B', 'C'], seed: 42 });
  const b = bullOff({ players: ['A', 'B', 'C'], seed: 42 });
  assert.deepEqual(a, b);
  assert.equal(a.rounds.at(-1).nearest.length, 1);
  assert.equal(a.starterName, ['A', 'B', 'C'][a.starter]);
});

test('C04: Gleichstand wird mit neuem Wurf unter den Gleichstehenden entschieden', () => {
  let tie = false;
  for (let seed = 1; seed < 200 && !tie; seed++) tie = bullOff({ players: ['A', 'B'], seed }).tie;
  assert.equal(tie, true, 'mindestens ein Seed mit Stechen');
});

test('C04: Anwurfoption übernimmt den Ausbull-Gewinner in createMatch', () => {
  const r = bullOff({ players: ['A', 'B'], seed: 3 });
  const m = createMatch({ players: [{ name: 'A' }, { name: 'B' }], starter: starterOptionFromBullOff(r), seed: 3 });
  assert.equal(currentIndex(m), r.starter);
});

test('C04: Ungültige Eingaben werden abgelehnt', () => {
  assert.throws(() => bullOff({ players: ['A'], seed: 1 }), RangeError);
  assert.throws(() => bullOff({ players: ['A', 'A'], seed: 1 }), RangeError);
});

test('C05: Pause und Fortsetzen erhalten den Stand exakt (X01 mit Computer)', () => {
  const m = createMatch({ players: [{ name: 'A' }, { name: 'Bot', bot: 6 }], seed: 8 });
  throwDart(m, { num: 20, mult: 3 });
  endVisit(m);
  playBotVisit(m);
  const p = pauseGame('x01', m, '2026-12-20T12:30:00Z');
  const back = resumeGame(JSON.parse(JSON.stringify(p)));
  assert.equal(JSON.stringify(exportMatch(back.game)), JSON.stringify(exportMatch(m)));
  assert.equal(back.pausedAt, '2026-12-20T12:30:00Z');
});

test('C05: Fortsetzen weiterer Spielarten (170 Shootout und ATC)', () => {
  const s = throwShootout(createShootout({ players: [{ name: 'A' }], slots: 3, seed: 2 }), { num: 20, mult: 3 });
  const r1 = resumeGame(JSON.parse(JSON.stringify(pauseGame('shootout170', s, '2026-12-20T12:00:00Z'))));
  assert.equal(r1.game.players[0].rem, s.players[0].rem);
  const a = throwAtc(createAtc({ variant: 'standard', players: [{ name: 'A' }], seed: 2 }), { num: 1, mult: 1 });
  const r2 = resumeGame(JSON.parse(JSON.stringify(pauseGame('atc', a, '2026-12-20T12:00:00Z'))));
  assert.deepEqual({ ...exportAtc(r2.game), history: [] }, { ...exportAtc(a), history: [] });
});

test('C05: Ungültige Pause wird abgelehnt', () => {
  const m = createMatch({ players: [{ name: 'A' }, { name: 'B' }], seed: 1 });
  assert.throws(() => pauseGame('x01', m, 'kein Datum'), /ISO/);
  assert.throws(() => pauseGame('unbekannt', m, '2026-12-20T12:00:00Z'), /unbekannt/);
  const p = JSON.parse(JSON.stringify(pauseGame('x01', m, '2026-12-20T12:00:00Z')));
  p.state.log = [{ seq: 1 }];
  assert.throws(() => resumeGame(p));
  assert.throws(() => resumeGame({ format: 'x' }), /ungültig/);
});

test('C05: Beendetes Spiel kann nicht pausiert werden', () => {
  const m = createMatch({ players: [{ name: 'A' }, { name: 'B' }], seed: 1 });
  m.finished = true;
  assert.throws(() => pauseGame('x01', m, '2026-12-20T12:00:00Z'), /beendet/);
});
