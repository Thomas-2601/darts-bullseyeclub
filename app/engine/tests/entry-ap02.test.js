import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  QUICK_TOTALS, achievableTotal, visitCombinations, enterVisitTotal, commitVisit, correctVisit,
  newCheckoutLog, addCheckoutAttempt, checkoutSummary,
} from '../src/engine/entry.js';
import { createMatch, throwDart, endVisit, exportMatch, importMatch, playBotVisit } from '../src/engine/index.js';

const D = (num, mult = 1) => ({ num, mult });
const humans = () => createMatch({ mode: 501, players: [{ name: 'A' }, { name: 'B' }], seed: 7 });

test('AP02: alle Schnellwahlen 26 bis 180 sind mit drei Darts möglich, unmögliche Summen nicht', () => {
  for (const t of QUICK_TOTALS) assert.ok(achievableTotal(t), `${t} muss möglich sein`);
  for (const t of [163, 166, 169, 172, 173, 175, 176, 178, 179]) assert.equal(achievableTotal(t), false, `${t} ist unmöglich`);
  assert.equal(achievableTotal(181), false);
  assert.equal(achievableTotal(-1), false);
  assert.equal(achievableTotal(1.5), false);
});

test('AP02: Vorschläge summieren exakt auf die Eingabe und enthalten keine erfundenen Felder', () => {
  for (const t of QUICK_TOTALS) {
    for (const combo of visitCombinations(t)) {
      assert.equal(combo.length, 3);
      assert.equal(combo.reduce((a, d) => a + d.points, 0), t);
      assert.ok(combo.every((d) => d.label), 'jeder Dart hat ein Label');
    }
  }
  assert.throws(() => visitCombinations(169), RangeError);
});

test('AP02: 180 hat genau einen Vorschlag, T20 dreimal', () => {
  const c = visitCombinations(180);
  assert.equal(c.length, 1);
  assert.deepEqual(c[0].map((d) => d.label), ['T20', 'T20', 'T20']);
});

test('AP02: enterVisitTotal speichert nichts, liefert nur Vorschläge und Restzahl', () => {
  const m = humans();
  const before = JSON.stringify(exportMatch(m));
  const r = enterVisitTotal(m, 60);
  assert.equal(r.remaining, 501);
  assert.ok(r.options.length >= 1);
  assert.equal(JSON.stringify(exportMatch(m)), before, 'nichts gespeichert');
});

test('AP02: commitVisit übernimmt eine gewählte Aufnahme über throwDart und schließt sie', () => {
  const m = humans();
  commitVisit(m, [D(20, 3), D(20, 3), D(20, 3)]);
  assert.equal(m.players[0].remaining, 321);
  assert.equal(m.visitNo, 2);
  assert.equal(exportMatch(m).visits.length, 1);
});

test('AP02: Bust bei commitVisit lässt den Stand unverändert', () => {
  const m = humans();
  commitVisit(m, [D(20, 3), D(20, 3), D(20, 3)]);   // 321
  commitVisit(m, [D(20, 1)]);                        // B
  commitVisit(m, [D(20, 3), D(20, 3), D(20, 3)]);   // A 321 → 141
  commitVisit(m, [D(20, 3), D(20, 3), D(20, 3)]);   // B
  commitVisit(m, [D(20, 3), D(20, 3), D(20, 3)]);   // A 141 → -39 bust
  assert.equal(m.players[0].remaining, 141);
});

test('AP02: commitVisit mit end=true beendet eine Aufnahme mit weniger als drei Darts', () => {
  const m = humans();
  commitVisit(m, [D(5)], { end: true });
  assert.equal(exportMatch(m).visits[0].reason, 'early');
  assert.equal(m.players[0].remaining, 496);
});

test('AP02: commitVisit lehnt ungültige Dart-Anzahl ab', () => {
  const m = humans();
  assert.throws(() => commitVisit(m, []), RangeError);
  assert.throws(() => commitVisit(m, [D(1), D(1), D(1), D(1)]), RangeError);
});

