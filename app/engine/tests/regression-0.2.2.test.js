// Regressionstests 0.2.2: verifizierter Import, Undo-Snapshots, ganze Aufnahmen, Speicherbedarf.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  dart, createMatch, throwDart, endVisit, undo, undoVisit, exportMatch, exportJSON, importMatch, importJSON, toRecord,
  playBotVisit, createBob, bobThrow, exportBob, importBob, currentIndex, outs,
} from '../src/engine/index.js';

const T = (n) => dart(n, 3);
const D = (n) => dart(n, 2);
const S = (n) => dart(n, 1);
const MISS = dart(0);

function humanMatch(extra = {}) {
  const m = createMatch({ mode: 501, players: [{ name: 'Thomas' }, { name: 'Gast' }], seed: 9, keepHistory: true, ...extra });
  return m;
}
function botMatch(seed = 21, level = 5) {
  return createMatch({ mode: 501, players: [{ name: 'A', bot: level }, { name: 'B', bot: level }], seed, keepHistory: true });
}
function clone(x) { return JSON.parse(JSON.stringify(x)); }
function expectReject(fn, pattern) {
  let err = null;
  try { fn(); } catch (e) { err = e; }
  assert.ok(err, 'Import hätte abgelehnt werden müssen');
  if (pattern) assert.match(err.message, pattern);
}

// ---------- Import X01: Schema ----------
test('Import X01: order außerhalb der Spielerliste wird abgelehnt', () => {
  const d = clone(exportMatch(humanMatch()));
  d.order = [8, 9];
  expectReject(() => importMatch(d));
});
test('Import X01: Computerstufe 99 wird abgelehnt', () => {
  const d = clone(exportMatch(humanMatch()));
  d.players[0].bot = 99;
  expectReject(() => importMatch(d));
});
test('Import X01: ungültige Undo-Snapshots werden abgelehnt', () => {
  const d = clone(exportMatch(humanMatch()));
  d.history = [{}];
  expectReject(() => importMatch(d));
});
test('Import X01: unbekannte Zusatzfelder werden abgelehnt', () => {
  const d = clone(exportMatch(humanMatch()));
  d.evil = true;
  expectReject(() => importMatch(d), /unbekanntes Feld/);
  const e = clone(exportMatch(humanMatch()));
  e.players[0].admin = 1;
  expectReject(() => importMatch(e), /unbekanntes Feld/);
});
test('Import X01: Spielerindex, Startspieler, Zug und Anwurf außerhalb der Grenzen', () => {
  const base = exportMatch(humanMatch());
  const a = clone(base); a.players[1].index = 0; expectReject(() => importMatch(a));
  const b = clone(base); b.starter = 2; expectReject(() => importMatch(b));
  const c = clone(base); c.turn = 5; expectReject(() => importMatch(c));
  const e = clone(base); e.order = [0, 0]; expectReject(() => importMatch(e));
});
test('Import X01: Rest über dem Modus wird abgelehnt', () => {
  const d = clone(exportMatch(humanMatch()));
  d.players[0].remaining = 9999;
  expectReject(() => importMatch(d));
});
test('Import X01: Gewinner im laufenden Spiel wird abgelehnt', () => {
  const d = clone(exportMatch(humanMatch()));
  d.winner = 0;
  expectReject(() => importMatch(d));
});
test('Import X01: Formatfehler (bestOf gerade) wird abgelehnt', () => {
  const d = clone(exportMatch(humanMatch()));
  d.config.legs = { type: 'bestOf', n: 4 };
  expectReject(() => importMatch(d));
});
test('Import X01: altes Format 2 wird mit Begründung abgelehnt', () => {
  const d = clone(exportMatch(humanMatch()));
  d.version = 2;
  delete d.initRng;
  expectReject(() => importMatch(d), /Format 2/);
});
test('Import X01: kein gültiges JSON wird abgelehnt', () => {
  assert.throws(() => importJSON('{kaputt'), SyntaxError);
});

