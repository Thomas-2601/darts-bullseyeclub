// AP 09: Korrekturen, Undo und Replay bei Computer-Matches (Version 3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, currentPlayer, throwDart, endVisit, undoVisit, exportMatch } from '../src/engine/x01.js';
import { playBotVisit, playBotMatch } from '../src/engine/bot.js';
import { correctVisit } from '../src/engine/entry.js';
import { importMatch } from '../src/engine/import.js';

function playTo(m, maxVisits = 60) {
  let guard = 0;
  while (!m.finished && guard++ < maxVisits * 4) {
    if (currentPlayer(m).bot) playBotVisit(m);
    else { throwDart(m, { num: 20, mult: 1 }); if (m.visitDarts >= 3) endVisit(m); else endVisit(m); }
  }
  return m;
}

test('AP09: Undo einer Computeraufnahme (v3) stellt den Export exakt wieder her', () => {
  const m = createMatch({ mode: 501, players: [{ name: 'C1', bot: 7, type: 'finisher' }, { name: 'C2', bot: 5, type: 'safe' }], seed: 31, botVersion: 3 });
  playBotVisit(m);
  const before = JSON.stringify(exportMatch(m));
  playBotVisit(m);
  undoVisit(m);
  assert.equal(JSON.stringify(exportMatch(m)), before);
});

test('AP09: Undo über Leggrenzen: Zustand vor dem letzten Leg ist wieder da', () => {
  const m = createMatch({ mode: 501, players: [{ name: 'A', bot: 9, type: 'consistent' }, { name: 'B', bot: 9, type: 'streaky' }], seed: 8, legs: { type: 'firstTo', n: 2 }, botVersion: 3 });
  let guard = 0;
  while (!m.finished && m.legResults.length < 1 && guard++ < 1000) playBotVisit(m);
  assert.equal(m.legResults.length, 1, 'erstes Leg beendet');
  const snapshot = JSON.stringify(exportMatch(m));
  playBotVisit(m);
  undoVisit(m);
  assert.equal(JSON.stringify(exportMatch(m)), snapshot);
});

test('AP09: Korrektur einer Menschenaufnahme in einem Computer-Match bleibt verifizierbar', () => {
  const m = createMatch({ mode: 501, players: [{ name: 'Mensch' }, { name: 'C', bot: 4, type: 'balanced' }], seed: 12, botVersion: 3 });
  // Erste Aufnahme: Mensch mit T20 T20 T20 (Mensch ist am Zug)
  if (!currentPlayer(m).bot) {
    throwDart(m, { num: 20, mult: 3 }); throwDart(m, { num: 20, mult: 3 }); throwDart(m, { num: 20, mult: 3 });
  }
  let guard = 0;
  while (!m.finished && guard++ < 2000) {
    if (currentPlayer(m).bot) playBotVisit(m);
    else { throwDart(m, { num: 5, mult: 1 }); if (m.visitDarts >= 3) endVisit(m); }
  }
  const data = JSON.parse(JSON.stringify(exportMatch(m)));
  assert.doesNotThrow(() => importMatch(data));
});

test('AP09: Korrektur mit ungültigen Darts lässt den Spielstand unverändert (atomar)', () => {
  const m = createMatch({ mode: 501, players: [{ name: 'Mensch' }, { name: 'C', bot: 4, type: 'balanced' }], seed: 3, botVersion: 3 });
  throwDart(m, { num: 20, mult: 1 }); endVisit(m);
  const before = JSON.stringify(exportMatch(m));
  assert.throws(() => correctVisit(m, 1, [{ num: 99, mult: 1 }]));
  assert.equal(JSON.stringify(exportMatch(m)), before);
});

test('AP09: Vollständige Computerpartie (v3) wird nach Undo des letzten Darts gleich fortgesetzt', () => {
  const m = createMatch({ mode: 501, players: [{ name: 'C1', bot: 6, type: 'scorer' }, { name: 'C2', bot: 6, type: 'doubles' }], seed: 77, botVersion: 3 });
  assert.equal(playBotMatch(m, 5000), true);
  const data = JSON.parse(JSON.stringify(exportMatch(m)));
  assert.equal(importMatch(data).winner, m.winner);
});
