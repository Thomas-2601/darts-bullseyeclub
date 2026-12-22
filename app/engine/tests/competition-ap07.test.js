import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  bracketSize, seedOrder, createKnockout, recordKnockoutResult, roundRobinFixtures, createGroups,
  qualifiers, validateLegResult, table, headToHead, eternalTable, createTeams, teamThrowOrder,
} from '../src/engine/competition.js';

const names = (n) => Array.from({ length: n }, (_, i) => `P${i + 1}`);

test('AP07: Zweierpotenz und Setzreihenfolge', () => {
  assert.equal(bracketSize(5), 8);
  assert.equal(bracketSize(8), 8);
  assert.deepEqual(seedOrder(8), [1, 8, 4, 5, 2, 7, 3, 6]);
  assert.throws(() => seedOrder(6), RangeError);
});

test('AP07: K.o. mit 4 bis 64 Teilnehmern, Freilose sofort weiter', () => {
  for (const n of [4, 5, 8, 13, 33, 64]) {
    const t = createKnockout(names(n));
    const firstRound = t.rounds[0];
    assert.equal(firstRound.length, bracketSize(n) / 2);
    const byes = firstRound.filter((m) => m.bye).length;
    assert.equal(byes, bracketSize(n) - n, `Freilose bei ${n}`);
    assert.equal(t.rounds.length, Math.log2(bracketSize(n)));
  }
  assert.throws(() => createKnockout(names(3)), RangeError);
  assert.throws(() => createKnockout(names(65)), RangeError);
});

test('AP07: K.o. Ergebnis führt den Sieger weiter bis zum Champion', () => {
  let t = createKnockout(names(4));
  t = recordKnockoutResult(t, 'R1-M1', 'P1');
  t = recordKnockoutResult(t, 'R1-M2', 'P3');
  assert.equal(t.rounds[1][0].a, 'P1');
  assert.equal(t.rounds[1][0].b, 'P3');
  t = recordKnockoutResult(t, 'R2-M1', 'P3');
  assert.equal(t.champion, 'P3');
});

test('AP07: K.o. lehnt doppelte Ergebnisse, fremde Sieger und Freilose ab', () => {
  let t = createKnockout(names(4));
  t = recordKnockoutResult(t, 'R1-M1', 'P1');
  assert.throws(() => recordKnockoutResult(t, 'R1-M1', 'P2'), /entschieden/);
  assert.throws(() => recordKnockoutResult(t, 'R1-M2', 'P1'), /nicht Teilnehmer/);
  const t5 = createKnockout(names(5));
  const bye = t5.rounds[0].find((m) => m.bye);
  assert.throws(() => recordKnockoutResult(t5, bye.id, bye.winner), /Freilos/);
});

test('AP07: Jeder gegen jeden, alle Paarungen genau einmal', () => {
  for (const n of [2, 3, 4, 5, 8]) {
    const days = roundRobinFixtures(names(n));
    const pairs = days.flat().map((p) => p.slice().sort().join('|'));
    assert.equal(new Set(pairs).size, pairs.length, 'keine Dopplung');
    assert.equal(pairs.length, n * (n - 1) / 2, `Anzahl bei ${n}`);
  }
  assert.throws(() => roundRobinFixtures(names(9)), RangeError);
});

test('AP07: Gruppen im Schlangenverfahren und Qualifikation nach Platz', () => {
  const groups = createGroups(names(8), 2);
  assert.equal(groups.length, 2);
  assert.equal(groups[0].players.length + groups[1].players.length, 8);
  const tables = groups.map((g) => table(g.fixtures.flat().map(([a, b], i) => ({ a, b, legsA: 2, legsB: 1 })), {}));
  const q = qualifiers(tables.map((t) => t.map((r) => ({ name: r.name }))), 2);
  assert.equal(q.length, 4);
  assert.equal(new Set(q).size, 4);
  assert.throws(() => createGroups(names(3), 2), RangeError);
});

test('AP07: first-to-Ergebnis wird geprüft', () => {
  assert.equal(validateLegResult({ a: 'A', b: 'B', legsA: 3, legsB: 1, legsToWin: 3 }).winner, 'A');
  assert.throws(() => validateLegResult({ a: 'A', b: 'B', legsA: 2, legsB: 1, legsToWin: 3 }), /nicht gültig/);
  assert.throws(() => validateLegResult({ a: 'A', b: 'B', legsA: 3, legsB: 3, legsToWin: 3 }), /nicht gültig/);
  assert.throws(() => validateLegResult({ a: 'A', a2: 'A', b: 'A', legsA: 3, legsB: 0, legsToWin: 3 }), /verschieden/);
});

test('AP07: Tabelle sortiert nach Punkten, Legdifferenz, Legs', () => {
  const res = [
    { a: 'A', b: 'B', legsA: 3, legsB: 1 },
    { a: 'B', b: 'C', legsA: 3, legsB: 0 },
    { a: 'C', b: 'A', legsA: 2, legsB: 3 },
  ];
  const t = table(res);
  assert.equal(t[0].name, 'A');
  assert.equal(t[0].points, 4);
  assert.equal(t[1].name, 'B');
  assert.equal(t[2].name, 'C');
  assert.equal(t[2].legDiff, -4);
});

test('AP07: Handicap verschiebt Punkte, ungültige Werte werden abgelehnt', () => {
  const res = [{ a: 'A', b: 'B', legsA: 3, legsB: 1 }];
  const t = table(res, { handicap: { B: 3 } });
  assert.equal(t[0].name, 'B');
  assert.equal(t[0].points, 3);
  assert.throws(() => table(res, { handicap: { B: 50 } }), RangeError);
});

test('AP07: Direkter Vergleich und ewige Tabelle', () => {
  const r1 = [{ a: 'A', b: 'B', legsA: 3, legsB: 1 }];
  const h = headToHead([...r1, { a: 'B', b: 'A', legsA: 3, legsB: 2 }], 'A', 'B');
  assert.deepEqual(h, { games: 2, winsA: 1, winsB: 1, legsA: 5, legsB: 4 });
  const e = eternalTable([table(r1), table([{ a: 'A', b: 'C', legsA: 3, legsB: 0 }])]);
  assert.equal(e[0].name, 'A');
  assert.equal(e[0].seasons, 2);
  assert.equal(e[0].points, 4);
});

test('AP07: Teams und Doppel-Wurfreihenfolge wechseln sich ab', () => {
  const teams = createTeams(names(4), 2);
  assert.equal(teams.length, 2);
  assert.equal(teamThrowOrder(teams[0], 1), 'P1');
  assert.equal(teamThrowOrder(teams[0], 2), 'P2');
  assert.equal(teamThrowOrder(teams[0], 3), 'P1');
  assert.throws(() => createTeams(names(5), 2), /teilen/);
});
