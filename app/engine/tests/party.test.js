// Partyspiele: jede Regel einzeln, dazu Abläufe mit Computern
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/engine/index.js';
const F = { S: 1, D: 2, T: 3 };
const feld = (h) => h === 'MISS' ? { num: 0, mult: 0 } : h === 'SB' ? { num: 25, mult: 1 } : h === 'DB' ? { num: 25, mult: 2 } : { num: +h.slice(1), mult: F[h[0]] };
const neu = (game, n = 2, x = {}) => E.createParty({ game, players: Array.from({ length: n }, (_, i) => ({ name: 'ABCDEFGH'[i] })), ...x });
const wirf = (s, ...l) => l.flatMap((h) => h.split(' ')).reduce((m, h) => E.throwParty(m, feld(h)), s);
const punkte = (s) => s.players.map((p) => p.score);

test('Gotcha: genau 301 gewinnt mit jedem Feld, darüber zählt die Aufnahme nicht', () => {
  let s = wirf(neu('gotcha'), 'T20 T20 T20', 'MISS MISS MISS', 'T20 T17 MISS', 'MISS MISS MISS'); assert.deepEqual(punkte(s), [291, 0]);
  const drueber = wirf(s, 'S5 S6'); assert.deepEqual(punkte(drueber), [291, 0]); assert.equal(drueber.turn, 1, 'Aufnahme endet sofort'); assert.equal(drueber.log.at(-1).bust, true); assert.equal(drueber.visitDarts, 0);
  s = wirf(s, 'S4 S6'); assert.equal(s.finished, true); assert.equal(s.winner, 0); assert.throws(() => wirf(s, 'S1'));
});
test('Gotcha: wer genau getroffen wird, fällt auf 0, auch mehrere und auch wenn sich der Werfer danach überwirft', () => {
  let s = wirf(neu('gotcha', 3), 'S20 S20 S1', 'S20 S1 MISS', 'S5 MISS MISS'); assert.deepEqual(punkte(s), [41, 21, 5]);
  s = wirf(s, 'MISS MISS MISS', 'S20', 'MISS MISS'); assert.deepEqual(punkte(s), [0, 41, 5]); assert.deepEqual(s.log.at(-3).raus, [0]);
  s = wirf(s, 'S16'); assert.deepEqual(punkte(s), [0, 41, 21]); assert.equal(s.log.at(-1).raus, undefined, 'ein Stand von 0 wird nicht getroffen');
  let t = { ...neu('gotcha', 3) }; t.players = t.players.map((p, i) => ({ ...p, score: [281, 290, 290][i], start: [281, 290, 290][i] }));
  t = wirf(t, 'S9'); assert.deepEqual(punkte(t), [290, 0, 0]); assert.deepEqual(t.log.at(-1).raus, [1, 2]); t = wirf(t, 'S20'); assert.deepEqual(punkte(t), [281, 0, 0], 'Rauswurf bleibt');
});
test('Gotcha: Fehlwurf wirft niemanden zurück, allein geht es nicht', () => {
  const s = wirf(neu('gotcha'), 'MISS MISS MISS', 'MISS MISS MISS'); assert.ok(s.log.every((d) => !d.raus)); assert.throws(() => neu('gotcha', 1), /2–8/);
});
test('Golf: bester Dart zählt, Doppel beendet das Loch, wenigste Schläge gewinnen', () => {
  let s = wirf(neu('golf9'), 'S1 T1 MISS', 'D1'); assert.deepEqual(punkte(s), [2, 1]); assert.equal(s.round, 1); assert.equal(s.visitDarts, 0);
  s = wirf(s, 'D1 T20 SB', 'S2 MISS MISS'); assert.deepEqual(punkte(s), [7, 5], 'andere Zahlen sind daneben');
  for (let i = 3; i <= 9; i++) s = wirf(s, 'D' + i, 'MISS MISS MISS'); assert.equal(s.finished, true); assert.deepEqual(punkte(s), [14, 40]); assert.equal(s.winner, 0); assert.equal(s.players[0].runden.length, 9);
  let g = neu('golf18'); for (let i = 1; i <= 18; i++) { assert.equal(g.finished, false); g = wirf(g, 'D' + i, 'D' + i); } assert.equal(g.finished, true); assert.equal(g.winner, null, 'Gleichstand');
});
test('Baseball: Runs je Ring, neun Innings, Verlängerung bis zur Entscheidung, höchstens bis 20', () => {
  let s = wirf(neu('baseball'), 'S1 D1 T1', 'T2 S1 MISS'); assert.deepEqual(punkte(s), [6, 1]);
  let g = neu('baseball'); for (let i = 1; i <= 9; i++) g = wirf(g, 'S' + i + ' MISS MISS', 'S' + i + ' MISS MISS'); assert.equal(g.finished, false); assert.equal(g.rounds, 10); assert.equal(E.partyZiel('baseball', g.round), 10);
  g = wirf(g, 'S10 MISS MISS', 'D10 MISS MISS'); assert.equal(g.finished, true); assert.equal(g.winner, 1);
  let r = neu('baseball'); for (let i = 0; i < 40 && !r.finished; i++) r = wirf(r, 'MISS MISS MISS'); assert.equal(r.round, 20); assert.equal(r.finished, true); assert.equal(r.winner, null);
  let solo = neu('baseball', 1); for (let i = 1; i <= 9; i++) solo = wirf(solo, 'T' + i + ' T' + i + ' T' + i); assert.equal(solo.finished, true); assert.equal(punkte(solo)[0], 81);
});
test('Bermuda: 13 Ziele in fester Reihenfolge, Feldwert, Halbierung abgerundet', () => {
  let s = wirf(neu('bermuda', 1), 'T12 S12 S20'); assert.equal(punkte(s)[0], 48); s = wirf(s, 'S12 S14 MISS'); assert.equal(punkte(s)[0], 24);
  s = wirf(s, 'S14 MISS MISS'); assert.equal(punkte(s)[0], 38); s = wirf(s, 'S20 DB D20'); assert.equal(punkte(s)[0], 128, 'jedes Doppel, auch Bull 50'); s = wirf(s, 'S15 MISS MISS', 'S16 MISS MISS', 'S17 MISS MISS'); assert.equal(punkte(s)[0], 176);
  s = wirf(s, 'D20 S20 T19'); assert.equal(punkte(s)[0], 233); s = wirf(s, 'MISS MISS MISS'); assert.equal(punkte(s)[0], 116); s = wirf(s, 'S19 MISS MISS', 'S20 MISS MISS'); s = wirf(s, 'SB DB MISS'); assert.equal(punkte(s)[0], 205, 'beide Bullringe je 25');
  s = wirf(s, 'SB SB SB'); assert.equal(punkte(s)[0], 102, 'am Ende zählt nur Bull 50'); assert.equal(s.finished, true); assert.equal(s.winner, 0);
});
test('Ungültige Eingaben, Partien bleiben unverändert', () => {
  const s = neu('golf9'), vor = JSON.stringify(s); E.throwParty(s, feld('S1')); assert.equal(JSON.stringify(s), vor);
  for (const d of [null, { num: 21, mult: 1 }, { num: 25, mult: 3 }, { num: 5, mult: 0 }, { num: 0, mult: 1 }]) assert.throws(() => E.throwParty(s, d));
  assert.throws(() => neu('poker')); assert.throws(() => neu('golf9', 9)); assert.throws(() => E.createParty({ game: 'golf9', players: [{ name: 'A', bot: 5 }] }), /Computergegner 4/);
});
test('Computer spielen jedes Spiel zu Ende, gleicher Start gleiche Partie, stärkere gewinnen öfter', () => {
  const spiel = (game, a, b, seed) => { let s = E.createParty({ game, players: [{ name: 'A', bot: a, type: 'balanced' }, { name: 'B', bot: b, type: 'balanced' }], seed, botModell: 4 }), n = 0; while (!s.finished) { s = E.playBotPartyVisit(s); assert.ok(++n < 3000, game); } return s; };
  for (const game of E.PARTY_GAMES) {
    assert.deepEqual(spiel(game, 3, 8, 5), spiel(game, 3, 8, 5)); let siege = 0, n = 0;
    for (let i = 0; i < 40; i++) { const t = i % 2, s = spiel(game, t ? 9 : 2, t ? 2 : 9, 100 + i); if (s.winner != null) { n++; if ((s.winner === 0) === !!t) siege++; } }
    assert.ok(siege / n > 0.75, game + ' ' + siege + '/' + n);
  }
});
test('Computerziele: passend zur Lage', () => {
  const lage = (game, round, x = {}, log = [], y = {}) => ({ ...E.createParty({ game, players: [{ name: 'A', bot: 9, type: 'balanced' }, { name: 'B', bot: 9, type: 'balanced' }], botModell: 4 }), round, ...y, log, visitDarts: log.length }), ziel = (s, x = {}, b = {}) => { s.players[0] = { ...s.players[0], ...x }; s.players[1] = { ...s.players[1], ...b }; return E.waehleParty(s, 0); };
  assert.equal(ziel(lage('golf9', 4)).num, 5); assert.equal(ziel(lage('baseball', 6)).num, 7); assert.equal(ziel(lage('bermuda', 3)).mult, 2); assert.equal(ziel(lage('bermuda', 7)).mult, 3); assert.equal(ziel(lage('bermuda', 12)).mult, 2);
  const d = ziel(lage('gotcha', 9), { score: 281, start: 281 }); assert.equal(d.num * d.mult, 20, 'beendet mit einem Dart');
  const k = ziel(lage('gotcha', 9), { score: 100, start: 100 }, { score: 118 }); assert.equal(k.num * k.mult, 18, 'wirft den Gegner zurück');
});
