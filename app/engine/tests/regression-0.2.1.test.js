// Regressionstests für die Korrekturen der Version 0.2.1 (Punkte 1–10 des Entwicklungsauftrags).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  dart, label, outs, clearCheckoutCache, createMatch, throwDart, undo, endVisit, exportMatch, importMatch, exportJSON, importJSON, toRecord,
  createBob, bobThrow, BOB_MAX, playBotMatch, playBotVisit, chooseAim, levelParams, createRng, nextRandom, rngFunction, currentIndex, LEVEL_TARGETS, throwAt,
} from '../src/engine/index.js';

// ---------- 1. Bob’s 27 Originalregel, Maximum ----------
test('Bob 1: Maximum ist 1437 und wird erreicht', () => {
  assert.equal(BOB_MAX, 1437);
  const m = createBob(['Solo']);
  for (let i = 1; i <= 21; i++) {
    const n = i <= 20 ? i : 25;
    for (let k = 0; k < 3; k++) bobThrow(m, dart(n, 2));
  }
  assert.equal(m.finished, true);
  assert.equal(m.players[0].score, 1437);
});
test('Bob 1: drei Doubles addieren je 2N, kein Abzug', () => {
  const m = createBob(['A']);
  for (let k = 0; k < 3; k++) bobThrow(m, dart(1, 2));
  assert.equal(m.players[0].score, 27 + 6);
});
test('Bob 1: Single-Treffer des Ziels zählt als Fehlschuss (kein Double)', () => {
  const m = createBob(['A']);
  bobThrow(m, dart(1, 1));
  bobThrow(m, dart(1, 1));
  bobThrow(m, dart(1, 1));
  assert.equal(m.players[0].score, 25); // kein Double → −2
});

// ---------- 2. Bob Solo nicht nach dem ersten Ziel beendet ----------
test('Bob 2: Solo endet nicht nach dem ersten Ziel', () => {
  const m = createBob(['Solo']);
  for (let k = 0; k < 3; k++) bobThrow(m, dart(1, 2));
  assert.equal(m.finished, false);
  assert.equal(m.targetIdx, 1);
});
test('Bob 2: Solo endet erst nach Bull oder Ausscheiden', () => {
  const m = createBob(['Solo']);
  m.players[0].score = 0;
  for (let k = 0; k < 3; k++) bobThrow(m, dart(0));
  assert.equal(m.finished, true);
});

// ---------- 3. RNG mit speicherbarem Zustand ----------
test('RNG 3: gleiche Seeds liefern gleiche Folge', () => {
  const a = createRng(5); const b = createRng(5);
  for (let i = 0; i < 50; i++) assert.equal(nextRandom(a), nextRandom(b));
});
test('RNG 3: gespeicherter Zustand setzt die Folge fort', () => {
  const r = createRng(9);
  for (let i = 0; i < 10; i++) nextRandom(r);
  const saved = JSON.parse(JSON.stringify(r));
  const next = nextRandom(r);
  const restored = { ...saved };
  assert.equal(nextRandom(restored), next);
});
test('RNG 3: Undo stellt den Zufallszustand wieder her (Bot-Zug wiederholbar)', () => {
  const m = createMatch({ mode: 501, players: [{ bot: 6 }, { bot: 6 }], seed: 77, keepHistory: true });
  const before = JSON.stringify(exportMatch(m).rng);
  const first = playBotVisit(m).map((r) => r.hit.label);
  // Undo nimmt pro Aufruf einen Dart zurück: alle Darts der Aufnahme zurücknehmen.
  while (m.log.length > 0) undo(m);
  assert.equal(JSON.stringify(exportMatch(m).rng), before);
  const second = playBotVisit(m).map((r) => r.hit.label);
  assert.deepEqual(second, first);
});
test('RNG 3: Random-Starter bleibt nach Undo und Wiederholung gleich', () => {
  const m = createMatch({ mode: 501, players: [{ name: 'A' }, { name: 'B' }], starter: { policy: 'random' }, seed: 123, keepHistory: true });
  const s0 = m.starter;
  throwDart(m, dart(20, 3));
  undo(m);
  assert.equal(m.starter, s0);
});
test('RNG 3: Speicherstand mit Zufallszustand setzt Partie identisch fort', () => {
  const a = createMatch({ mode: 501, players: [{ bot: 4 }, { bot: 4 }], seed: 2024, keepHistory: false });
  for (let i = 0; i < 6; i++) playBotVisit(a);
  const text = exportJSON(a);
  const b = importJSON(text);
  playBotMatch(a);
  playBotMatch(b);
  assert.deepEqual(a.log.map((r) => r.hit.label), b.log.map((r) => r.hit.label));
  assert.equal(a.winner, b.winner);
});
test('RNG 3: Speicherstand mit Undo-Verlauf bleibt nutzbar', () => {
  const m = createMatch({ mode: 501, seed: 5, keepHistory: true });
  throwDart(m, dart(20, 3));
  const b = importJSON(exportJSON(m));
  assert.equal(undo(b), true);
  assert.equal(b.players[0].remaining, 501);
});
test('RNG 3: ungültiger Zufallszustand wird abgelehnt', () => {
  assert.throws(() => createRng(-1));
  assert.throws(() => createRng(1.5));
  const m = createMatch({ mode: 501, seed: 1 });
  const data = JSON.parse(exportJSON(m));
  data.rng.state = 2 ** 40;
  assert.throws(() => importMatch(data));
});