// ---------- Import X01: Replay ----------
test('Import X01: veränderter Rest wird durch Replay erkannt', () => {
  const m = humanMatch();
  throwDart(m, T(20));
  const d = clone(exportMatch(m));
  d.players[0].remaining = 441 + 10;
  d.log[0].remainingAfter = 451;
  expectReject(() => importMatch(d), /nicht verifiziert/);
});
test('Import X01: verändertes Dart-Ergebnis wird erkannt', () => {
  const m = humanMatch();
  throwDart(m, T(20));
  const d = clone(exportMatch(m));
  d.log[0].hit = { num: 19, mult: 3, label: 'T19', points: 57 };
  expectReject(() => importMatch(d), /nicht verifiziert/);
});
test('Import X01: fremder Legsieg wird erkannt', () => {
  const m = humanMatch({ mode: 101, start: 'straight', end: 'double', legs: { type: 'firstTo', n: 2 } });
  throwDart(m, T(20)); throwDart(m, T(13)); throwDart(m, D(1)); // Checkout Spieler 0
  assert.equal(m.players[0].legsWon, 1);
  const d = clone(exportMatch(m));
  d.players[0].legsWon = 0;
  expectReject(() => importMatch(d), /nicht verifiziert/);
});
test('Import X01: manipulierter Computerdart wird erkannt', () => {
  const m = botMatch();
  playBotVisit(m);
  const d = clone(exportMatch(m));
  const idx = d.log.findIndex((r) => r.rngBefore !== null);
  d.log[idx].hit = { num: 20, mult: 1, label: 'S20', points: 20 };
  expectReject(() => importMatch(d), /nicht reproduzierbar|nicht verifiziert/);
});
test('Import X01: fehlender Zufallszustand beim Computer wird erkannt', () => {
  const m = botMatch();
  playBotVisit(m);
  const d = clone(exportMatch(m));
  const idx = d.log.findIndex((r) => r.rngBefore !== null);
  d.log[idx].rngBefore = null;
  expectReject(() => importMatch(d));
});
test('Import X01: manipulierter Zufallszustand wird erkannt', () => {
  const m = botMatch();
  playBotVisit(m);
  const d = clone(exportMatch(m));
  d.rng.state = (d.rng.state + 1) >>> 0;
  expectReject(() => importMatch(d), /rng/);
});
test('Import X01: manipulierter Startzustand wird erkannt, wenn er die Anwurfreihenfolge bestimmt', () => {
  // Zufällige Anwurfreihenfolge: der Startzustand entscheidet, wer beginnt. Ein Tausch muss auffallen.
  let rejected = 0;
  for (let k = 1; k <= 12; k++) {
    const m = createMatch({ mode: 501, players: [{ name: 'A' }, { name: 'B' }], starter: { policy: 'random' }, seed: 1000 + k, keepHistory: true });
    throwDart(m, T(20));
    const d = clone(exportMatch(m));
    d.initRng.state = (d.initRng.state + 1) >>> 0;
    try { importMatch(d); } catch { rejected++; }
  }
  assert.ok(rejected >= 6, `nur ${rejected} von 12 Manipulationen erkannt`);
});
test('Import X01: gelöschter Verlaufseintrag wird erkannt', () => {
  const m = humanMatch();
  throwDart(m, T(20)); throwDart(m, S(5));
  const d = clone(exportMatch(m));
  d.history.pop();
  expectReject(() => importMatch(d), /Undo-Verlauf/);
});

// ---------- Import X01: gültige Stände ----------
test('Import X01: gültiger Stand wird unverändert übernommen (Mensch)', () => {
  const m = humanMatch();
  throwDart(m, T(20)); throwDart(m, MISS); endVisit(m);
  const back = importJSON(exportJSON(m));
  assert.equal(JSON.stringify(back.log), JSON.stringify(exportMatch(m).log));
  assert.equal(JSON.stringify(back.players), JSON.stringify(m.players));
});
test('Import X01: gültiger Stand mit Computer wird übernommen und setzt fort', () => {
  const m = botMatch(44);
  for (let i = 0; i < 4; i++) playBotVisit(m);
  const back = importJSON(exportJSON(m));
  playBotVisit(m); playBotVisit(back);
  assert.equal(JSON.stringify(back.log), JSON.stringify(m.log));
});
test('Import X01: nach Import funktioniert Undo mit den geprüften Snapshots', () => {
  const m = humanMatch();
  throwDart(m, T(20)); throwDart(m, T(20));
  const back = importJSON(exportJSON(m));
  assert.equal(undo(back), true);
  assert.equal(back.players[0].remaining, 441);
  assert.equal(back.log.length, 1);
});

