// 0.19.0 P0: Eingabe über die Store-Schicht – drei schnelle T20 = 180, Undo, Replay-Konsistenz.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';

const newRecord = () => S.newMatch({ mode: 501, start: 'straight', end: 'double', legs: { type: 'firstTo', n: 1 }, sets: { type: 'firstTo', n: 1 },
  starter: { policy: 'fixed', first: 0 }, botVersion: 1, seed: 21, players: [{ name: 'Ich', bot: null }, { name: 'Gegner', bot: null }] }, ['p1', 'p2']);
const hit = (a, h) => S.matchAction(a, { type: 'dart', hit: h });

test('Drei schnell eingegebene T20 werden als drei Würfe gespeichert und ergeben 180', () => {
  let a = newRecord();
  a = hit(a, 'T20'); a = hit(a, 'T20'); a = hit(a, 'T20');
  assert.equal(a.actions.length, 3);
  const m = S.replay(a);
  assert.equal(m.log.length, 3);
  assert.equal(m.players[0].remaining, 321, '501 − 180');
});

test('Undo nimmt genau eine Aktion zurück und stellt den Rest wieder her', () => {
  let a = newRecord();
  a = hit(a, 'T20'); a = hit(a, 'T20'); a = hit(a, 'T20');
  const u = S.undoAction(a);
  assert.equal(u.actions.length, 2);
  assert.equal(S.replay(u).players[0].remaining, 381);
});

test('Gespeicherter Verlauf wird nach Kopie und Wiedergabe identisch gelesen', () => {
  let a = newRecord();
  a = hit(a, 'T20'); a = hit(a, 'S5'); a = hit(a, 'D16');
  const copy = JSON.parse(JSON.stringify(a));
  const m1 = S.replay(a), m2 = S.replay(copy);
  assert.equal(m2.players[0].remaining, m1.players[0].remaining);
  assert.equal(JSON.stringify(m2.log), JSON.stringify(m1.log));
  assert.equal(m1.log.length, 3);
});