test('AP02: Korrektur einer früheren Aufnahme aktualisiert alle folgenden Stände und bleibt verifizierbar', () => {
  const m = humans();
  commitVisit(m, [D(20, 3), D(20, 3), D(20, 3)]);    // A 180
  commitVisit(m, [D(20, 1)], { end: true });          // B, früh beendet
  const fixed = correctVisit(m, 1, [D(19, 3), D(19, 3), D(19, 3)]); // A 171 statt 180
  assert.equal(fixed.players[0].remaining, 330);
  assert.equal(fixed.players[1].remaining, 481);
  // Der korrigierte Stand muss selbst als Speicherstand bestehen
  assert.doesNotThrow(() => importMatch(JSON.parse(JSON.stringify(exportMatch(fixed)))));
});

test('AP02: Korrektur mit Fehlwurf als Dart bleibt gültig', () => {
  const m = humans();
  commitVisit(m, [D(20, 3), D(20, 3), D(20, 3)]);
  const fixed = correctVisit(m, 1, [D(0, 0), D(0, 0), D(0, 0)]);
  assert.equal(fixed.players[0].remaining, 501);
});

test('AP02/C06: Korrektur in Spielen mit Computer-Gegnern verifiziert den Speicherstand', () => {
  const m = createMatch({ mode: 501, players: [{ name: 'A' }, { name: 'Bot', bot: 4 }], seed: 3 });
  commitVisit(m, [D(20, 3), D(20, 3), D(20, 3)]);   // A, Aufnahme 1
  playBotVisit(m);                                   // Bot, Aufnahme 2 (deterministisch)
  commitVisit(m, [D(19, 3), D(19, 3), D(19, 3)]);   // A, Aufnahme 3
  const fixed = correctVisit(m, 1, [D(18, 3), D(18, 3), D(18, 3)]);
  assert.equal(fixed.players[0].remaining, 501 - 162 - 171, 'A: T18×3 statt T20×3, danach T19×3');
  assert.doesNotThrow(() => importMatch(JSON.parse(JSON.stringify(exportMatch(fixed)))));
  // gleiche Korrektur zweimal ergibt den gleichen Stand
  const again = correctVisit(m, 1, [D(18, 3), D(18, 3), D(18, 3)]);
  assert.equal(JSON.stringify(exportMatch(again)), JSON.stringify(exportMatch(fixed)));
});

test('AP02/C06: Computer-Aufnahmen lassen sich nicht korrigieren', () => {
  const m = createMatch({ mode: 501, players: [{ name: 'A' }, { name: 'Bot', bot: 4 }], seed: 3 });
  commitVisit(m, [D(20, 1)], { end: true });
  playBotVisit(m);
  assert.throws(() => correctVisit(m, 2, [D(1, 1)]), /Computer/);
});

test('AP02: Korrektur mit ungültiger Aufnahmenummer wird abgelehnt', () => {
  const m = humans();
  assert.throws(() => correctVisit(m, 5, [D(20, 1)]), /existiert nicht/);
});

test('AP02: Checkout-Versuche liegen getrennt und beeinflussen den X01-Stand nicht', () => {
  const m = humans();
  const before = JSON.stringify(exportMatch(m));
  let log = newCheckoutLog();
  log = addCheckoutAttempt(log, { remaining: 40, darts: 1, success: true });
  log = addCheckoutAttempt(log, { remaining: 32, darts: 3, success: false });
  assert.equal(JSON.stringify(exportMatch(m)), before);
  assert.deepEqual(checkoutSummary(log), { attempts: 2, successes: 1, rate: 0.5 });
  assert.throws(() => addCheckoutAttempt(log, { remaining: 1, darts: 1, success: true }), RangeError);
  assert.throws(() => addCheckoutAttempt(log, { remaining: 40, darts: 4, success: true }), RangeError);
  assert.throws(() => addCheckoutAttempt(log, { remaining: 40, darts: 1, success: 'ja' }), TypeError);
});