// ---------- 4. Vollständige Validierung vor Mutation ----------
test('Validierung 4: ungültiger Dart verändert weder Stand noch Undo-Verlauf', () => {
  const m = createMatch({ mode: 501, keepHistory: true });
  const stateBefore = JSON.stringify(exportMatch(m));
  for (const bad of [{ num: 21, mult: 1 }, { num: 20, mult: 4 }, { num: '20', mult: 3 }, { num: 25, mult: 3 }, 'x', 5]) {
    assert.throws(() => throwDart(m, bad));
  }
  assert.equal(m.history.length, 0);
  assert.equal(JSON.stringify(exportMatch(m)), stateBefore);
});
test('Validierung 4: ungültiges Ziel verändert nichts', () => {
  const m = createMatch({ mode: 501, keepHistory: true });
  assert.throws(() => throwDart(m, dart(20, 3), { num: 0, mult: 0 }));
  assert.throws(() => throwDart(m, dart(20, 3), { num: 99, mult: 1 }));
  assert.equal(m.history.length, 0);
  assert.equal(m.log.length, 0);
});
test('Validierung 4: endVisit ohne Darts verändert nichts', () => {
  const m = createMatch({ mode: 501, keepHistory: true });
  assert.throws(() => endVisit(m));
  assert.equal(m.history.length, 0);
});
test('Validierung 4: ungültige Optionen werfen beim Anlegen', () => {
  assert.throws(() => createMatch({ mode: 333 }));
  assert.throws(() => createMatch({ mode: 501, players: [{ bot: 11 }] }));
  assert.throws(() => createMatch({ mode: 501, starter: { policy: 'chaos' } }));
  assert.throws(() => createMatch({ mode: 501, starter: { first: 5 }, players: [{}, {}] }));
  assert.throws(() => createMatch({ mode: 501, legs: { type: 'bestOf', n: 4 } }));
  assert.throws(() => createMatch({ mode: 501, sets: { type: 'firstTo', n: 0 } }));
  assert.throws(() => createMatch({ mode: 501, players: [] }));
});
test('Validierung 4: Speicherstand mit fehlerhafter Struktur wird abgelehnt', () => {
  const m = createMatch({ mode: 501, seed: 3 });
  const d = JSON.parse(exportJSON(m));
  d.order = [0, 0];
  assert.throws(() => importMatch(d));
  const e = JSON.parse(exportJSON(m));
  e.config.mode = 42;
  assert.throws(() => importMatch(e));
});

// ---------- 5. Dartgrenze der Simulation ----------
test('Dartgrenze 5: Abbruch ist eindeutig und überschreitet die Grenze nur um eine Aufnahme', () => {
  const m = createMatch({ mode: 501, players: [{ bot: 1 }, { bot: 1 }], seed: 4, keepHistory: false });
  const ok = playBotMatch(m, 10);
  assert.equal(ok, false);
  assert.equal(m.log.length, 10); // harte Grenze: genau 10 Darts, auch mitten in einer Aufnahme
  assert.equal(m.finished, false);
  assert.equal(playBotMatch(m, 12), false); // Fortsetzen ist möglich
  assert.equal(m.log.length, 12);
});
test('Dartgrenze 5: 1 und 2 Darts ergeben Abbruch, 0 wird abgelehnt', () => {
  const m = createMatch({ mode: 501, players: [{ bot: 1 }, { bot: 1 }], seed: 8, keepHistory: false });
  assert.equal(playBotMatch(m, 1), false);
  assert.equal(m.log.length, 1);
  assert.throws(() => playBotMatch(createMatch({ mode: 501, players: [{ bot: 1 }, { bot: 1 }], seed: 1 }), 0));
});
test('Dartgrenze 5: Streuung endet bei Null-RNG (keine Endlosschleife)', () => {
  const params = levelParams(5);
  const aim = dart(20, 3);
  let c = 0;
  // zwei Züge verfehlen Treffer und Fehlwurf, danach liefert der Generator nur 0
  const rng = () => (c++ < 2 ? 0.999 : 0);
  const d = throwAt(aim, params, rng);
  assert.ok(d.num >= 1 && d.num <= 20);
});

