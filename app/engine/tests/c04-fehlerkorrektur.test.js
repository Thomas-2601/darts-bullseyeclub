// C04: Engine-Fehlerkorrektur aus docs/AUDIT-0.9.2.md und Zufalls-/Grenzfalltests.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createShootout, playBotShootoutVisit } from '../src/engine/modes/shootout170.js';
import * as D from '../src/engine/double-elim.js';
import { createMatch, exportMatch, currentPlayer, throwDart, endVisit, toRecord } from '../src/engine/x01.js';
import { playBotMatch, playBotVisit } from '../src/engine/bot.js';
import { importMatch } from '../src/engine/import.js';
import { createRng, nextRandom } from '../src/engine/rng.js';

test('C091-01: Shootout-Computer stoppt beim Aufruf an der Aufnahmegrenze (Auditsequenz)', () => {
  const s0 = createShootout({ players: [{ name: 'B', bot: 10 }], slots: 9, seed: 0 });
  const s1 = playBotShootoutVisit(s0);
  assert.equal(s1.visitDarts, 0, 'erste Aufnahme endet mit drei Darts');
  const s2 = playBotShootoutVisit(s1);
  const added = s2.log.slice(s1.log.length);
  assert.equal(added[0].label, 'T20');
  assert.equal(added[1].label, 'DB', 'zweiter Dart ist das Doppel-Bull-Finish des Versuchs');
  assert.equal(added.length, 2, 'Aufruf endet nach DB, keine weiteren Darts');
  assert.equal(s2.log.at(-1).attempt, 1, 'Versuch 1 ist erfolgreich abgeschlossen');
  assert.equal(s2.visitDarts, 0);
});

test('C091-01: Shootout-Aufruf erzeugt nie mehr als drei Darts und nie Darts nach dem Ende', () => {
  for (let seed = 1; seed <= 40; seed++) {
    let s = createShootout({ players: [{ name: 'A', bot: 1 + (seed % 10) }, { name: 'B', bot: 1 + ((seed * 3) % 10) }], slots: 3, seed });
    let guard = 0;
    while (!s.finished && guard++ < 500) {
      const before = s.log.length;
      s = playBotShootoutVisit(s);
      assert.ok(s.log.length - before <= 3 || s.finished, `seed ${seed}`);
    }
    assert.ok(s.finished, `seed ${seed} endet`);
  }
});

test('C091-02: Explizite Setzliste muss genau die Teilnehmer enthalten', () => {
  assert.throws(() => D.createDoubleElim({ players: ['A', 'B', 'C', 'D'], order: ['A', 'B', 'C', 'X'] }), /nicht genau/);
  assert.throws(() => D.createDoubleElim({ players: ['A', 'B', 'C', 'D'], order: ['A', 'B', 'C'] }), /nicht genau|4 bis 64/);
  assert.throws(() => D.createDoubleElim({ players: ['A', 'B', 'C', 'D'], seed: 1, order: ['A', 'B', 'C', 'D'] }), /gleichzeitig/);
  assert.throws(() => D.createDoubleElim({ order: ['A', 'B', 'C', 'D'], seed: 1 }), /gleichzeitig/);
  assert.throws(() => D.createDoubleElim({ seed: 1 }), /players/);
  assert.throws(() => D.createDoubleElim({ players: ['A', 'B', 'C', 'D'], seed: -1 }), /seed/);
  assert.throws(() => D.createDoubleElim({ players: ['A', 'B', 'C', 'D'], seed: 1.5 }), /seed/);
  assert.throws(() => D.createDoubleElim({ players: ['A', 'B', 'C', 'D'], gfReset: 'ja', seed: 1 }), /gfReset/);
  // Gleiche Teilnehmer in anderer Reihenfolge sind gültig.
  const s = D.createDoubleElim({ players: ['A', 'B', 'C', 'D'], order: ['D', 'C', 'B', 'A'] });
  assert.deepEqual(s.order, ['D', 'C', 'B', 'A']);
});

