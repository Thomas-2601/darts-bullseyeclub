import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createCricket, throwCricket, undoCricket, exportCricket, importCricket, playBotCricketVisit, CRICKET_TARGETS,
} from '../src/engine/modes/cricket.js';
import {
  createKiller, throwKiller, undoKiller, exportKiller, importKiller, playBotKillerVisit,
} from '../src/engine/modes/killer.js';

const D = (num, mult = 1) => ({ num, mult });
const MISS = D(0, 0);
const visit = (s, darts) => darts.reduce((st, d) => (st.finished ? st : throwCricket(st, d)), s);
const kvisit = (s, darts) => darts.reduce((st, d) => (st.finished ? st : throwKiller(st, d)), s);
// Darts, die ein Cricket-Ziel in einer Aufnahme schließen (Bull: Double + Single, ein Triple-Bull gibt es nicht)
const close = (t) => (t === 25 ? [D(25, 2), D(25, 1), MISS] : [D(t, 3), MISS, MISS]);

// ---------- Cricket ----------
test('Cricket: Single setzt 1 Mark, Triple setzt 3 Marks, Bull-Double 2 Marks', () => {
  let s = createCricket({ variant: 'standard', players: [{ name: 'A' }, { name: 'B' }] });
  s = throwCricket(s, D(20, 1));
  assert.equal(s.players[0].marks[20], 1);
  s = throwCricket(s, D(20, 3));
  assert.equal(s.players[0].marks[20], 4);
  s = throwCricket(s, D(25, 2));           // dritter Dart: A ist fertig
  assert.equal(s.players[0].marks[25], 2);
  assert.equal(s.turn, 1);
  s = visit(s, [MISS, MISS, MISS]);        // B
  s = throwCricket(s, D(25, 1));           // A, erster Dart der nächsten Aufnahme
  assert.equal(s.players[0].marks[25], 3);
});

test('Cricket: Felder außerhalb der Ziele bringen keine Marks', () => {
  let s = createCricket({ players: [{ name: 'A' }, { name: 'B' }] });
  s = throwCricket(s, D(7, 3));
  assert.equal(s.players[0].score, 0);
  assert.equal(Object.values(s.players[0].marks).reduce((a, b) => a + b, 0), 0);
});

test('Cricket standard: Überschuss-Marks bringen Punkte, wenn ein Gegner offen ist', () => {
  let s = createCricket({ variant: 'standard', players: [{ name: 'A' }, { name: 'B' }] });
  s = visit(s, [D(20, 3), D(20, 3), D(20, 1)]); // A: 3 Marks, dann 3 + 1 Überschuss-Marks = 80
  assert.equal(s.players[0].marks[20], 7);
  assert.equal(s.players[0].score, 80);
  assert.equal(s.players[1].score, 0);
});

test('Cricket tactics: schließender Dart punktet nicht, spätere Marks schon', () => {
  let s = createCricket({ variant: 'tactics', players: [{ name: 'A' }, { name: 'B' }] });
  s = throwCricket(s, D(20, 1));          // 1 Mark
  s = throwCricket(s, D(20, 3));          // schließt mit Überschuss 1 — darf nicht punkten
  assert.equal(s.players[0].score, 0);
  s = throwCricket(s, D(20, 1));          // nach dem Schließen: 1 Punkt-Mark = 20
  assert.equal(s.players[0].score, 20);
});

test('Cricket standard: schließender Dart mit Überschuss punktet', () => {
  let s = createCricket({ variant: 'standard', players: [{ name: 'A' }, { name: 'B' }] });
  s = throwCricket(s, D(20, 1));
  s = throwCricket(s, D(20, 3));          // Überschuss 1 = 20
  assert.equal(s.players[0].score, 20);
});

test('Cricket cut-throat: Punkte gehen an offene Gegner, niedrigster Stand gewinnt', () => {
  let s = createCricket({ variant: 'cutthroat', players: [{ name: 'A' }, { name: 'B' }] });
  s = visit(s, [D(20, 3), D(20, 3), D(20, 1)]);
  assert.equal(s.players[0].score, 0, 'Werfer bekommt nichts');
  assert.equal(s.players[1].score, 80, 'offener Gegner bekommt die Punkte');
});

test('Cricket no score: keine Punkte, nur Schließen', () => {
  let s = createCricket({ variant: 'noscore', players: [{ name: 'A' }, { name: 'B' }] });
  s = visit(s, [D(20, 3), D(20, 3), D(20, 1)]);
  assert.equal(s.players[0].score, 0);
  assert.equal(s.players[1].score, 0);
});