// ---------- Undo: Snapshots und ganze Aufnahmen ----------
test('Undo: Einzeldart-Undo bleibt erhalten', () => {
  const m = humanMatch();
  throwDart(m, T(20));
  assert.equal(undo(m), true);
  assert.equal(m.players[0].remaining, 501);
  assert.equal(m.log.length, 0);
});
test('Undo: ganze Computeraufnahme wird zurückgenommen, inkl. Zufallszustand', () => {
  const m = botMatch(77);
  const before = JSON.stringify(exportMatch(m).players) + JSON.stringify(exportMatch(m).rng);
  playBotVisit(m);
  assert.equal(undoVisit(m), true);
  assert.equal(JSON.stringify(exportMatch(m).players) + JSON.stringify(exportMatch(m).rng), before);
  assert.equal(m.log.length, 0);
  const again = playBotVisit(m).map((r) => r.hit.label);
  const fresh = botMatch(77);
  assert.deepEqual(again, playBotVisit(fresh).map((r) => r.hit.label));
});
test('Undo Aufnahme: laufende Aufnahme wird bis zum Anfang zurückgesetzt', () => {
  const m = humanMatch();
  throwDart(m, T(20)); throwDart(m, T(19));
  assert.equal(undoVisit(m), true);
  assert.equal(m.visitDarts, 0);
  assert.equal(m.players[0].remaining, 501);
  assert.equal(currentIndex(m), 0);
});
test('Undo Aufnahme: nach vorzeitigem Ende wird die ganze Aufnahme zurückgenommen', () => {
  const m = humanMatch();
  throwDart(m, T(20)); endVisit(m);
  assert.equal(currentIndex(m), 1);
  assert.equal(undoVisit(m), true);
  assert.equal(currentIndex(m), 0);
  assert.equal(m.visits.length, 0);
  assert.equal(m.players[0].remaining, 501);
});
test('Undo Aufnahme: Bust-Aufnahme wird vollständig zurückgenommen', () => {
  const m = humanMatch({ mode: 101, start: 'straight', end: 'double' });
  throwDart(m, T(20)); throwDart(m, S(20)); throwDart(m, S(20)); // Bust, Visit 1
  assert.equal(m.log.filter((r) => r.voided).length, 3);
  assert.equal(undoVisit(m), true);
  assert.equal(m.log.filter((r) => r.voided).length, 0);
  assert.equal(m.visits.length, 0);
  assert.equal(m.players[0].remaining, 101);
});
test('Undo Aufnahme: Leg-Ende wird rückgängig gemacht', () => {
  const m = humanMatch({ mode: 101, start: 'straight', end: 'double', legs: { type: 'firstTo', n: 2 } });
  throwDart(m, T(20)); throwDart(m, T(13)); throwDart(m, D(1)); // Leg-Checkout Spieler 0
  assert.equal(m.legNo, 2);
  assert.equal(undoVisit(m), true);
  assert.equal(m.legNo, 1);
  assert.equal(m.legResults.length, 0);
  assert.equal(m.players[0].legsWon, 0);
  assert.equal(m.players[0].remaining, 101);
  assert.equal(currentIndex(m), 0);
});
test('Undo Aufnahme: ohne Verlauf gibt es nichts zurückzunehmen', () => {
  const m = createMatch({ mode: 501, keepHistory: false });
  throwDart(m, T(20));
  assert.equal(undoVisit(m), false);
  assert.equal(m.log.length, 1);
});
test('Undo Aufnahme: nach Import bleibt die Aufnahme zurücknehmbar', () => {
  const m = botMatch(3);
  playBotVisit(m); playBotVisit(m);
  const back = importJSON(exportJSON(m));
  assert.equal(undoVisit(back), true);
  assert.equal(back.visitNo, m.visitNo - 1);
});

