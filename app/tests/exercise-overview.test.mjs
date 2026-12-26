import test from 'node:test';
import assert from 'node:assert/strict';
import {exerciseOverview, exerciseTarget} from '../modules/src/exercise-overview.mjs';

const rec = (id, mode, config, hits, endedAt, playerId = 'p1') => ({
  id, playerId, mode, config, startedAt: endedAt, endedAt,
  events: hits.map(hit => ({hit})),
});
const day = d => `2026-12-${String(d).padStart(2, '0')}T10:00:00Z`;

test('Ziel-Übungen zählen Treffer und Quote', () => {
  const rows = exerciseOverview([
    rec('a', 'segment', {target: 'D20'}, ['D20', 'S5', 'D20'], day(1)),
    rec('b', 'segment', {target: 'D20'}, ['S1', 'S2', 'S3'], day(2)),
  ], {playerId: 'p1'});
  assert.equal(rows.length, 1);
  assert.equal(rows[0].target, 'D20');
  assert.equal(rows[0].sessions, 2);
  assert.equal(rows[0].darts, 6);
  assert.equal(rows[0].hits, 2);
  assert.ok(Math.abs(rows[0].rate - 33.33) < 0.1);
  assert.equal(rows[0].trend, null, 'Trend erst ab 6 Einheiten');
});

test('Scoring-Übung zählt Punkte je 3 Darts', () => {
  const rows = exerciseOverview([rec('c', 'scoring-consistency', {}, ['T20', 'T20', 'T20'], day(1))], {playerId: 'p1'});
  assert.equal(rows[0].target, null);
  assert.equal(rows[0].hits, null);
  assert.equal(rows[0].rate, 180);
});

test('Fremde Spieler und offene Einheiten bleiben draußen', () => {
  const rows = exerciseOverview([
    rec('x', 'segment', {target: 'D16'}, ['D16'], day(1), 'andere'),
    {...rec('y', 'segment', {target: 'D16'}, ['D16'], day(2)), endedAt: null},
    rec('z', 'segment', {target: 'D16'}, [], day(3)),
  ], {playerId: 'p1'});
  assert.deepEqual(rows, []);
});

test('Trend vergleicht letzte drei mit den drei davor', () => {
  const hits = [];
  for (let i = 1; i <= 6; i++) hits.push(rec('s' + i, 'segment', {target: 'D20'}, i <= 3 ? ['S1', 'S2', 'S3'] : ['D20', 'D20', 'S1'], day(i)));
  const [row] = exerciseOverview(hits, {playerId: 'p1'});
  assert.equal(row.trend.direction, 'up');
  assert.ok(row.trend.delta > 40);
});

test('Ziel je Übungsart', () => {
  assert.equal(exerciseTarget({mode: 'd20-marathon'}), 'D20');
  assert.equal(exerciseTarget({mode: 'bull-practice', config: {target: 'SB'}}), 'SB');
  assert.equal(exerciseTarget({mode: 'scoring-consistency'}), null);
});

test('playerId ist Pflicht', () => {
  assert.throws(() => exerciseOverview([], {}), TypeError);
});