test('Cricket no score: wer zuerst alle Ziele schließt, gewinnt', () => {
  let s = createCricket({ variant: 'noscore', players: [{ name: 'A' }, { name: 'B' }] });
  for (const t of CRICKET_TARGETS) {
    s = visit(s, close(t));              // A
    if (s.finished) break;
    s = visit(s, [MISS, MISS, MISS]);    // B
  }
  assert.equal(s.finished, true);
  assert.equal(s.winner, 0);
});

test('Cricket standard: wer alle Ziele schließt, aber nicht vorne liegt, gewinnt nicht sofort', () => {
  let s = createCricket({ variant: 'standard', players: [{ name: 'A' }, { name: 'B' }] });
  s = visit(s, [MISS, MISS, MISS]);                 // A
  s = visit(s, [D(20, 1), D(20, 3), D(20, 3)]);     // B: 7 Marks auf 20, 4 Überschuss = 80 Punkte
  assert.equal(s.players[1].score, 80);
  for (const t of [15, 16, 17, 18, 19, 25]) {
    s = visit(s, close(t));                         // A schließt nach und nach
    s = visit(s, [MISS, MISS, MISS]);               // B
  }
  assert.equal(s.players[0].marks[20], 0, 'A hat 20 nicht geschlossen');
  assert.equal(s.finished, false);
});

test('Cricket: ungültige Eingabe wird ohne Änderung abgelehnt', () => {
  const s = createCricket({ players: [{ name: 'A' }, { name: 'B' }] });
  const before = JSON.stringify(s);
  assert.throws(() => throwCricket(s, D(21, 1)), RangeError);
  assert.throws(() => throwCricket(s, D(25, 3)), RangeError);
  assert.throws(() => throwCricket(s, null), TypeError);
  assert.equal(JSON.stringify(s), before);
});

test('Cricket: Aufnahmen wechseln nach 3 Darts; Undo nimmt den letzten Dart zurück', () => {
  let s = createCricket({ players: [{ name: 'A' }, { name: 'B' }] });
  s = visit(s, [D(20, 1), D(19, 1), D(18, 1)]);
  assert.equal(s.turn, 1);
  const u = undoCricket(s);
  assert.equal(u.turn, 0);
  assert.equal(u.visitDarts, 2);
  assert.equal(u.players[0].marks[18], 0);
});

test('Cricket Bots: gleicher Seed, gleicher Verlauf; höhere Stufe schließt schneller', () => {
  const darts = (level) => {
    let t = 0;
    for (let seed = 1; seed <= 40; seed++) {
      let s = createCricket({ variant: 'noscore', players: [{ bot: level }], seed });
      let g = 0;
      while (!s.finished && g++ < 5000) s = playBotCricketVisit(s);
      t += s.log.length;
    }
    return t / 40;
  };
  assert.ok(darts(10) < darts(1), `Stufe 10 (${darts(10)}) vs Stufe 1 (${darts(1)})`);
  const run = () => {
    let s = createCricket({ variant: 'standard', players: [{ bot: 3 }, { bot: 6 }], seed: 42 });
    let g = 0;
    while (!s.finished && g++ < 5000) s = playBotCricketVisit(s);
    return JSON.stringify(s.log);
  };
  assert.equal(run(), run());
});

test('Cricket Import: gültig übernommen, manipuliert abgelehnt', () => {
  let s = createCricket({ variant: 'standard', players: [{ bot: 5 }, { name: 'M' }], seed: 3 });
  s = playBotCricketVisit(s);
  const ok = JSON.parse(JSON.stringify(exportCricket(s)));
  assert.equal(importCricket(ok).variant, 'standard');
  const bad = JSON.parse(JSON.stringify(exportCricket(s)));
  bad.log[0].mult = bad.log[0].mult === 3 ? 1 : 3;
  bad.players[0].score += 1;
  assert.throws(() => importCricket(bad), /nicht verifiziert/);
  const wrong = JSON.parse(JSON.stringify(exportCricket(s)));
  wrong.format = 9;
  assert.throws(() => importCricket(wrong), /Format/);
});

// ---------- Killer ----------
test('Killer: jeder Spieler bekommt ein eindeutiges Feld 1–20, reproduzierbar je Seed', () => {
  const a = createKiller({ players: [{ name: 'A' }, { name: 'B' }, { name: 'C' }], seed: 5 });
  const nums = a.players.map(p => p.number);
  assert.equal(new Set(nums).size, 3);
  assert.ok(nums.every(n => n >= 1 && n <= 20));
  const b = createKiller({ players: [{ name: 'A' }, { name: 'B' }, { name: 'C' }], seed: 5 });
  assert.deepEqual(nums, b.players.map(p => p.number));
});

