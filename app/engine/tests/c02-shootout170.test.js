import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createShootout, throwShootout, playBotShootoutVisit, standings, importShootout, exportShootout, SHOOTOUT_ATTEMPTS } from '../src/engine/modes/shootout170.js';

const D = (num, mult) => ({ num, mult });
const MISS = D(0, 0);

test('C02: Solo, Slots 3 und Start 170, zehn Versuche je Spieler', () => {
  const s = createShootout({ players: [{ name: 'A' }], slots: 3, seed: 1 });
  assert.equal(s.players[0].rem, 170);
  assert.equal(s.config.attempts ?? SHOOTOUT_ATTEMPTS, 10);
  assert.throws(() => createShootout({ players: [{ name: 'A' }], slots: 4, seed: 1 }), /Slots/);
});

test('C02: Finish mit Double im Versuch zählt als Erfolg, Versuch startet neu bei 170', () => {
  let s = createShootout({ players: [{ name: 'A' }, { name: 'B' }], slots: 9, seed: 1 });
  // A: T20 T20 D10 = 60+60+20 = 140? Wir nehmen 170 = T20 T20 D25? Stattdessen: T20 T20 T20 (180 ist zu viel) -> Test mit Bull
  s = throwShootout(s, D(20, 3));  // 110
  s = throwShootout(s, D(20, 3));  // 50
  s = throwShootout(s, D(25, 2));  // 50 - 50 = 0 mit Double
  assert.equal(s.players[0].results[0].ok, true);
  assert.equal(s.players[0].results[0].darts, 3);
  assert.equal(s.players[0].rem, 170, 'neuer Versuch bei 170');
  assert.equal(s.turn, 1, 'nächster Spieler');
});

test('C02: Bust setzt auf den Stand zu Beginn der Aufnahme zurück und zählt die Darts weiter', () => {
  let s = createShootout({ players: [{ name: 'A' }], slots: 9, seed: 1 });
  s = throwShootout(s, D(20, 3));   // 110
  s = throwShootout(s, D(20, 3));   // 50
  s = throwShootout(s, D(20, 3));   // 50-60 < 0 → Bust, Visit endet, rem = Stand zu Beginn der Aufnahme (170)
  assert.equal(s.players[0].rem, 170);
  assert.equal(s.visitDarts, 0);
  assert.equal(s.players[0].attemptDarts, 3);
  assert.equal(s.players[0].results.length, 0);
});

test('C02: Rest 1 und Null ohne Double sind Bust', () => {
  let s = createShootout({ players: [{ name: 'A' }], slots: 9, seed: 1 });
  s = throwShootout(s, D(20, 3));  // 110
  s = throwShootout(s, D(20, 3));  // 50
  s = throwShootout(s, D(10, 1));  // 40, Aufnahme endet
  assert.equal(s.players[0].rem, 40);
  s = throwShootout(s, D(19, 1));  // 21
  s = throwShootout(s, D(20, 1));  // 1 → Bust, Stand zurück auf 40
  assert.equal(s.players[0].rem, 40);
  assert.equal(s.players[0].attemptDarts, 5, 'Darts zählen weiter');
  // Null ohne Double ist ebenfalls Bust
  let t = createShootout({ players: [{ name: 'A' }], slots: 9, seed: 1 });
  t = throwShootout(t, D(20, 3)); t = throwShootout(t, D(20, 3)); t = throwShootout(t, D(10, 1)); // 40
  t = throwShootout(t, D(20, 1)); // 20
  t = throwShootout(t, D(20, 1)); // 0 ohne Double → Bust, Stand zurück auf 40
  assert.equal(t.players[0].rem, 40);
  assert.equal(t.players[0].attemptDarts, 5);
});

test('C02: Versuch endet ohne Finish nach Slots (fail)', () => {
  let s = createShootout({ players: [{ name: 'A' }, { name: 'B' }], slots: 3, seed: 1 });
  s = throwShootout(s, MISS); s = throwShootout(s, MISS); s = throwShootout(s, MISS);
  assert.equal(s.players[0].results.length, 1);
  assert.equal(s.players[0].results[0].ok, false);
  assert.equal(s.players[0].rem, 170);
});

test('C02: Spiel endet nach zehn Versuchen je Spieler, Gewinnerermittlung nachvollziehbar', () => {
  let s = createShootout({ players: [{ name: 'A' }, { name: 'B' }], slots: 3, seed: 1 });
  for (let i = 0; i < 400 && !s.finished; i++) s = throwShootout(s, D(20, 1));
  assert.equal(s.finished, true);
  assert.equal(s.players[0].results.length, SHOOTOUT_ATTEMPTS);
  assert.equal(s.players[1].results.length, SHOOTOUT_ATTEMPTS);
  const st = standings(s);
  assert.equal(st.rows[0].successes, 0);
  assert.deepEqual(st.winners, [0, 1], 'ohne Erfolge geteilter Platz');
});

test('C02: Gleichstand bei Erfolgen: weniger Darts gewinnt, sonst geteilter Platz', () => {
  const s = {
    players: [
      { name: 'A', results: [{ no: 1, ok: true, darts: 6 }] },
      { name: 'B', results: [{ no: 1, ok: true, darts: 4 }] },
    ],
  };
  assert.deepEqual(standings(s).winners, [1]);
  const tie = { players: [{ name: 'A', results: [{ no: 1, ok: true, darts: 5 }] }, { name: 'B', results: [{ no: 1, ok: true, darts: 5 }] }] };
  assert.deepEqual(standings(tie).winners, [0, 1]);
});

test('C02: Computer spielt mit Zufallszustand, Speicherstand wird über Wiedergabe geprüft', () => {
  let s = createShootout({ players: [{ name: 'Bot', bot: 7, type: 'scorer' }, { name: 'Mensch' }], slots: 9, seed: 99 });
  for (let i = 0; i < 300 && !s.finished; i++) {
    s = s.players[s.turn].bot != null ? playBotShootoutVisit(s) : throwShootout(s, MISS);
  }
  assert.equal(s.finished, true);
  const back = importShootout(JSON.parse(JSON.stringify(exportShootout(s))));
  assert.deepEqual(back, s);
});

test('C02: Manipulierter Speicherstand (Computerwurf geändert) wird abgelehnt', () => {
  let s = createShootout({ players: [{ name: 'Bot', bot: 7 }], slots: 9, seed: 99 });
  s = playBotShootoutVisit(s);
  const d = JSON.parse(JSON.stringify(exportShootout(s)));
  d.log[0].num = d.log[0].num === 20 ? 19 : 20;
  assert.throws(() => importShootout(d), /nicht verifiziert|Computerwurf/);
});

test('C02: Determinismus: gleiche Eingabe und Seed ergeben denselben Verlauf', () => {
  const run = () => {
    let s = createShootout({ players: [{ name: 'Bot', bot: 5 }, { name: 'Bot2', bot: 5 }], slots: 6, seed: 7 });
    for (let i = 0; i < 400 && !s.finished; i++) s = playBotShootoutVisit(s);
    return JSON.stringify(s.log);
  };
  assert.equal(run(), run());
});
