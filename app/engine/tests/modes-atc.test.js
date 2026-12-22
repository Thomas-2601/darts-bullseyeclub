import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAtc, throwAtc, playBotAtcVisit, undoAtc, exportAtc, importAtc, ATC_TARGETS } from '../src/engine/modes/around-the-clock.js';
import { dart } from '../src/engine/board.js';

const H = (num, mult = 1) => ({ num, mult });
const M = { num: 0, mult: 0 };

test('ATC: Ziele sind 1–20 und zuletzt Bull', () => {
  assert.equal(ATC_TARGETS.length, 21);
  assert.equal(ATC_TARGETS[0], 1);
  assert.equal(ATC_TARGETS[19], 20);
  assert.equal(ATC_TARGETS[20], 25);
});

test('ATC standard: jeder Treffer auf das Zielfeld rückt vor, auch Single', () => {
  let s = createAtc({ variant: 'standard', players: [{ name: 'A' }] });
  s = throwAtc(s, H(1, 1));
  assert.equal(s.players[0].targetIdx, 1);
  s = throwAtc(s, H(2, 3));
  assert.equal(s.players[0].targetIdx, 2, 'Ziel 2 wird mit Triple getroffen');
  s = throwAtc(s, H(7, 1));
  assert.equal(s.players[0].targetIdx, 2, 'Fehlfeld 7: Ziel bleibt 3');
});

test('ATC standard: Triple auf das aktuelle Ziel zählt als Treffer', () => {
  let s = createAtc({ variant: 'standard', players: [{ name: 'A' }] });
  s = throwAtc(s, H(1, 3));
  assert.equal(s.players[0].targetIdx, 1);
});

test('ATC double: nur Doppel rücken vor', () => {
  let s = createAtc({ variant: 'double', players: [{ name: 'A' }] });
  s = throwAtc(s, H(1, 1));
  assert.equal(s.players[0].targetIdx, 0, 'Single zählt nicht');
  s = throwAtc(s, H(1, 2));
  assert.equal(s.players[0].targetIdx, 1, 'Double zählt');
});

test('ATC triple: nur Dreifache rücken vor', () => {
  let s = createAtc({ variant: 'triple', players: [{ name: 'A' }] });
  s = throwAtc(s, H(1, 2));
  assert.equal(s.players[0].targetIdx, 0, 'Double zählt nicht');
  s = throwAtc(s, H(1, 3));
  assert.equal(s.players[0].targetIdx, 1, 'Triple zählt');
});

test('ATC: Bull gewinnt; in der Double-Variante muss es der Bull (50) sein', () => {
  let s = createAtc({ variant: 'double', players: [{ name: 'A' }] });
  for (let n = 1; n <= 20; n++) { s = throwAtc(s, H(n, 2)); if (s.visitDarts === 0 && !s.finished) { /* Aufnahme vorbei */ } }
  assert.equal(s.players[0].targetIdx, 20);
  s = throwAtc(s, H(25, 1));
  assert.equal(s.finished, false, 'äußerer Bull reicht in der Double-Variante nicht');
  s = throwAtc(s, H(25, 2));
  assert.equal(s.finished, true);
  assert.equal(s.winner, 0);
});

test('ATC standard: äußerer Bull gewinnt', () => {
  let s = createAtc({ variant: 'standard', players: [{ name: 'A' }] });
  for (let n = 1; n <= 20; n++) s = throwAtc(s, H(n, 1));
  s = throwAtc(s, H(25, 1));
  assert.equal(s.finished, true);
});

test('ATC: nach 3 Darts ist der nächste Spieler dran', () => {
  let s = createAtc({ players: [{ name: 'A' }, { name: 'B' }] });
  s = throwAtc(s, M); s = throwAtc(s, M);
  assert.equal(s.turn, 0);
  s = throwAtc(s, M);
  assert.equal(s.turn, 1);
  assert.equal(s.visitDarts, 0);
});

test('ATC: ungültige Eingabe wird vor jeder Änderung abgelehnt', () => {
  const s = createAtc({ players: [{ name: 'A' }] });
  const before = JSON.stringify(s);
  assert.throws(() => throwAtc(s, { num: 21, mult: 1 }), RangeError);
  assert.throws(() => throwAtc(s, { num: 25, mult: 3 }), RangeError);
  assert.throws(() => throwAtc(s, { num: 5, mult: 0 }), RangeError);
  assert.throws(() => throwAtc(s, null), TypeError);
  assert.equal(JSON.stringify(s), before, 'Zustand unverändert');
});