test('C091-02: Import prüft Teilnehmer und Seed-Auslosung', () => {
  const s = D.createDoubleElim({ players: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'], seed: 13 });
  const data = JSON.parse(JSON.stringify(D.serializeDoubleElim(s)));
  const badPlayers = JSON.parse(JSON.stringify(data));
  badPlayers.state.config.players = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'Z'];
  assert.throws(() => D.importDoubleElim(badPlayers), /verifiziert|nicht genau/);
  const badOrder = JSON.parse(JSON.stringify(data));
  badOrder.state.config.seed = null;
  badOrder.state.config.order = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  assert.throws(() => D.importDoubleElim(badOrder), /verifiziert|abgeleitete|nicht/);
  const badSeed = JSON.parse(JSON.stringify(data));
  badSeed.state.config.seed = 14;
  assert.throws(() => D.importDoubleElim(badSeed), /verifiziert|abgeleitete/);
});

test('C04 Zufall: Doppel-K.o. für alle Größen 4–64 mit zufälligen Siegern endet vollständig', () => {
  const rng = createRng(20261220);
  for (let n = 4; n <= 64; n++) {
    const reset = nextRandom(rng) < 0.5;
    const names = Array.from({ length: n }, (_, i) => `T${i}`);
    let s = D.createDoubleElim({ players: names, seed: n * 7, gfReset: reset });
    let guard = 0;
    while (!s.finished && guard++ < 5000) {
      const open = [...s.matches.values()].find((m) => m.resolved && !m.done && !m.void && !m.bye && m.aName && m.bName);
      assert.ok(open, `n=${n} hängt`);
      s = D.recordDoubleElimResult(s, open.id, nextRandom(rng) < 0.5 ? open.aName : open.bName);
    }
    const p = D.placements(s);
    assert.equal(p.length, n, `n=${n}`);
    assert.equal(new Set(p.map((x) => x.name)).size, n, `n=${n} Platzierungen eindeutig`);
    const back = D.importDoubleElim(JSON.parse(JSON.stringify(D.serializeDoubleElim(s))));
    assert.deepEqual(D.placements(back), p, `n=${n} Import identisch`);
  }
});

test('C04 Grenzfall: Doppel-K.o. lehnt Ergebnisse für bereits entschiedene und leere Spiele ab', () => {
  const s = D.createDoubleElim({ players: ['A', 'B', 'C', 'D', 'E'], seed: 2 });
  const bye = [...s.matches.values()].find((m) => m.bye);
  assert.ok(bye, 'Freilos vorhanden');
  assert.throws(() => D.recordDoubleElimResult(s, bye.id, bye.winner), /kein Ergebnis/);
  const open = [...s.matches.values()].find((m) => m.resolved && !m.done && m.aName && m.bName);
  const t = D.recordDoubleElimResult(s, open.id, open.aName);
  assert.throws(() => D.recordDoubleElimResult(t, open.id, open.aName), /bereits entschieden|kein Ergebnis/);
});

test('C04 Zufall X01: Computerpartien aller Stufen und Versionen erfüllen Invarianten', () => {
  for (let seed = 1; seed <= 60; seed++) {
    for (const botVersion of [1, 2]) {
      const level = 1 + (seed % 10);
      const m = createMatch({ mode: [301, 501][seed % 2], end: seed % 3 === 0 ? 'master' : 'double', start: seed % 5 === 0 ? 'double' : 'straight', players: [{ name: 'A', bot: level, type: 'balanced' }, { name: 'B', bot: 11 - level, type: 'scorer' }], seed, botVersion });
      assert.equal(playBotMatch(m, 20000), true, `seed ${seed} v${botVersion} endet`);
      m.log.forEach((r, i) => assert.equal(r.seq, i + 1, 'Dartfolge lückenlos'));
      for (const p of m.players) assert.ok(p.remaining >= 0, 'Rest nie negativ');
      const back = importMatch(JSON.parse(JSON.stringify(exportMatch(m))));
      assert.equal(back.winner, m.winner, `seed ${seed} v${botVersion} Import`);
      toRecord(m);
    }
  }
});

test('C04 Grenzfall X01: Undo über eine Computeraufnahme stellt den Zustand genau wieder her', async () => {
  const { undoVisit } = await import('../src/engine/x01.js');
  const m = createMatch({ mode: 501, players: [{ name: 'A', bot: 5 }, { name: 'B', bot: 5 }], seed: 99, botVersion: 2 });
  const before = JSON.stringify(exportMatch(m));
  playBotVisit(m);
  undoVisit(m);
  assert.equal(JSON.stringify(exportMatch(m)), before);
});
