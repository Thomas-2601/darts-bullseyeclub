import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRounds, throwRounds, undoRounds, exportRounds, importRounds, playBotRoundsVisit } from '../src/engine/modes/rounds.js';

const D = (num, mult = 1) => ({ num, mult });
const MISS = D(0, 0);
const visit = (s, darts) => darts.reduce((st, d) => (st.finished ? st : throwRounds(st, d)), s);

test('Count Up: Summe der Feldwerte, Bull-Double 50, nach 8 Runden höchste Summe gewinnt', () => {
  let s = createRounds({ game: 'countup', players: [{ name: 'A' }, { name: 'B' }] });
  s = visit(s, [D(20, 3), D(25, 2), D(1, 1)]);   // A: 60 + 50 + 1 = 111
  assert.equal(s.players[0].score, 111);
  s = visit(s, [MISS, MISS, MISS]);               // B
  assert.equal(s.round, 1);
  let g = 0;
  while (!s.finished && g++ < 100) s = visit(s, [MISS, MISS, MISS]);
  assert.equal(s.finished, true);
  assert.equal(s.round, 8);
  assert.equal(s.winner, 0);
});

test('Count Up: Gleichstand ergibt keinen Gewinner', () => {
  let s = createRounds({ game: 'countup', players: [{ name: 'A' }, { name: 'B' }] });
  let g = 0;
  while (!s.finished && g++ < 100) s = visit(s, [MISS, MISS, MISS]);
  assert.equal(s.winner, null);
});

test('High Score: 20 Runden', () => {
  let s = createRounds({ game: 'highscore', players: [{ name: 'A' }] });
  let g = 0;
  while (!s.finished && g++ < 100) s = visit(s, [D(1, 1), MISS, MISS]);
  assert.equal(s.round, 20);
  assert.equal(s.players[0].score, 20, 'ein Dart pro Aufnahme, 20 Runden, je 1 Punkt');
});

test('Halve It: Treffer auf das Rundenziel zählt, Verfehlen halbiert die Gesamtpunkte', () => {
  let s = createRounds({ game: 'halveit', players: [{ name: 'A' }] });
  s = visit(s, [D(15, 1), MISS, MISS]);           // Ziel 15: 15 Punkte, Treffer
  assert.equal(s.players[0].score, 15);
  s = visit(s, [D(1, 1), MISS, MISS]);            // Ziel 16: verfehlt, 15 → 7
  assert.equal(s.players[0].score, 7);
});

test('Halve It: Bull-Double auf das Bull-Ziel zählt 50', () => {
  let s = createRounds({ game: 'halveit', players: [{ name: 'A' }] });
  s = visit(s, [D(15, 2), MISS, MISS]);           // 30
  s = visit(s, [D(1, 1), MISS, MISS]);           // verfehlt → 15
  s = visit(s, [D(1, 1), MISS, MISS]);           // verfehlt → 7
  s = visit(s, [D(1, 1), MISS, MISS]);           // verfehlt → 3
  s = visit(s, [D(1, 1), MISS, MISS]);           // verfehlt → 1
  s = visit(s, [D(1, 1), MISS, MISS]);           // verfehlt → 0
  s = visit(s, [D(25, 2), MISS, MISS]);           // Bull: 50
  assert.equal(s.players[0].score, 50);
  assert.equal(s.finished, true);
});

test('Shanghai: Single, Double und Triple des Ziels in einer Aufnahme ergeben sofortigen Sieg', () => {
  let s = createRounds({ game: 'shanghai', players: [{ name: 'A' }, { name: 'B' }] });
  s = visit(s, [D(1, 1), D(1, 2), D(1, 3)]);
  assert.equal(s.finished, true);
  assert.equal(s.winner, 0);
});

test('Shanghai: falsches Feld zählt nicht, Ziel wechselt mit der Runde', () => {
  let s = createRounds({ game: 'shanghai', players: [{ name: 'A' }] });
  s = visit(s, [D(5, 3), MISS, MISS]);            // Ziel 1: kein Treffer
  assert.equal(s.players[0].score, 0);
  assert.equal(s.round, 1);
  s = visit(s, [D(2, 3), MISS, MISS]);            // Ziel 2: Triple = 6
  assert.equal(s.players[0].score, 6);
});

test('Ungültige Eingabe wird ohne Änderung abgelehnt', () => {
  const s = createRounds({ game: 'countup', players: [{ name: 'A' }] });
  const before = JSON.stringify(s);
  assert.throws(() => throwRounds(s, D(21, 1)), RangeError);
  assert.throws(() => throwRounds(s, D(25, 3)), RangeError);
  assert.throws(() => throwRounds(s, null), TypeError);
  assert.equal(JSON.stringify(s), before);
});

test('Undo nimmt den letzten Dart zurück', () => {
  let s = createRounds({ game: 'countup', players: [{ name: 'A' }] });
  s = throwRounds(s, D(20, 3));
  s = throwRounds(s, D(20, 3));
  const u = undoRounds(s);
  assert.equal(u.players[0].score, 60);
  assert.equal(u.visitDarts, 1);
  assert.equal(undoRounds(createRounds({ game: 'countup', players: [{ name: 'A' }] })), null);
});

test('Bots: Seed reproduziert, Stufe 10 erreicht mehr Punkte als Stufe 1', () => {
  const total = (level) => {
    let t = 0;
    for (let seed = 1; seed <= 30; seed++) {
      let s = createRounds({ game: 'highscore', players: [{ bot: level }], seed });
      let g = 0;
      while (!s.finished && g++ < 500) s = playBotRoundsVisit(s);
      t += s.players[0].score;
    }
    return t / 30;
  };
  assert.ok(total(10) > total(1));
  const run = () => {
    let s = createRounds({ game: 'halveit', players: [{ bot: 3 }, { bot: 8 }], seed: 4 });
    let g = 0;
    while (!s.finished && g++ < 500) s = playBotRoundsVisit(s);
    return JSON.stringify(s.log);
  };
  assert.equal(run(), run());
});

test('Import: gültig übernommen, manipuliert abgelehnt', () => {
  let s = createRounds({ game: 'shanghai', players: [{ bot: 4 }, { name: 'M' }], seed: 6 });
  s = playBotRoundsVisit(s);
  const ok = JSON.parse(JSON.stringify(exportRounds(s)));
  assert.equal(importRounds(ok).game, 'shanghai');
  const bad = JSON.parse(JSON.stringify(exportRounds(s)));
  bad.players[0].score += 5;
  assert.throws(() => importRounds(bad), /nicht verifiziert/);
  const bad2 = JSON.parse(JSON.stringify(exportRounds(s)));
  bad2.game = 'countup';
  assert.throws(() => importRounds(bad2));
});
