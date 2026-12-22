// AP 01 Stabilisierung: die drei Befunde aus docs/engine-080-diagnosis.json, Aufnahmekorrekturen, Team- und Bot-Validierung,
// Checkout-Plan für alle In- und Out-Regeln.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as Shoot from '../src/engine/modes/shootout170.js';
import * as T from '../src/engine/teams-x01.js';
import { correctVisit } from '../src/engine/entry.js';
import * as E from '../src/engine/index.js';
import { rankedFinishes, setupSuggestion, recommend, openingMultipliers, checkPreferredDoubles } from '../src/engine/checkout-plan.js';
import { isFinish } from '../src/engine/checkout.js';
import { opensWith } from '../src/engine/x01.js';
import { dart, allDarts } from '../src/engine/board.js';

// ---- Befunde ENGINE-080-01 bis -03 ----
test('ENGINE-080-01: Computer-Aufnahme im 170 Shootout hat höchstens drei Darts', () => {
  for (let seed = 100; seed < 130; seed++) {
    let s = Shoot.createShootout({ players: [{ name: 'B', bot: 3 }], slots: 9, seed });
    s = Shoot.playBotShootoutVisit(s);
    assert.ok(s.log.length <= 3, `seed ${seed}: ${s.log.length} Darts`);
  }
});

test('ENGINE-080-02: Team-Import verwirft Computer-Stufe, die nicht zum Spiel passt', () => {
  const t = T.createTeamMatch({ teams: [{ name: 'A', players: ['a'] }, { name: 'B', players: ['b'] }], seed: 123 });
  const snap = T.exportTeamMatch(t);
  snap.teams[0].bot = 5;
  assert.throws(() => T.importTeamMatch(snap), /Computer-Stufe/);
});

test('ENGINE-080-03: Korrektur behält die Ziele unveränderter Aufnahmen', () => {
  const m = E.createMatch({ mode: 501, players: [{ name: 'A' }, { name: 'B' }], seed: 123 });
  for (let i = 0; i < 6; i++) E.throwDart(m, E.dart(20, 1), { num: 20, mult: 3 });
  const c = correctVisit(m, 1, Array(3).fill({ num: 20, mult: 1 }));
  const later = c.log.slice(3);
  assert.ok(later.length > 0);
  assert.ok(later.every((d) => d.aim && d.aim.label === 'T20'), 'alle Ziele bleiben T20');
});

// ---- Aufnahmekorrektur: Zuordnung und Ziele ----
test('AP01: Korrektur verschiebt keine Zuordnung von Würfen zu Spielern', () => {
  const m = E.createMatch({ mode: 501, players: [{ name: 'A' }, { name: 'B' }], seed: 5 });
  E.throwDart(m, dart(20, 1)); E.endVisit(m);          // A
  E.throwDart(m, dart(5, 1)); E.endVisit(m);           // B
  const c = correctVisit(m, 1, [dart(19, 1)]);          // A, korrigiert
  const orig = E.exportMatch(c).log;
  assert.equal(orig[0].player, 0);
  assert.equal(orig[1].player, 1);
  assert.equal(orig[1].hit.num, 5);
});

test('AP01: Korrektur erhält die Ziele aller folgenden menschlichen Aufnahmen', () => {
  const m = E.createMatch({ mode: 501, players: [{ name: 'A' }, { name: 'B' }], seed: 9 });
  E.throwDart(m, dart(20, 1), { num: 20, mult: 1 }); E.endVisit(m);
  E.throwDart(m, dart(19, 3), { num: 19, mult: 3 }); E.endVisit(m);
  const c = correctVisit(m, 1, [dart(1, 1)]);
  assert.equal(c.log.find((d) => d.visit === 2).aim.label, 'T19');
});

test('AP01: Korrektur ist verifizierbar über Speichern und Import', () => {
  const m = E.createMatch({ mode: 501, players: [{ name: 'A' }, { name: 'Bot', bot: 4 }], seed: 12 });
  E.throwDart(m, dart(20, 3)); E.endVisit(m);
  E.playBotVisit(m);
  const c = correctVisit(m, 1, [dart(18, 3)]);
  assert.doesNotThrow(() => E.importMatch(JSON.parse(JSON.stringify(E.exportMatch(c)))));
});

// ---- Team-Import vollständig ----
test('AP01: Team-Import prüft Teamnamen, Stufen und Mitgliedschaft', () => {
  const t = T.createTeamMatch({ teams: [{ name: 'A', players: ['a1', 'a2'] }, { name: 'B', players: ['b'], bot: 3 }], seed: 4 });
  const base = T.exportTeamMatch(t);
  const bad = JSON.parse(JSON.stringify(base));
  bad.teams[1].bot = null;
  assert.throws(() => T.importTeamMatch(bad), /Computer-Stufe/);
  const bad2 = JSON.parse(JSON.stringify(base));
  bad2.teams[0].players = ['a1', 'a1'];
  assert.throws(() => T.importTeamMatch(bad2), /mehreren|eindeutig|Spieler/);
  assert.doesNotThrow(() => T.importTeamMatch(JSON.parse(JSON.stringify(base))));
});

// ---- Checkout-Plan: alle In- und Out-Regeln ----
test('AP01: Checkout-Plan liefert nur gültige Finishes für jede Out-Regel', () => {
  for (const end of ['straight', 'double', 'master']) {
    for (let rem = 2; rem <= 170; rem += 3) {
      for (const f of rankedFinishes(rem, { end, maxDarts: 3 })) {
        const last = f.route.at(-1);
        assert.ok(isFinish(last, end), `${end} ${rem}: ${f.labels.join(' ')}`);
        assert.equal(f.route.reduce((a, d) => a + d.points, 0), rem);
      }
    }
  }
});

test('AP01: In-Regel: Eröffnungsmultiplikatoren stimmen mit opensWith überein', () => {
  for (const start of ['straight', 'double', 'master']) {
    const allowed = openingMultipliers(start);
    for (const d of allDarts()) {
      assert.equal(opensWith(d, start), allowed.includes(d.mult), `${start} ${d.points}x${d.mult}`);
    }
  }
  assert.throws(() => openingMultipliers('falsch'), RangeError);
});

test('AP01: Empfehlung respektiert die Out-Regel (Setup mit Straight, nicht nur Double)', () => {
  const s = setupSuggestion(60, { dartsLeft: 3, end: 'straight' });
  assert.ok(s.length > 0);
  for (const x of s) assert.ok(isFinish(x.finish.route.at(-1), 'straight'));
  const r = recommend(40, { dartsLeft: 1, end: 'master' });
  assert.equal(r.mode, 'finish');
  assert.ok(isFinish(r.best.route.at(-1), 'master'));
});

test('AP01: Bevorzugte Doppel werden geprüft und beeinflussen die Rangfolge', () => {
  assert.throws(() => checkPreferredDoubles([21]), /ungültiges Feld/);
  assert.throws(() => checkPreferredDoubles([16, 16]), /doppelt/);
  assert.throws(() => checkPreferredDoubles('16'), /Liste/);
  assert.doesNotThrow(() => checkPreferredDoubles([25, 16]));
  const plain = rankedFinishes(32, { maxDarts: 1 });
  const pref = rankedFinishes(32, { maxDarts: 1, preferredDoubles: [16] });
  assert.equal(plain.length, 1);
  assert.equal(pref[0].labels.at(-1), 'D16');
});
