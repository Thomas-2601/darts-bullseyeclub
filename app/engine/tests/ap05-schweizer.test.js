// AP 05 PRO: Schweizer System (Paarung, Freilos, Ergebnisse, Rangfolge, Speicherung, Manipulation).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSwiss, startNextRound, recordResult, standingsOf, importSwiss, exportSwiss, pairNextRound, validate, defaultRounds } from '../src/engine/swiss.js';

const names = (n) => Array.from({ length: n }, (_, i) => `P${i + 1}`);

function playAll(t, legsA = 3, legsB = 1) {
  let s = t;
  while (s.round < s.rounds) {
    s = startNextRound(s);
    for (const m of s.matches.filter((x) => x.round === s.round)) s = recordResult(s, { a: m.a, b: m.b, legsA, legsB });
  }
  return s;
}

test('AP05 PRO Schweizer: 8 Teilnehmer, 3 Runden, jede Runde paart alle, keine Wiederholung', () => {
  const t = playAll(createSwiss({ players: names(8), seed: 1 }));
  assert.equal(t.round, 3);
  assert.equal(t.rematches, 0);
  assert.equal(t.byes.length, 0);
  for (let r = 1; r <= 3; r++) assert.equal(t.matches.filter((m) => m.round === r).length, 4);
});

test('AP05 PRO Schweizer: ungerade Teilnehmerzahl – jeder erhält höchstens ein Freilos', () => {
  const t = playAll(createSwiss({ players: names(5), seed: 2 }));
  const counts = new Map();
  for (const b of t.byes) counts.set(b.player, (counts.get(b.player) ?? 0) + 1);
  for (const v of counts.values()) assert.equal(v, 1);
  assert.equal(t.byes.length, 3);
});

test('AP05 PRO Schweizer: Gleiche Setzung und Ergebnisse ergeben dieselbe Auslosung (deterministisch)', () => {
  const a = playAll(createSwiss({ players: names(6), seed: 9 }));
  const b = playAll(createSwiss({ players: names(6), seed: 9 }));
  assert.equal(JSON.stringify(a), JSON.stringify(b));
  const c = playAll(createSwiss({ players: names(6), seed: 10 }));
  assert.notEqual(JSON.stringify(a.seeding), JSON.stringify(c.seeding));
});

test('AP05 PRO Schweizer: Rangfolge nach Punkten, dann Leg-Differenz', () => {
  let t = createSwiss({ players: ['A', 'B', 'C', 'D'], rounds: 1, seed: 4 });
  t = startNextRound(t);
  const [m1, m2] = t.matches;
  t = recordResult(t, { a: m1.a, b: m1.b, legsA: 3, legsB: 0 });
  t = recordResult(t, { a: m2.a, b: m2.b, legsA: 2, legsB: 1 });
  const s = standingsOf(t);
  assert.equal(s[0].points, 2);
  assert.ok(s[0].legDiff >= s[1].legDiff);
  const winnerOfBig = m1.a; // legsA gewinnt 3:0
  assert.equal(s[0].id, winnerOfBig);
});

test('AP05 PRO Schweizer: Ergebnisse mit Unentschieden und unbekannter Paarung werden abgelehnt', () => {
  let t = startNextRound(createSwiss({ players: names(4), rounds: 2, seed: 5 }));
  const m = t.matches[0];
  assert.throws(() => recordResult(t, { a: m.a, b: m.b, legsA: 2, legsB: 2 }), /Unentschieden/);
  assert.throws(() => recordResult(t, { a: 99, b: 98, legsA: 3, legsB: 0 }), /nicht in der aktuellen Runde/);
  assert.throws(() => recordResult(t, { a: m.a, b: m.b, legsA: -1, legsB: 0 }), /ganze Zahlen/);
  t = recordResult(t, { a: m.a, b: m.b, legsA: 3, legsB: 0 });
  assert.throws(() => recordResult(t, { a: m.a, b: m.b, legsA: 0, legsB: 3 }), /bereits eingetragen/);
});

test('AP05 PRO Schweizer: nächste Runde nur, wenn die aktuelle vollständig ist', () => {
  const t = startNextRound(createSwiss({ players: names(4), rounds: 3, seed: 6 }));
  assert.throws(() => startNextRound(t), /nicht vollständig/);
  const done = playAll(createSwiss({ players: names(4), rounds: 1, seed: 1 }));
  assert.throws(() => pairNextRound(done), /beendet/);
});

test('AP05 PRO Schweizer: Standardrundenzahl ist ceil(log2 n), mindestens 3', () => {
  assert.equal(defaultRounds(4), 3);
  assert.equal(defaultRounds(8), 3);
  assert.equal(defaultRounds(16), 4);
  assert.equal(defaultRounds(128), 7);
});

test('AP05 PRO Schweizer: Eingabegrenzen (zu wenige/viele Teilnehmer, doppelte Namen)', () => {
  assert.throws(() => createSwiss({ players: names(3) }), /4 bis 128/);
  assert.throws(() => createSwiss({ players: Array.from({ length: 129 }, (_, i) => `P${i}`) }), /4 bis 128/);
  assert.throws(() => createSwiss({ players: ['A', 'A', 'B', 'C'] }), /eindeutig/);
});

test('AP05 PRO Schweizer: Speichern und Laden ergibt denselben Stand', () => {
  const t = playAll(createSwiss({ players: names(6), seed: 12 }));
  const back = importSwiss(JSON.parse(JSON.stringify(exportSwiss(t))));
  assert.equal(JSON.stringify(back), JSON.stringify(t));
  assert.deepEqual(standingsOf(back), standingsOf(t));
});

test('AP05 PRO Schweizer: manipulierte Speicherstände werden abgelehnt', () => {
  const t = playAll(createSwiss({ players: names(6), seed: 13 }));
  const bad1 = JSON.parse(JSON.stringify(t)); bad1.matches[0].legsA = bad1.matches[0].legsB;
  assert.throws(() => importSwiss(bad1), /Ergebnis ungültig/);
  const bad2 = JSON.parse(JSON.stringify(t)); bad2.seeding = bad2.seeding.slice(1);
  assert.throws(() => importSwiss(bad2), /Setzung/);
  const bad3 = JSON.parse(JSON.stringify(t)); bad3.matches.pop();
  assert.throws(() => importSwiss(bad3), /unvollständig/);
  const bad4 = JSON.parse(JSON.stringify(t)); bad4.version = 2;
  assert.throws(() => importSwiss(bad4), /Version/);
  const bad5 = JSON.parse(JSON.stringify(t)); bad5.byes = [{ round: 1, player: bad5.players[0].id }, { round: 2, player: bad5.players[0].id }];
  assert.throws(() => importSwiss(bad5));
});
