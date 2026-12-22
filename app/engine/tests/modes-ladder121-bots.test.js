import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createLadder121, throwLadder, suggestRoute, playBotLadderVisit, undoLadder, exportLadder, importLadder,
  FINISHABLE, nextUp, nextDown, LADDER_START, LADDER_ATTEMPTS, LADDER_MIN, LADDER_MAX,
} from '../src/engine/modes/ladder121.js';
import { createAtc, playBotAtcVisit } from '../src/engine/modes/around-the-clock.js';
import { createCricket, playBotCricketVisit, chooseCricketAim } from '../src/engine/modes/cricket.js';
import { accuracy, MULT_FACTOR, BULL_FACTOR, PLAYER_TYPES, neighborShare } from '../src/engine/modes/bot-profile.js';

const D = (num, mult = 1) => ({ num, mult });
const MISS = D(0, 0);

// ---------- 121-Checkout (Trainingsregel) ----------
test('121: Bereich 101–170, nur finishbare Restzahlen, Start 121 ist enthalten', () => {
  assert.equal(LADDER_MIN, 101);
  assert.equal(LADDER_MAX, 170);
  assert.ok(FINISHABLE.includes(LADDER_START));
  assert.ok(FINISHABLE.every(f => f >= 101 && f <= 170));
  assert.ok(!FINISHABLE.includes(169), '169 ist nicht finishbar');
});

test('121: Am Rand bleibt das Ziel (oberhalb 170 und unterhalb 101 wird nicht verschoben)', () => {
  assert.equal(nextUp(170), 170);
  assert.equal(nextDown(101), 101);
  assert.equal(nextUp(121), FINISHABLE[FINISHABLE.indexOf(121) + 1]);
  assert.equal(nextDown(121), FINISHABLE[FINISHABLE.indexOf(121) - 1]);
});

test('121: Erfolg rückt das nächste Ziel eine finishbare Restzahl nach oben', () => {
  let s = createLadder121({ attempts: 3 });
  s = throwLadder(s, D(20, 3)); // 61
  s = throwLadder(s, D(15, 3)); // 16
  s = throwLadder(s, D(8, 2));  // 0 mit Double: Finish
  assert.equal(s.results[0].ok, true);
  assert.equal(s.results[0].darts, 3);
  assert.equal(s.target, nextUp(121));
  assert.equal(s.attempt, 1);
  assert.equal(s.rem, s.target);
});

test('121: 9 geworfene Darts ohne Finish sind ein Misserfolg; das Ziel rückt eine finishbare Restzahl nach unten', () => {
  let s = createLadder121({ attempts: 1 });
  for (let i = 0; i < 9; i++) s = throwLadder(s, MISS);
  assert.equal(s.results[0].ok, false);
  assert.equal(s.results[0].darts, 9);
  assert.equal(s.finished, true);
});

test('121: Misserfolg setzt die nächste Runde auf die nächstniedrigere Restzahl', () => {
  let s = createLadder121({ attempts: 2 });
  for (let i = 0; i < 9; i++) s = throwLadder(s, MISS);
  assert.equal(s.target, nextDown(121));
});

test('121: Bust setzt nur die laufende Aufnahme zurück und zählt die Darts weiter', () => {
  let s = createLadder121({ attempts: 2 });
  s = throwLadder(s, D(20, 3));    // 61, Aufnahme 1
  s = throwLadder(s, D(20, 3));    // 1 → Bust
  assert.equal(s.rem, 121, 'Restzahl zum Aufnahmestart zurück');
  assert.equal(s.attemptDarts, 2, 'Bust-Darts zählen zu den Slots');
  assert.equal(s.visitDarts, 0, 'die Aufnahme ist beendet, der Rest entfällt');
  assert.equal(s.attempt, 0, 'der Versuch läuft weiter');
  assert.equal(s.results.length, 0);
});

test('121: Null ohne Doppel ist Bust', () => {
  let s = createLadder121({ attempts: 2 });
  s = throwLadder(s, D(20, 3));    // 61
  s = throwLadder(s, D(20, 1));    // 41
  s = throwLadder(s, D(20, 1));    // 21
  s = throwLadder(s, D(11, 1));    // 10
  s = throwLadder(s, D(10, 1));    // 0 ohne Doppel → Bust
  assert.equal(s.rem, 21, 'zurück auf den Stand zu Beginn dieser Aufnahme (21), nicht auf 121');
  assert.equal(s.visitDarts, 0);
  assert.equal(s.attemptDarts, 5);
  assert.equal(s.results.length, 0);
});

