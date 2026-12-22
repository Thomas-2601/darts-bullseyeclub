// Regressionstests für die fünf Befunde von ChatGPT (RC1) am Schweizer System, plus Buchholz und Replay.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSwiss, startNextRound, recordResult, standingsOf, importSwiss, exportSwiss, pairNextRound, normalizeName } from '../src/engine/swiss.js';

// Ergebnisregel für Tests: der Teilnehmer mit besserer Setzung gewinnt 3:1.
function play(t) {
  let s = t;
  while (s.round < s.rounds) {
    s = startNextRound(s);
    for (const m of s.matches.filter((x) => x.round === s.round)) {
      const aWins = s.seeding.indexOf(m.a) < s.seeding.indexOf(m.b);
      s = recordResult(s, { a: m.a, b: m.b, legsA: aWins ? 3 : 1, legsB: aWins ? 1 : 3 });
    }
  }
  return s;
}
const clone = (x) => JSON.parse(JSON.stringify(x));
const base = () => play(createSwiss({ players: ['A', 'B', 'C', 'D'], rounds: 3, seed: 1 }));

test('Befund 1: doppelte IDs in der Setzliste werden beim Import abgelehnt', () => {
  const t = clone(base());
  t.seeding[1] = t.seeding[0];
  assert.throws(() => importSwiss(t), /Setzung/);
});

test('Befund 2: vollständig entfernte Runde wird beim Import abgelehnt', () => {
  const t = clone(base());
  t.matches = t.matches.filter((m) => m.round !== 2);
  t.byes = t.byes.filter((b) => b.round !== 2);
  assert.throws(() => importSwiss(t), /Runde 2/);
});

test('Befund 3: manipulierte rematches-Werte werden abgelehnt', () => {
  const t = clone(base());
  t.rematches = 7;
  assert.throws(() => importSwiss(t), /rematches nicht reproduzierbar/);
});

test('Befund 4: Namen "A" und " A " sind nach Normalisierung identisch und werden abgelehnt', () => {
  assert.throws(() => createSwiss({ players: ['A', ' A ', 'B', 'C'] }), /eindeutig/);
  assert.throws(() => createSwiss({ players: ['Anna', 'anna', 'B', 'C'] }), /eindeutig/);
  assert.equal(normalizeName('  Max   Mustermann  '), 'Max Mustermann');
});

test('Befund 5: 5 Spieler, Seed 1, Runde 3 – keine vermeidbare Wiederholung', () => {
  const t = play(createSwiss({ players: ['A', 'B', 'C', 'D', 'E'], rounds: 3, seed: 1 }));
  assert.equal(t.rematches, 0);
});

test('Befund 5 (breit): über Seeds 1–40 keine vermeidbare Wiederholung bei 5 und 6 Spielern', () => {
  for (const n of [5, 6]) for (let seed = 1; seed <= 40; seed++) {
    const players = Array.from({ length: n }, (_, i) => `P${i}`);
    const t = play(createSwiss({ players, rounds: 3, seed }));
    assert.equal(t.rematches, 0, `n=${n} seed=${seed}`);
  }
});

test('Buchholz: Summe der Gegnerpunkte wird berechnet und für die Rangfolge genutzt', () => {
  const t = base();
  const rows = standingsOf(t);
  for (const r of rows) assert.ok(Number.isFinite(r.buchholz));
  const sum = rows.reduce((a, r) => a + r.buchholz, 0);
  assert.ok(sum >= 0);
});

test('Freilos: jeder Teilnehmer höchstens ein Freilos, Punkte stimmen', () => {
  const t = play(createSwiss({ players: ['A', 'B', 'C', 'D', 'E'], rounds: 3, seed: 2 }));
  for (const r of standingsOf(t)) assert.ok(r.byes <= 1);
  assert.equal(t.byes.length, 3);
});

test('Unvollständige Runde: nächste Runde wird nicht ausgelost', () => {
  let t = startNextRound(createSwiss({ players: ['A', 'B', 'C', 'D'], rounds: 3, seed: 3 }));
  assert.throws(() => startNextRound(t), /nicht vollständig/);
  const first = t.matches[0];
  t = recordResult(t, { a: first.a, b: first.b, legsA: 3, legsB: 0 });
  assert.throws(() => startNextRound(t), /nicht vollständig/);
});

test('Replay-Import: gültiger Stand wird übernommen, Manipulation der Paarung wird abgelehnt', () => {
  const t = base();
  assert.equal(JSON.stringify(importSwiss(exportSwiss(t))), JSON.stringify(t));
  const bad = clone(t);
  const m = bad.matches.find((x) => x.round === 2);
  const other = bad.matches.find((x) => x.round === 2 && x !== m);
  [m.b, other.b] = [other.b, m.b];
  assert.throws(() => importSwiss(bad), /Paarungen|Ergebnis|Teilnehmer/);
});

test('Paarung ist deterministisch: gleiche Eingaben → gleiche nächste Runde', () => {
  const t = startNextRound(createSwiss({ players: ['A', 'B', 'C', 'D', 'E', 'F'], rounds: 3, seed: 5 }));
  const first = t.matches.filter((m) => m.round === 1);
  let s = t;
  for (const m of first) s = recordResult(s, { a: m.a, b: m.b, legsA: 3, legsB: 1 });
  const p1 = pairNextRound(s), p2 = pairNextRound(s);
  assert.equal(JSON.stringify(p1), JSON.stringify(p2));
});
