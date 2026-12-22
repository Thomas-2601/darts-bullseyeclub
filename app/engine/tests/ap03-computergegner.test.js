// Tests für Computergegner 2.0 (C01–C03) und die Versionierung (C06).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, currentPlayer, throwDart, endVisit, exportMatch, currentIndex } from '../src/engine/x01.js';
import { playBotMatch, playBotVisit } from '../src/engine/bot.js';
import { importMatch } from '../src/engine/import.js';
import { accuracyV2, throwV2, chooseAimV2, levelParamsV2, TYPE_TACTICS, CALIBRATION_V2, FIELD_RANGE } from '../src/engine/bot2.js';
import { adaptLevel, nearestLevel, levelMidpoint, MIN_VISITS } from '../src/engine/adaptive.js';
import { throwDelayMs } from '../src/engine/tuning.js';
import { dart, MISS } from '../src/engine/board.js';
import { outs } from '../src/engine/checkout.js';
import { nextRandom } from '../src/engine/rng.js';

const p = (bot, type = 'balanced', form = 1) => ({ bot, type, form });

test('C01: Zehn Stufen, Trefferquote steigt mit der Stufe auf jedem Feldtyp', () => {
  for (const aim of [dart(20, 1), dart(20, 2), dart(20, 3), dart(25, 2)]) {
    let prev = -1;
    for (let l = 1; l <= 10; l++) {
      const a = accuracyV2(p(l), aim);
      assert.ok(a > prev, `Stufe ${l} Feld ${aim.num}x${aim.mult}`);
      prev = a;
    }
  }
});

test('C01: Feldfaktoren liegen im Kalibrierbereich, Trefferquote bleibt in 0,02–0,95', () => {
  for (let l = 1; l <= 10; l++) {
    for (const aim of [dart(1, 1), dart(20, 2), dart(20, 3), dart(25, 1), dart(25, 2)]) {
      const a = accuracyV2(p(l), aim);
      assert.ok(a >= 0.02 && a <= 0.95, `${l} ${JSON.stringify(aim)} = ${a}`);
    }
  }
  assert.deepEqual(FIELD_RANGE.triple, [0.5, 0.6]);
  assert.equal(CALIBRATION_V2.base0, 0.1);
});

test('C01: Spielertypen unterscheiden sich in Triple- und Doppelquote', () => {
  const trip = dart(20, 3), dbl = dart(20, 2);
  assert.ok(accuracyV2(p(6, 'scorer'), trip) > accuracyV2(p(6, 'doubles'), trip), 'scorer trifft mehr Triples');
  assert.ok(accuracyV2(p(6, 'doubles'), dbl) > accuracyV2(p(6, 'scorer'), dbl), 'doubles trifft mehr Doppel');
  assert.notDeepEqual(TYPE_TACTICS.balanced.preferDouble, TYPE_TACTICS.doubles.preferDouble);
});

test('C01: Fehlwürfe landen auf Nachbarn oder außerhalb; Nachbarn nur als Single', () => {
  let neighbourSingles = 0, misses = 0, hits = 0;
  let rng = { algo: 'mulberry32', state: 42 };
  for (let i = 0; i < 4000; i++) {
    const r = throwV2(rng, p(1), dart(20, 3));
    rng = r.rng;
    if (r.dart.num === 20 && r.dart.mult === 3) hits++;
    else if (r.dart.points === 0) misses++;
    else if (r.dart.mult === 1 && [1, 5].includes(r.dart.num)) neighbourSingles++;
    else if (r.dart.mult === 1 && r.dart.num === 20) neighbourSingles++;
  }
  assert.ok(hits > 0 && misses > 0 && neighbourSingles > 0);
  assert.ok(misses + neighbourSingles + hits === 4000);
});

test('C01: Jeder Wurf verbraucht genau vier Zufallszahlen (Reproduzierbarkeit)', () => {
  const start = { algo: 'mulberry32', state: 7 };
  const { rng: after } = throwV2(start, p(5), dart(20, 1));
  const manual = { algo: 'mulberry32', state: 7 };
  for (let k = 0; k < 4; k++) nextRandom(manual);
  assert.equal(after.state, manual.state);
});

test('C01: Tagesform liegt in 0,82–1,18 und ist bei konstant 1', () => {
  // Der Bereich wird über assignFormsV2 aus dem Match gezogen; hier nur die Grenzen über Matches geprüft.
  for (let s = 1; s <= 30; s++) {
    const m = createMatch({ mode: 501, players: [{ name: 'M' }, { name: 'B', bot: 4, type: 'streaky' }], seed: s, botVersion: 2 });
    const f = m.players[1].form;
    assert.ok(f >= 0.82 && f <= 1.18, `form ${f}`);
    assert.equal(m.players[0].form, 1);
  }
});

test('C01: Wurfdauer sinkt mit der Stufe und hängt vom Spielertyp ab', () => {
  assert.ok(throwDelayMs(1) > throwDelayMs(10));
  assert.ok(throwDelayMs(5, 'streaky') > throwDelayMs(5, 'scorer'));
});

test('C02: Finish mit einem Dart: Ziel ist das Doppel des Restes', () => {
  // Rest 32 mit einem Dart: D16 ist die einzige Lösung, Erwartungswert muss sie wählen.
  const aim = chooseAimV2({ remaining: 32, opened: true, start: 'straight', end: 'double' }, 1, p(10));
  assert.deepEqual([aim.num, aim.mult], [16, 2]);
});

