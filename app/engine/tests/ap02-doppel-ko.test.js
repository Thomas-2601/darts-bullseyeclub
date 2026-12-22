import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../src/engine/double-elim.js';

const names = (n) => Array.from({ length: n }, (_, i) => `P${i + 1}`);

// Spielt ein Turnier mit einer Strategie (Auswahl des Siegers) bis zum Ende.
function play(state, pick = (m) => m.aName) {
  let s = state;
  for (let guard = 0; guard < 500 && !s.finished; guard++) {
    const open = [...s.matches.values()].find((m) => m.resolved && !m.done && !m.void && !m.bye && m.aName && m.bName);
    assert.ok(open, 'kein offenes Spiel, aber Turnier nicht beendet');
    s = D.recordDoubleElimResult(s, open.id, pick(open));
  }
  return s;
}

test('AP02: Doppel-K.o. für 4 bis 64 Teilnehmer endet, jeder Platz genau einmal vergeben', () => {
  for (const n of [4, 5, 6, 7, 8, 9, 13, 16, 17, 31, 32, 33, 47, 64]) {
    const s = play(D.createDoubleElim({ players: names(n), seed: n }));
    const p = D.placements(s);
    assert.equal(p.length, n, `n=${n}`);
    assert.equal(new Set(p.map((x) => x.name)).size, n, `n=${n} eindeutig`);
    assert.deepEqual(p.map((x) => x.place), Array.from({ length: n }, (_, i) => i + 1));
  }
});

test('AP02: Zufälligere Ergebnisse: jedes Turnier endet ohne Hänger und mit vollständiger Platzierung', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const n = 4 + (seed % 20);
    let k = seed;
    const pick = (m) => { k = (k * 1103515245 + 12345) >>> 0; return (k & 1) ? m.aName : m.bName; };
    const s = play(D.createDoubleElim({ players: names(n), seed, gfReset: seed % 2 === 0 }), pick);
    assert.equal(D.placements(s).length, n);
  }
});

test('AP02: Ausscheidung erst nach zweiter Niederlage', () => {
  const s = play(D.createDoubleElim({ players: names(8), seed: 3 }));
  const lossCount = new Map();
  for (const r of s.results) {
    const m = s.matches.get(r.matchId);
    if (m.bracket === 'GF') continue;
    lossCount.set(m.loser, (lossCount.get(m.loser) ?? 0) + 1);
  }
  for (const name of s.eliminated) assert.ok(lossCount.get(name) >= 2, `${name} ausgeschieden mit weniger als zwei Niederlagen`);
  assert.equal(s.eliminated.length, 6);
});

test('AP02: Freilose bei nicht zweier-potenter Teilnehmerzahl erscheinen als Freilos, nicht als Spiel', () => {
  const s = D.createDoubleElim({ players: names(5), seed: 1 });
  const byes = [...s.matches.values()].filter((m) => m.bracket === 'W' && m.round === 1 && (m.a === null || m.b === null));
  assert.equal(byes.length, 3);
  for (const b of byes) assert.ok(b.bye && b.done, `${b.id} ist Freilos`);
});

test('AP02: Grand Final ohne Reset endet nach einem Spiel', () => {
  // Der Verlierer-Champion gewinnt GF1 (bottom-side), Reset deaktiviert: Turnier endet mit GF1
  let s = play(D.createDoubleElim({ players: names(4), order: names(4), gfReset: false }), (m) => m.bName);
  assert.equal(s.matches.get('GF2').skipped ?? s.matches.get('GF2').void, true);
  assert.equal(D.placements(s)[0].name, s.matches.get('GF1').bName);
});

test('AP02: Grand Final mit Reset: gewinnt der Verlierer-Champion, folgt GF2', () => {
  const s = play(D.createDoubleElim({ players: names(4), order: names(4), gfReset: true }), (m) => (m.id === 'GF1' ? m.bName : m.aName));
  assert.equal(s.matches.get('GF2').done, true);
  assert.equal(s.matches.get('GF2').winner, s.champion);
});

test('AP02: Grand Final mit Reset: gewinnt der Gewinnerbaum-Champion GF1, kein GF2', () => {
  const s = play(D.createDoubleElim({ players: names(4), order: names(4), gfReset: true }), (m) => m.aName);
  assert.equal(s.matches.get('GF2').void, true);
  assert.ok(!s.matches.get('GF2').done, 'GF2 wird nicht gespielt');
  assert.equal(s.finished, true);
});

test('AP02: Auslosung ist deterministisch, Reihenfolge enthält alle Teilnehmer', () => {
  const a = D.drawOrder(names(16), 99);
  const b = D.drawOrder(names(16), 99);
  assert.deepEqual(a, b);
  assert.deepEqual([...a].sort(), names(16).sort());
  assert.notDeepEqual(D.drawOrder(names(16), 100), a);
});

test('AP02: Eingaben werden geprüft', () => {
  assert.throws(() => D.createDoubleElim({ players: names(3), seed: 1 }), /4 bis 64/);
  assert.throws(() => D.createDoubleElim({ players: names(65), seed: 1 }), /4 bis 64/);
  assert.throws(() => D.createDoubleElim({ players: ['A', 'A', 'B', 'C'], seed: 1 }), /eindeutig/);
  const s = D.createDoubleElim({ players: names(4), seed: 1 });
  const m = [...s.matches.values()].find((x) => x.resolved && !x.done && x.aName);
  assert.throws(() => D.recordDoubleElimResult(s, m.id, 'Niemand'), /nicht Teilnehmer/);
  assert.throws(() => D.recordDoubleElimResult(s, 'XX', 'A'), /unbekannt/);
});

test('AP02: Speicherstand wird wiederhergestellt und Manipulation abgelehnt', () => {
  const s = play(D.createDoubleElim({ players: names(8), seed: 21 }));
  const data = JSON.parse(JSON.stringify(D.serializeDoubleElim(s)));
  const back = D.importDoubleElim(data);
  assert.equal(back.champion, s.champion);
  assert.deepEqual(D.placements(back), D.placements(s));

  const bad1 = JSON.parse(JSON.stringify(data));
  bad1.state.champion = data.state.champion === 'P1' ? 'P2' : 'P1';
  assert.throws(() => D.importDoubleElim(bad1), /nicht verifiziert|abgeleitete/);

  const bad2 = JSON.parse(JSON.stringify(data));
  bad2.state.results[0].winner = 'Fremd';
  assert.throws(() => D.importDoubleElim(bad2), /nicht verifiziert/);

  const bad3 = JSON.parse(JSON.stringify(data));
  bad3.version = 2;
  assert.throws(() => D.importDoubleElim(bad3), /Version/);
});

test('AP02: Speicherstand eines laufenden Turniers wird fortgesetzt', () => {
  let s = D.createDoubleElim({ players: names(8), seed: 4 });
  const open = [...s.matches.values()].find((m) => m.resolved && !m.done && m.aName && m.bName);
  s = D.recordDoubleElimResult(s, open.id, open.aName);
  const back = D.importDoubleElim(JSON.parse(JSON.stringify(D.serializeDoubleElim(s))));
  assert.equal(back.finished, false);
  const done = play(back);
  assert.equal(D.placements(done).length, 8);
});