test('121: Training endet nach der festen Versuchszahl, danach keine Darts mehr', () => {
  assert.equal(LADDER_ATTEMPTS, 10);
  let s = createLadder121({ attempts: 2 });
  for (let i = 0; i < 18; i++) s = throwLadder(s, MISS);
  assert.equal(s.finished, true);
  assert.equal(s.results.length, 2);
  assert.throws(() => throwLadder(s, MISS), /beendet/);
});

test('121: suggestRoute liefert einen Finish-Weg für den aktuellen Rest mit den verbleibenden Slots', () => {
  const s = createLadder121({ attempts: 1 });
  const r = suggestRoute(s);
  assert.ok(r && r.length <= 3);
  assert.equal(r.reduce((a, d) => a + d.points, 0), 121);
});

test('121: ungültige Eingabe wird ohne Änderung abgelehnt; Undo stellt den Stand her', () => {
  let s = createLadder121({ attempts: 2 });
  const before = JSON.stringify(s);
  assert.throws(() => throwLadder(s, D(21, 1)), RangeError);
  assert.throws(() => throwLadder(s, D(25, 3)), RangeError);
  assert.equal(JSON.stringify(s), before);
  s = throwLadder(s, D(20, 3));
  assert.equal(undoLadder(s).rem, 121);
});

test('121: Bot-Training ist deterministisch; Stufe 10 kommt höher als Stufe 1 (Stichprobe)', () => {
  const endTarget = (level) => {
    let total = 0;
    for (let seed = 1; seed <= 30; seed++) {
      let s = createLadder121({ attempts: 10, bot: level, type: 'balanced', seed });
      let g = 0;
      while (!s.finished && g++ < 2000) s = playBotLadderVisit(s);
      total += s.target;
    }
    return total / 30;
  };
  assert.ok(endTarget(10) > endTarget(1), `Stufe 10 (${endTarget(10)}) vs Stufe 1 (${endTarget(1)})`);
  const run = () => {
    let s = createLadder121({ attempts: 5, bot: 6, type: 'scorer', seed: 3 });
    let g = 0;
    while (!s.finished && g++ < 2000) s = playBotLadderVisit(s);
    return JSON.stringify(s.results);
  };
  assert.equal(run(), run());
});

test('121: Import gültig übernommen, manipuliert abgelehnt', () => {
  let s = createLadder121({ attempts: 3, bot: 5, type: 'doubles', seed: 8 });
  s = playBotLadderVisit(s);
  const ok = JSON.parse(JSON.stringify(exportLadder(s)));
  assert.equal(importLadder(ok).game, 'checkout-121');
  const bad = JSON.parse(JSON.stringify(exportLadder(s)));
  bad.rem = bad.rem + 1;
  assert.throws(() => importLadder(bad), /nicht verifiziert/);
  const badType = JSON.parse(JSON.stringify(exportLadder(s)));
  badType.player.type = 'consistent';
  assert.throws(() => importLadder(badType), /nicht verifiziert|Spielertyp|Tagesform/);
});

// ---------- Bot-Modell: Feldtypen, Spielertypen, Nachbarn, Tagesform ----------
test('Bot-Modell: Single, Double, Triple und Bull unterscheiden sich; Doppel und Dreifache sind schwerer', () => {
  const single = accuracy(5, 'balanced', D(20, 1));
  const dbl = accuracy(5, 'balanced', D(20, 2));
  const tri = accuracy(5, 'balanced', D(20, 3));
  const bull = accuracy(5, 'balanced', D(25, 2));
  assert.ok(single > dbl && dbl > tri, `single ${single}, double ${dbl}, triple ${tri}`);
  assert.equal(bull, Math.min(0.95, Math.max(0.02, (0.25 + 0.07 * 5) * BULL_FACTOR)));
  assert.equal(MULT_FACTOR[3], 0.5);
});

