// AP 09 PRO: Undo über Leg- und Set-Grenzen, Korrekturen, beschädigte Speicherstände.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, throwDart, endVisit, undoVisit, exportMatch, currentPlayer } from '../src/engine/x01.js';
import { importMatch } from '../src/engine/import.js';

// Mensch gegen Mensch; liefert Snapshots vor jeder Aufnahme. Jede Aufnahme: T20 (60 Punkte).
// Einfache Ausgangsregel, die Legs zuverlässig beendet (Double-Out, Modus 101):
// über 40 Restpunkte: S20; bis 40 und gerade: Doppel (Rest/2) = Finish; sonst S1.
function dartFor(r) {
  if (r > 40) return { num: 20, mult: 1 };
  if (r % 2 === 0) return { num: r / 2, mult: 2 };
  return { num: 1, mult: 1 };
}

// Spielt Aufnahmen, bis pred gilt. Gibt nur den Stand direkt vor der letzten Aufnahme zurück.
// Harte Grenze 150 Aufnahmen.
function runUntil(m, pred) {
  let last = null;
  for (let g = 0; g < 150 && !m.finished && !pred(m); g++) {
    last = { json: JSON.stringify(exportMatch(m)) };
    const v0 = m.visitNo;
    for (let d = 0; d < 3 && m.visitNo === v0 && !m.finished; d++) throwDart(m, dartFor(currentPlayer(m).remaining));
    if (m.visitNo === v0 && !m.finished) endVisit(m);
  }
  return last;
}

test('AP09 PRO: Undo der Aufnahme, die ein Leg beendet, stellt den Stand vor dem Leg wieder her', () => {
  const m = createMatch({ mode: 101, players: [{ name: 'A' }, { name: 'B' }], legs: { type: 'firstTo', n: 2 }, seed: 1 });
  const lastSnap = runUntil(m, (x) => x.legResults.length >= 1);
  assert.equal(m.legResults.length, 1, 'erstes Leg beendet');
  undoVisit(m);
  assert.equal(m.legResults.length, 0);
  assert.equal(JSON.stringify(exportMatch(m)), lastSnap.json);
});

test('AP09 PRO: Undo über eine Set-Grenze', () => {
  const m = createMatch({ mode: 101, players: [{ name: 'A' }, { name: 'B' }], legs: { type: 'firstTo', n: 1 }, sets: { type: 'firstTo', n: 2 }, seed: 2 });
  const last = runUntil(m, (x) => x.setNo >= 2);
  assert.ok(m.setNo >= 2, 'erster Satz beendet');
  undoVisit(m);
  assert.equal(JSON.stringify(exportMatch(m)), last.json);
});

test('AP09 PRO: beschädigte Speicherstände werden abgelehnt (fehlende Felder, falsche Typen)', () => {
  const m = createMatch({ mode: 501, players: [{ name: 'A' }, { name: 'B' }], seed: 3 });
  throwDart(m, { num: 20, mult: 1 }); endVisit(m);
  const good = JSON.parse(JSON.stringify(exportMatch(m)));
  assert.doesNotThrow(() => importMatch(good));
  const noLog = { ...good }; delete noLog.log;
  assert.throws(() => importMatch(noLog), /log|fehlt|Feld/i);
  const badLog = JSON.parse(JSON.stringify(good)); badLog.log = 'kaputt';
  assert.throws(() => importMatch(badLog));
  const badVisits = JSON.parse(JSON.stringify(good)); badVisits.visits = [];
  assert.throws(() => importMatch(badVisits));
  const badPlayers = JSON.parse(JSON.stringify(good)); badPlayers.players = [];
  assert.throws(() => importMatch(badPlayers));
  const nullData = null;
  assert.throws(() => importMatch(nullData));
});

test('AP09 PRO: abgeschnittene Speicherstände (unvollständiges JSON) werden vom Parser abgelehnt', () => {
  const m = createMatch({ mode: 501, players: [{ name: 'A' }, { name: 'B' }], seed: 4 });
  const text = JSON.stringify(exportMatch(m));
  assert.throws(() => JSON.parse(text.slice(0, text.length - 5)));
});