// ---------- Speicherbedarf ----------
test('Speicher 6: Undo-Snapshots wachsen linear, nicht quadratisch', () => {
  const size = (n) => {
    const m = createMatch({ mode: 501, players: [{ bot: 2 }, { bot: 2 }], seed: 5, keepHistory: true });
    while (m.log.length < n && !m.finished) playBotVisit(m);
    return JSON.stringify(m.history).length / m.history.length;
  };
  const small = size(150);
  const big = size(600);
  assert.ok(big < small * 1.5, `Eintragsgröße wächst: ${small.toFixed(0)} → ${big.toFixed(0)} Zeichen`);
  assert.ok(big < 2000, `Eintrag zu groß: ${big.toFixed(0)} Zeichen`);
});
test('Speicher 6: Snapshot-Anzahl entspricht den Aktionen (Darts und Aufnahmeende)', () => {
  const m = humanMatch();
  throwDart(m, T(20)); throwDart(m, T(20)); endVisit(m); // 2 Darts + vorzeitiges Ende
  assert.equal(m.history.length, 3);
});

// ---------- Cache-Grenze ----------
test('Cache: Wege oberhalb 180 werden nicht gesucht', () => {
  assert.equal(outs(181, 'straight', 3).length, 0);
  assert.ok(outs(180, 'straight', 3).length > 0);
});

// ---------- Bob: verifizierter Import ----------
test('Bob Import: gültiger Stand wird übernommen', () => {
  const b = createBob(['A', 'B']);
  for (let i = 0; i < 3; i++) bobThrow(b, dart(1, 2));
  const back = importBob(JSON.parse(JSON.stringify(exportBob(b))));
  assert.equal(JSON.stringify(back.players), JSON.stringify(b.players));
});
test('Bob Import: ungültiger Score wird abgelehnt', () => {
  const b = createBob(['Solo']);
  b.players[0].score = 'invalid';
  assert.throws(() => importBob(JSON.parse(JSON.stringify(b))));
});
test('Bob Import: manipulierter Score wird durch Replay erkannt', () => {
  const b = createBob(['Solo']);
  bobThrow(b, dart(1, 2));
  const d = JSON.parse(JSON.stringify(b));
  d.players[0].score += 2;
  assert.throws(() => importBob(d), /nicht verifiziert/);
});
test('Bob Import: manipulierter Verlauf wird erkannt', () => {
  const b = createBob(['Solo']);
  bobThrow(b, dart(1, 2)); bobThrow(b, dart(0));
  const d = JSON.parse(JSON.stringify(b));
  d.log[0].hit = { num: 0, mult: 0, label: 'Fehl' };
  assert.throws(() => importBob(d), /nicht verifiziert/);
});
test('Bob Import: Ausgeschieden mit Stand ≥ 0 wird abgelehnt', () => {
  const b = createBob(['A']);
  const d = JSON.parse(JSON.stringify(b));
  d.players[0].alive = false;
  assert.throws(() => importBob(d));
});
test('Bob Import: unbekanntes Feld wird abgelehnt', () => {
  const d = JSON.parse(JSON.stringify(createBob(['A'])));
  d.extra = 1;
  assert.throws(() => importBob(d), /unbekanntes Feld/);
});
test('Bob Import: Ziel außerhalb 1–25 wird abgelehnt', () => {
  const d = JSON.parse(JSON.stringify(createBob(['A'])));
  d.targetIdx = 99;
  assert.throws(() => importBob(d));
});

test('Protokoll bleibt Version 2 ohne Zusatzfelder (Adapter-Punkteprüfung)', () => {
  const m = humanMatch({ mode: 101, start: 'straight', end: 'double' });
  throwDart(m, T(20)); throwDart(m, T(20)); throwDart(m, T(20));
  const r = toRecord(m);
  assert.equal(r.version, 2);
  assert.equal(r.initRng, undefined);
  assert.equal(r.history, undefined);
  for (const d of r.log) assert.equal(Object.prototype.hasOwnProperty.call(d, 'rngBefore'), false);
  assert.equal(exportMatch(m).version, 3);
});