test('Bot-Modell: Spielertypen wirken; scorer trifft Triple besser als balanced, doubles Double besser', () => {
  assert.ok(accuracy(5, 'scorer', D(20, 3)) > accuracy(5, 'balanced', D(20, 3)));
  assert.ok(accuracy(5, 'scorer', D(20, 2)) < accuracy(5, 'balanced', D(20, 2)));
  assert.ok(accuracy(5, 'doubles', D(20, 2)) > accuracy(5, 'balanced', D(20, 2)));
  assert.ok(PLAYER_TYPES.length === 5);
});

test('Bot-Modell: Tagesform verschiebt die Trefferwahrscheinlichkeit, Konstanz ohne Schwankung', () => {
  assert.ok(accuracy(5, 'balanced', D(20, 1), 1.1) > accuracy(5, 'balanced', D(20, 1), 1));
  assert.equal(accuracy(5, 'consistent', D(20, 1), 1), accuracy(5, 'consistent', D(20, 1), 1));
  // Eine Partie mit streaky-Form ist anders als mit consistent, bei gleichem Seed
  const forms = (type) => {
    const out = [];
    for (let seed = 1; seed <= 20; seed++) {
      out.push(createAtc({ variant: 'standard', players: [{ bot: 5, type }], seed }).players[0].form);
    }
    return out;
  };
  assert.ok(Math.max(...forms('streaky')) - Math.min(...forms('streaky')) > Math.max(...forms('consistent')) - Math.min(...forms('consistent')));
  assert.equal(Math.min(...forms('consistent')), 1);
});

test('Bot-Modell: Nachbarfeldfehler sinken mit der Stufe', () => {
  assert.ok(neighborShare(1) > neighborShare(10));
});

test('Bot-Modell: Bull-Fehlwürfe sind nie Nachbarfelder', () => {
  let s = createCricket({ variant: 'standard', players: [{ bot: 1 }, { name: 'G' }], seed: 2 });
  for (let i = 0; i < 300; i++) {
    s = playBotCricketVisit(s);
    if (s.finished) break;
  }
  const bullNeighborWrong = s.log.some(e => e.num !== 0 && e.num !== 25 && e.num > 20);
  assert.equal(bullNeighborWrong, false);
});

test('ATC: Double- und Triple-Bots brauchen mehr Darts als Standard-Bots (gleiche Stufe)', () => {
  const darts = (variant) => {
    let t = 0;
    for (let seed = 1; seed <= 60; seed++) {
      let s = createAtc({ variant, players: [{ bot: 5, type: 'balanced' }], seed });
      let g = 0;
      while (!s.finished && g++ < 5000) s = playBotAtcVisit(s);
      t += s.players[0].darts;
    }
    return t / 60;
  };
  const std = darts('standard'), dbl = darts('double'), tri = darts('triple');
  assert.ok(dbl > std, `Double ${dbl} vs Standard ${std}`);
  assert.ok(tri > dbl, `Triple ${tri} vs Double ${dbl}`);
});

test('Cricket cut-throat: Zielwahl nimmt das Ziel, das die meisten Gegner noch offen haben', () => {
  const s = createCricket({ variant: 'cutthroat', players: [{ bot: 3 }, { name: 'G1' }, { name: 'G2' }], seed: 1 });
  for (const i of [1, 2]) s.players[i].marks[20] = 3;
  assert.equal(chooseCricketAim(s, 0).num, 15);
});

test('Cricket standard: Zielwahl ist das niedrigste offene Ziel', () => {
  const s = createCricket({ variant: 'standard', players: [{ bot: 3 }, { name: 'G' }], seed: 1 });
  assert.equal(chooseCricketAim(s, 0).num, 15);
});

test('Cricket cut-throat: Bot-gegen-Bot weicht vom Standard-Verlauf ab', () => {
  let differ = 0;
  for (let i = 0; i < 40; i++) {
    const run = (variant) => {
      let s = createCricket({ variant, players: [{ bot: 5 }, { bot: 5 }], seed: 500 + i });
      let g = 0;
      while (!s.finished && g++ < 5000) s = playBotCricketVisit(s);
      return JSON.stringify(s.log);
    };
    if (run('standard') !== run('cutthroat')) differ++;
  }
  assert.ok(differ > 30, `nur ${differ} von 40 Spielen weichen ab`);
});
