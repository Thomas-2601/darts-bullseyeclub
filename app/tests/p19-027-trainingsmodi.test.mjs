// 0.27.1 AP05: Gegencheck aller Trainingsmodi. Jeder Modus muss starten, Darts annehmen, rückgängig machen
// und mit einer festen Wurfreihe beendet und abgeschlossen werden können.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../modules/src/index.mjs';

const PATTERN = ['T20', 'S20', 'D20', 'S1', 'D16', 'MISS', 'T19', 'S5', 'SB', 'DB', 'T1', 'S12', 'D8', 'MISS', 'T20'];
const modes = Object.keys(M.MODES);

test('alle Trainingsmodi: Start und Undo funktionieren', () => {
  for (const mode of modes) {
    let s = M.createSession(mode, { id: 'sx-' + mode, playerId: 'local-player', seed: 7, startedAt: '2026-12-20T10:00:00Z' });
    assert.ok(!M.evaluate(s).done, mode + ' ist nach Start schon beendet');
    s = M.recordDart(s, 'T20');
    assert.equal(s.events.length, 1, mode);
    assert.equal(M.undoDart(s).events.length, 0, mode);
  }
});

test('alle Trainingsmodi: mit fester Wurfreihe beendbar und abschließbar', () => {
  const unfinished = [];
  for (const mode of modes) {
    let s = M.createSession(mode, { id: 'sf-' + mode, playerId: 'local-player', seed: 11, startedAt: '2026-12-20T10:00:00Z' });
    let i = 0;
    while (!M.evaluate(s).done && i < 3000) { s = M.recordDart(s, PATTERN[i % PATTERN.length]); i++; }
    if (!M.evaluate(s).done) { unfinished.push(mode); continue; }
    const done = M.completeSession(s, '2026-12-20T10:30:00Z');
    assert.ok(done.result, mode + ' ohne Ergebnis');
  }
  assert.deepEqual(unfinished, [], 'Modi ohne Ende bei fester Wurfreihe');
});