// ---------- 6. Checkout-Cache geschützt ----------
test('Cache 6: Rückgabe ist eingefroren und nicht veränderbar', () => {
  clearCheckoutCache();
  const r = outs(40, 'double', 3);
  assert.equal(Object.isFrozen(r), true);
  assert.throws(() => r.pop());
  assert.throws(() => { r[0][0].points = 999; });
});
test('Cache 6: äußere Versuche verändern spätere Ergebnisse nicht', () => {
  clearCheckoutCache();
  const before = outs(32, 'double', 3).map((x) => x.map(label).join('>'));
  try { outs(32, 'double', 3).pop(); } catch (e) { /* erwartet */ }
  const after = outs(32, 'double', 3).map((x) => x.map(label).join('>'));
  assert.deepEqual(after, before);
});
test('Cache 6: Parameter werden geprüft (End-Regel, Dartanzahl)', () => {
  assert.throws(() => outs(40, 'bogus', 3));
  assert.equal(outs(40, 'double', 0).length, 0 === 0 ? 0 : 1);
  assert.equal(outs(900, 'double', 3).length, 0);
  assert.throws(() => outs(1.5, 'double', 3));
});

// ---------- 7. Checkout- und Setup-Wege ----------
test('Wege 7: Doppelpräferenz D20 vor D1 bei 40', () => {
  assert.equal(label(outs(40, 'double', 1)[0][0]), 'D20');
});
test('Wege 7: Präferenz wählt D16 vor seltenem D1 bei 32', () => {
  assert.equal(label(outs(32, 'double', 1)[0][0]), 'D16');
});
test('Wege 7: mathematisch korrekte Wege bleiben erhalten', () => {
  for (let rem = 2; rem <= 170; rem++) {
    for (const route of outs(rem, 'double', 3)) {
      assert.equal(route.reduce((a, d) => a + d.points, 0), rem);
    }
  }
});
test('Wege 7: Setup nach Fehlwurf wird neu berechnet (kein starrer Plan)', () => {
  const p = { ...levelParams(10), tryOut: 1 };
  const rng = rngFunction(createRng(1));
  const a = chooseAim({ remaining: 40, opened: true, start: 'straight', end: 'double' }, 1, p, rng);
  const b = chooseAim({ remaining: 38, opened: true, start: 'straight', end: 'double' }, 1, p, rng);
  assert.equal(label(a), 'D20');
  assert.equal(label(b), 'D19');
});

// ---------- 8. Protokoll-Semantik ----------
test('Protokoll 8: Bust-Dart und verfallene Darts haben 0 gutgeschriebene Punkte', () => {
  const m = createMatch({ mode: 101, start: 'straight', end: 'double' });
  throwDart(m, dart(20, 3)); // 41
  throwDart(m, dart(20, 1)); // 21
  const r = throwDart(m, dart(20, 1)); // 1 → bust
  assert.equal(r.bust, true);
  assert.equal(r.creditedPoints, 0);
  assert.equal(r.attemptedPoints, 20);
  for (const x of m.log.slice(0, 3)) {
    assert.equal(x.voided, true);
    assert.equal(x.creditedPoints, 0);
  }
  assert.equal(m.visits[0].points, 0);
});
test('Protokoll 8: normale Aufnahme: Visit-Punkte = Summe der gutgeschriebenen Punkte', () => {
  const m = createMatch({ mode: 501, start: 'straight' });
  throwDart(m, dart(20, 3));
  throwDart(m, dart(19, 3));
  throwDart(m, dart(0));
  assert.equal(m.visits[0].points, 117);
  const sum = m.log.reduce((a, r) => a + r.creditedPoints, 0);
  assert.equal(sum, 117);
});
test('Protokoll 8: toRecord liefert Adapter-kompatible Felder', () => {
  const m = createMatch({ mode: 501, players: [{ name: 'Thomas' }, { name: 'C', bot: 5 }], seed: 11 });
  throwDart(m, dart(20, 3), dart(20, 3));
  const r = toRecord(m);
  for (const k of ['players', 'visits', 'log', 'legResults', 'config', 'finished', 'winner']) assert.ok(k in r, k);
  assert.equal(r.log[0].creditedPoints, 60);
  assert.equal(r.log[0].hit.points, 60); // Adapter prüft hit.points gegen das Feld
});