test('C02: Finish mit drei Darts: Ziel bleibt machbar und führt zu einem Weg', () => {
  for (const rem of [40, 60, 81, 100, 132, 170]) {
    const aim = chooseAimV2({ remaining: rem, opened: true, start: 'straight', end: 'double' }, 3, p(8));
    assert.ok(aim && aim.num >= 0 && aim.num <= 25, `rem ${rem}`);
  }
});

test('C02: Bogey-Rest 169 (bei Double-Out nicht auszuchecken) führt nicht zu Bust-Zielen mit Finish-Anspruch', () => {
  // Für Rest 169 gibt es keinen Ausgang mit 2 Darts; der Bot wählt trotzdem ein gültiges Ziel.
  assert.equal(outs(169, 'double', 3).length, 0);
  const aim = chooseAimV2({ remaining: 169, opened: true, start: 'straight', end: 'double' }, 3, p(10));
  assert.ok(aim);
});

test('C02: Straight-Out: Rest 2 ist mit einem Dart über Single 2 ausgechecked', () => {
  const aim = chooseAimV2({ remaining: 2, opened: true, start: 'straight', end: 'straight' }, 1, p(10));
  assert.deepEqual([aim.num, aim.mult], [2, 1]);
});

test('C02: Master-Out wird im Match ohne Fehler gespielt', () => {
  const m = createMatch({ mode: 301, end: 'master', players: [{ name: 'A', bot: 7, type: 'balanced' }, { name: 'B', bot: 9, type: 'scorer' }], seed: 21, botVersion: 2 });
  assert.equal(playBotMatch(m, 5000), true);
  assert.ok(m.finished && m.winner !== null);
});

test('C03: Keine Anpassung ohne Mindestdaten', () => {
  const r = adaptLevel({ current: 5, history: [{ average: 90, visits: 10, botLevel: 5 }] });
  assert.equal(r.changed, false);
  assert.match(r.reason, /zu wenige Daten/);
});

test('C03: Anpassung um höchstens eine Stufe, nur nach Matches', () => {
  const history = [0, 1, 2, 3].map(() => ({ average: 110, visits: MIN_VISITS, botLevel: 5 }));
  const up = adaptLevel({ current: 5, history });
  assert.equal(up.level, 6);
  assert.equal(up.changed, true);
  const blocked = adaptLevel({ current: 5, history, matchInProgress: true });
  assert.equal(blocked.changed, false);
});

test('C03: Totband verhindert Wechsel bei nahen Werten', () => {
  const mid = levelMidpoint(5);
  const history = [0, 1, 2].map(() => ({ average: mid + 2, visits: MIN_VISITS, botLevel: 5 }));
  assert.equal(adaptLevel({ current: 5, history }).changed, false);
});

test('C03: Manuelle Stärke ruht die Automatik', () => {
  const history = [0, 1, 2].map(() => ({ average: 120, visits: MIN_VISITS, botLevel: 2 }));
  const r = adaptLevel({ current: 2, history, manual: true });
  assert.equal(r.changed, false);
  assert.equal(r.manual, true);
});

test('C03: Eingaben werden geprüft; nächste Stufe passt zur Zielmitte', () => {
  assert.throws(() => adaptLevel({ current: 11, history: [] }), /Stufe/);
  assert.throws(() => adaptLevel({ current: 3, history: [{ average: -1, visits: 5 }] }), /average/);
  assert.equal(nearestLevel(levelMidpoint(7)), 7);
});

test('C06: v1-Matches ohne botVersion tragen kein Versionsfeld und bleiben bei bot.js', () => {
  const m = createMatch({ mode: 501, players: [{ name: 'A', bot: 6 }, { name: 'B', bot: 6 }], seed: 3 });
  assert.equal(m.config.botVersion, undefined);
  assert.equal(Object.keys(m.config).includes('botVersion'), false);
  assert.equal(Object.keys(m.players[0]).includes('type'), false);
  playBotMatch(m, 5000);
  importMatch(JSON.parse(JSON.stringify(exportMatch(m))));
});

test('C06: v2-Match lässt sich speichern, importieren und verifizieren', () => {
  const m = createMatch({ mode: 501, players: [{ name: 'Mensch' }, { name: 'C', bot: 6, type: 'scorer' }], seed: 11, botVersion: 2 });
  let guard = 0;
  while (!m.finished && guard++ < 3000) {
    if (currentPlayer(m).bot) playBotVisit(m);
    else { throwDart(m, { num: 20, mult: 1 }); if (m.visitDarts === 3) endVisit(m); }
  }
  const back = importMatch(JSON.parse(JSON.stringify(exportMatch(m))));
  assert.equal(back.config.botVersion, 2);
  assert.equal(back.log.length, m.log.length);
});

test('C06: Manipulierte v2-Daten werden abgelehnt', () => {
  const m = createMatch({ mode: 501, players: [{ name: 'C1', bot: 4, type: 'balanced' }, { name: 'C2', bot: 4, type: 'balanced' }], seed: 5, botVersion: 2 });
  playBotVisit(m);
  const data = JSON.parse(JSON.stringify(exportMatch(m)));
  data.players[0].form = 1.1;
  assert.throws(() => importMatch(data), /nicht verifiziert|form/);
  const data2 = JSON.parse(JSON.stringify(exportMatch(m)));
  data2.config.botVersion = 3;
  // botVersion 3 ist seit 0.11.0 gültig; die Würfe lassen sich mit v3-Logik nicht reproduzieren.
  assert.throws(() => importMatch(data2), /nicht verifiziert|nicht reproduzierbar/);
});