test('ATC: nach Spielende werden keine Darts mehr angenommen', () => {
  let s = createAtc({ players: [{ name: 'A' }] });
  for (let n = 1; n <= 20; n++) s = throwAtc(s, H(n, 1));
  s = throwAtc(s, H(25, 1));
  assert.throws(() => throwAtc(s, M), /beendet/);
});

test('ATC Undo: letzter Dart wird zurückgenommen', () => {
  let s = createAtc({ players: [{ name: 'A' }] });
  s = throwAtc(s, H(1, 1));
  s = throwAtc(s, H(2, 1));
  const u = undoAtc(s);
  assert.equal(u.players[0].targetIdx, 1);
  assert.equal(u.log.length, 1);
  const first = undoAtc(u);
  assert.equal(first.players[0].targetIdx, 0);
  assert.equal(undoAtc(first), null);
});

test('ATC Computergegner: Stufe 10 schafft Bull schneller als Stufe 1 (Stichprobe, fester Seed)', () => {
  const darts = (level) => {
    let total = 0;
    for (let seed = 1; seed <= 60; seed++) {
      let s = createAtc({ players: [{ bot: level }], seed });
      while (!s.finished) s = playBotAtcVisit(s);
      total += s.players[0].darts;
    }
    return total / 60;
  };
  assert.ok(darts(10) < darts(1), `Stufe 10 (${darts(10)}) muss schneller sein als Stufe 1 (${darts(1)})`);
});

test('ATC Computergegner: gleicher Seed ergibt denselben Verlauf', () => {
  const play = () => {
    let s = createAtc({ players: [{ bot: 5 }, { name: 'Mensch' }], seed: 99 });
    while (!s.finished && s.log.length < 200) s = s.players[s.turn].bot != null ? playBotAtcVisit(s) : throwAtc(s, M);
    return JSON.stringify(s.log);
  };
  assert.equal(play(), play());
});

test('ATC Import: gültiger Stand wird übernommen', () => {
  let s = createAtc({ players: [{ bot: 4 }, { name: 'Mensch' }], seed: 7 });
  s = playBotAtcVisit(s);
  s = throwAtc(s, H(1, 1));
  const data = JSON.parse(JSON.stringify(exportAtc(s)));
  const back = importAtc(data);
  assert.equal(JSON.stringify({ ...back, history: [] }), JSON.stringify({ ...s, history: [] }));
});

test('ATC Import: manipulierter Computerdart wird durch Replay erkannt', () => {
  let s = createAtc({ players: [{ bot: 4 }, { name: 'Mensch' }], seed: 7 });
  s = playBotAtcVisit(s);
  const data = JSON.parse(JSON.stringify(exportAtc(s)));
  data.log[0].hit = !data.log[0].hit;
  assert.throws(() => importAtc(data), /nicht verifiziert/);
});

test('ATC Import: manipulierter Zufallszustand wird erkannt', () => {
  let s = createAtc({ players: [{ bot: 4 }], seed: 7 });
  s = playBotAtcVisit(s);
  const data = JSON.parse(JSON.stringify(exportAtc(s)));
  data.rng.state = (data.rng.state + 1) >>> 0;
  assert.throws(() => importAtc(data));
});

test('ATC Import: unbekannte Felder und falsches Format werden abgelehnt', () => {
  const s = JSON.parse(JSON.stringify(exportAtc(createAtc({ players: [{ name: 'A' }] }))));
  assert.throws(() => importAtc({ ...s, extra: 1 }), /unbekannt|erlaubt|Feld/i);
  assert.throws(() => importAtc({ ...s, format: 2 }), /Format/);
});

test('ATC Import: Dart nach Spielende wird abgelehnt', () => {
  let s = createAtc({ players: [{ name: 'A' }] });
  for (let n = 1; n <= 20; n++) s = throwAtc(s, H(n, 1));
  s = throwAtc(s, H(25, 1));
  const data = JSON.parse(JSON.stringify(exportAtc(s)));
  data.log.push({ player: 0, target: 25, hit: true, num: 25, mult: 1, visitDart: 1 });
  assert.throws(() => importAtc(data), /Spielende|verifiziert/);
});

test('ATC: mehrere Menschen und Computer gemischt beenden das Spiel', () => {
  let s = createAtc({ variant: 'double', players: [{ name: 'A' }, { bot: 3 }], seed: 11 });
  let guard = 0;
  while (!s.finished && guard++ < 2000) {
    s = s.players[s.turn].bot != null ? playBotAtcVisit(s) : throwAtc(s, M);
  }
  assert.equal(s.finished, true);
  assert.ok(s.winner === 1, 'Computer gewinnt, weil der Mensch nur Fehlwürfe wirft');
});