// ---------- 9. Regressionstests für Fehlerfälle aus der Diagnose ----------
test('Diagnose: BOB-SOLO behoben', () => {
  const m = createBob(['A']);
  for (let k = 0; k < 3; k++) bobThrow(m, dart(1, 2));
  assert.equal(m.finished, false);
});
test('Diagnose: BOB-PENALTY (25 statt 29) behoben: Double-Treffer ohne Abzug', () => {
  const m = createBob(['A']);
  bobThrow(m, dart(1, 2));
  bobThrow(m, dart(0));
  bobThrow(m, dart(0));
  assert.equal(m.players[0].score, 29);
});
test('Diagnose: UNDO-INVALID-INPUT behoben', () => {
  const m = createMatch({ mode: 501, keepHistory: true });
  assert.throws(() => throwDart(m, { num: 21, mult: 1 }));
  assert.equal(m.history.length, 0);
});
test('Diagnose: BOT-LIMIT behoben', () => {
  const m = createMatch({ mode: 501, players: [{ bot: 1 }, { bot: 1 }], seed: 4, keepHistory: false });
  assert.equal(playBotMatch(m, 10), false);
});
test('Diagnose: CHECKOUT-CACHE behoben', () => {
  clearCheckoutCache();
  const r = outs(40, 'double', 3);
  assert.throws(() => r.pop());
  assert.equal(r.length > 0, true);
});
test('Diagnose: RNG-UNDO-STATE behoben', () => {
  const m = createMatch({ mode: 501, players: [{ bot: 3 }, { bot: 3 }], seed: 12, keepHistory: true });
  const s0 = exportMatch(m).rng.state;
  const n0 = m.log.length;
  playBotVisit(m);
  while (m.log.length > n0) undo(m);
  assert.equal(exportMatch(m).rng.state, s0);
});

// ---------- 10. Kalibrierung: beide Spieler, ausgeglichene Anwurf ----------
test('Kalibrierung 10: Anwurf-Ausgleich zwischen beiden Spielern (Stufe 5, 300 Legs)', () => {
  const perPlayer = [[0, 0], [0, 0]]; // [punkte, darts]
  for (let leg = 0; leg < 300; leg++) {
    const m = createMatch({ mode: 501, players: [{ bot: 5 }, { bot: 5 }], seed: 50000 + leg, keepHistory: false, starter: { policy: 'alternate', first: leg % 2 } });
    playBotMatch(m);
    for (const r of m.log) {
      perPlayer[r.player][0] += r.creditedPoints;
      perPlayer[r.player][1] += 1;
    }
  }
  const avg0 = (perPlayer[0][0] / perPlayer[0][1]) * 3;
  const avg1 = (perPlayer[1][0] / perPlayer[1][1]) * 3;
  assert.ok(Math.abs(avg0 - avg1) < 2, `Spieler 0 ${avg0.toFixed(2)} vs Spieler 1 ${avg1.toFixed(2)}`);
});
test('Kalibrierung 10: Stufen 1–10 liegen in den Zielbereichen (beide Spieler, 300 Legs)', () => {
  for (let id = 1; id <= 10; id++) {
    let pts = 0; let darts = 0;
    for (let leg = 0; leg < 300; leg++) {
      const m = createMatch({ mode: 501, players: [{ bot: id }, { bot: id }], seed: 70000 + id * 1000 + leg, keepHistory: false, starter: { policy: 'alternate', first: leg % 2 } });
      playBotMatch(m);
      for (const r of m.log) { pts += r.creditedPoints; darts++; }
    }
    const avg = (pts / darts) * 3;
    const [lo, hi] = LEVEL_TARGETS[id - 1];
    assert.ok(avg >= lo - 1 && avg <= hi + 1, `Stufe ${id}: Ø ${avg.toFixed(2)} außerhalb ${lo}–${hi}`);
  }
});