test('Killer: eigenes Doppel macht Killer, Single nicht', () => {
  let s = createKiller({ players: [{ name: 'A' }, { name: 'B' }], seed: 9 });
  const n = s.players[0].number;
  s = kvisit(s, [D(n, 1), MISS, MISS]);
  assert.equal(s.players[0].killer, false);
  s = kvisit(s, [MISS, MISS, MISS]);      // B
  s = kvisit(s, [D(n, 2), MISS, MISS]);
  assert.equal(s.players[0].killer, true);
});

test('Killer: Killer kostet dem Gegner ein Leben über dessen Doppel, eigenes Doppel passiert nichts', () => {
  let s = createKiller({ players: [{ name: 'A' }, { name: 'B' }], seed: 9 });
  const own = s.players[0].number;
  const opp = s.players[1].number;
  s = kvisit(s, [D(own, 2), MISS, MISS]); // A ist Killer, B ist dran
  s = kvisit(s, [MISS, MISS, MISS]);      // B verfehlt, A ist wieder dran
  s = kvisit(s, [D(own, 2), D(opp, 2), MISS]); // A trifft sein eigenes Doppel (ohne Wirkung) und das Doppel von B
  assert.equal(s.players[1].lives, 4);
  assert.equal(s.players[0].lives, 5);
});

test('Killer: Single und Triple auf fremde Felder kosten kein Leben', () => {
  let s = createKiller({ players: [{ name: 'A' }, { name: 'B' }], seed: 9 });
  const own = s.players[0].number, opp = s.players[1].number;
  s = kvisit(s, [D(own, 2), MISS, MISS]);
  s = kvisit(s, [MISS, MISS, MISS]);
  s = kvisit(s, [D(opp, 1), D(opp, 3), MISS]);
  assert.equal(s.players[1].lives, 5);
});

test('Killer: bei 0 Leben scheidet ein Spieler aus, der letzte gewinnt', () => {
  let s = createKiller({ players: [{ name: 'A' }, { name: 'B' }], seed: 9 });
  const own = s.players[0].number, opp = s.players[1].number;
  s = kvisit(s, [D(own, 2), MISS, MISS]);
  let guard = 0;
  while (!s.finished && guard++ < 100) {
    s = s.players[s.turn].killer ? kvisit(s, [D(opp, 2), MISS, MISS]) : kvisit(s, [MISS, MISS, MISS]);
  }
  assert.equal(s.finished, true);
  assert.equal(s.winner, 0);
  assert.equal(s.players[1].lives, 0);
});

test('Killer: ungültige Eingabe wird ohne Änderung abgelehnt', () => {
  const s = createKiller({ players: [{ name: 'A' }, { name: 'B' }], seed: 1 });
  const before = JSON.stringify(s);
  assert.throws(() => throwKiller(s, D(0, 2)), RangeError);
  assert.throws(() => throwKiller(s, D(25, 3)), RangeError);
  assert.equal(JSON.stringify(s), before);
});

test('Killer: Undo nimmt den letzten Dart zurück', () => {
  let s = createKiller({ players: [{ name: 'A' }, { name: 'B' }], seed: 9 });
  const own = s.players[0].number;
  s = throwKiller(s, D(own, 2));
  assert.equal(s.players[0].killer, true);
  const u = undoKiller(s);
  assert.equal(u.players[0].killer, false);
  assert.equal(undoKiller(u), null);
});

test('Killer Bots: Seed reproduziert; Bots beenden das Spiel', () => {
  const run = () => {
    let s = createKiller({ players: [{ bot: 4 }, { bot: 4 }, { bot: 7 }], seed: 77 });
    let g = 0;
    while (!s.finished && g++ < 10000) s = playBotKillerVisit(s);
    return { log: JSON.stringify(s.log), winner: s.winner, finished: s.finished };
  };
  const a = run();
  assert.equal(a.finished, true);
  assert.equal(JSON.stringify(a), JSON.stringify(run()));
});

test('Killer Import: gültig übernommen, manipuliert abgelehnt', () => {
  let s = createKiller({ players: [{ bot: 4 }, { name: 'M' }], seed: 2 });
  s = playBotKillerVisit(s);
  const ok = JSON.parse(JSON.stringify(exportKiller(s)));
  assert.equal(importKiller(ok).game, 'killer');
  const bad = JSON.parse(JSON.stringify(exportKiller(s)));
  bad.players[1].lives = 3;
  assert.throws(() => importKiller(bad), /nicht verifiziert/);
  const badNum = JSON.parse(JSON.stringify(exportKiller(s)));
  badNum.players[0].number = (badNum.players[0].number % 20) + 1;
  assert.throws(() => importKiller(badNum), /nicht verifiziert/);
});
