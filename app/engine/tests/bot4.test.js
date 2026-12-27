// Computergegner 4: Geometrie, Zielwahl je Spiel, Determinismus, Trennung von alten Versionen. Große Simulation: tools/bots4.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/engine/index.js';
import * as B from '../src/engine/bot4.js';
import * as Sh from '../src/engine/modes/shootout170.js';
import { coordsToDart } from '../src/engine/dart-input.js';
const p = (bot, type = 'balanced') => ({ bot, type, form: 1 }), feld = (d) => E.label(d), x01 = (remaining, darts, wer = p(8), o = {}, gegner = null) => feld(B.waehleX01({ remaining, opened: true, start: 'straight', end: 'double', ...o }, darts, wer, gegner));
const neu = (o = {}) => E.createMatch({ mode: 501, botVersion: 4, seed: 4711, players: [{ name: 'A', bot: 6, type: 'scorer' }, { name: 'B', bot: 6, type: 'doubles' }], ...o });
const zuEnde = (m) => { while (!m.finished) E.playBotVisit(m); return m; };

test('Zielpunkte liegen im Zielfeld, Grenzen des Boards entscheiden über Nachbar, Ring und Fehlwurf', () => {
  for (const d of E.allDarts()) { const z = B.zielpunkt(d), t = coordsToDart(z.x, z.y); assert.equal(t.num, d.num); if (d.num !== 25) assert.equal(t.mult, d.mult, feld(d)); }
  const bei = (grad, r) => feld(coordsToDart(r * Math.sin(grad * Math.PI / 180), r * Math.cos(grad * Math.PI / 180)));
  assert.deepEqual([bei(8.9, 103), bei(9.1, 103), bei(-9.1, 103)], ['T20', 'T1', 'T5']);
  assert.deepEqual([bei(0, 98.9), bei(0, 99.1), bei(0, 107.1), bei(0, 161.9), bei(0, 162.1), bei(0, 170.1)], ['S20', 'T20', 'S20', 'S20', 'D20', 'Fehl']);
  assert.deepEqual([bei(0, 6.3), bei(0, 6.4), bei(0, 15.8), bei(0, 16)], ['DB', 'SB', 'SB', 'S20']);
});
test('Verteilung: Summe 1, Nachbarn 1 und 5 gleich oft, mit jeder Stufe und je nach Stil genauer', () => {
  let vor = 0;
  for (let s = 1; s <= 10; s++) {
    const v = B.verteilung(s, 'balanced', E.dart(20, 3)), q = (n, m) => v.filter((d) => d.num === n && (!m || d.mult === m)).reduce((a, d) => a + d.p, 0);
    assert.ok(Math.abs(v.reduce((a, d) => a + d.p, 0) - 1) < 1e-9); assert.ok(Math.abs(q(1) - q(5)) < 0.01); assert.ok(q(20, 3) > vor, `Stufe ${s}`); vor = q(20, 3);
  }
  const quote = (stil, z) => B.verteilung(7, stil, z).find((d) => d.num === z.num && d.mult === z.mult).p;
  assert.ok(quote('scorer', E.dart(20, 3)) > quote('balanced', E.dart(20, 3))); assert.ok(quote('doubles', E.dart(16, 2)) > quote('balanced', E.dart(16, 2))); assert.ok(quote('scorer', E.dart(16, 2)) < quote('doubles', E.dart(16, 2)));
});
test('X01-Ziele: übliche Wege, nie ein Ziel, das sicher überwirft, alle Regeln', () => {
  assert.deepEqual([x01(501, 3), x01(170, 3, p(10)), x01(40, 3), x01(36, 1), x01(32, 3), x01(2, 1), x01(3, 3)], ['T20', 'T20', 'D20', 'D18', 'D16', 'D1', 'S1']);
  assert.equal(x01(60, 2, p(10)), 'S20'); assert.equal(x01(50, 1, p(6), {}, 20), 'DB', 'Gegner vor dem Finish: Bull statt Vorlage'); assert.notEqual(x01(50, 1, p(6)), 'DB', 'ohne Druck wird vorbereitet');
  assert.equal(feld(B.waehleX01({ remaining: 301, opened: false, start: 'double', end: 'double' }, 3, p(5))), 'D20');
  for (const end of ['double', 'straight', 'master']) for (const s of [1, 5, 10]) for (let r = end === 'straight' ? 1 : 2; r <= 180; r++) for (let k = 1; k <= 3; k++) {
    const d = B.waehleX01({ remaining: r, opened: true, start: 'straight', end }, k, p(s)), n = r - d.points;
    assert.ok(n > 1 || (n === 1 && end === 'straight') || (n === 0 && E.isFinish(d, end)), `${end} ${r}/${k} Stufe ${s}: ${feld(d)}`);
  }
});
test('Gleicher Start ergibt dieselbe Partie, auch nach Export mitten im Leg und mit Undo', () => {
  const a = zuEnde(neu()), b = neu(); for (let i = 0; i < 7; i++) E.playBotVisit(b);
  const c = E.importMatch(JSON.parse(E.exportJSON(b))); assert.deepEqual(E.toRecord(zuEnde(c)), E.toRecord(a));
  const d = neu(); for (let i = 0; i < 5; i++) E.playBotVisit(d); E.undoVisit(d); E.undoVisit(d); assert.deepEqual(E.toRecord(zuEnde(d)), E.toRecord(a));
  assert.notDeepEqual(E.toRecord(zuEnde(neu({ seed: 4712 }))).log, E.toRecord(a).log);
  const falsch = JSON.parse(E.exportJSON(b)), i = falsch.log.findIndex((x) => x.hit.num === 20 && x.hit.mult === 1); Object.assign(falsch.log[i].hit, { mult: 3, label: 'T20', points: 60 }); assert.throws(() => E.importMatch(falsch));
});
test('Keine Aufholhilfe: gleicher Zufall und gleiches Ziel ergeben denselben Wurf, egal wie es steht', () => {
  const m = neu(), w = B.dart4(m, E.currentPlayer(m)); m.players[1].remaining = 2; m.players[1].legsWon = 5; const v = B.dart4(m, E.currentPlayer(m)); assert.deepEqual([v.aim, v.dart, v.pos], [w.aim, w.dart, w.pos]);
});
test('Formkurve: benachbarte Aufnahmen hängen zusammen, im Mittel neutral, bei „konstant“ klein', () => {
  const reihe = (type) => Array.from({ length: 4000 }, (_, i) => B.serienform({ type }, 99, 0, i)), mittel = (l) => l.reduce((a, b) => a + b, 0) / l.length;
  const s = reihe('streaky'), m = mittel(s), v = mittel(s.map((x) => (x - m) ** 2)), k = mittel(s.slice(1).map((x, i) => (x - m) * (s[i] - m))) / v;
  assert.ok(Math.abs(m - 1) < 0.01); assert.ok(k > 0.5 && k < 0.8, `Zusammenhang ${k}`); assert.ok(Math.max(...reihe('consistent')) < 1.04);
});
const spieler = (n) => Array.from({ length: n }, (_, i) => ({ name: 'C' + i, bot: 7, type: 'balanced' }));
const marken = (o) => Object.fromEntries(E.CRICKET_TARGETS.map((t) => [t, o[t] ?? 0]));
test('Cricket: No Score wirft nie auf geschlossene Felder, Standard punktet bei Rückstand, Cut-Throat trifft die Führenden', () => {
  const lage = (variant, setze) => { const s = E.createCricket({ variant, players: spieler(3), seed: 1, botModell: 4 }); setze.forEach(([m, score], i) => { s.players[i].marks = marken(m); s.players[i].score = score; }); return B.waehleCricket(s, 0).num; };
  assert.equal(lage('noscore', [[{ 20: 3, 19: 3 }, 0], [{}, 0], [{}, 0]]), 18);
  assert.equal(lage('standard', [[{ 20: 3 }, 0], [{}, 60], [{}, 0]]), 20, 'Rückstand: auf der eigenen 20 punkten'); assert.equal(lage('standard', [[{ 20: 3 }, 60], [{}, 0], [{}, 0]]), 19, 'Führung: weiter schließen');
  assert.equal(lage('cutthroat', [[{ 20: 3, 19: 3 }, 50], [{ 20: 3 }, 0], [{ 19: 3 }, 40]]), 19, 'Cut-Throat: Feld, das der Führende noch offen hat'); assert.equal(lage('cutthroat', [[{}, 0], [{ 16: 3 }, 0], [{ 16: 3 }, 0]]), 16, 'Cut-Throat: bedrohtes Feld zuerst schließen');
});
test('Killer, Halve It, Shanghai, Around the Clock und Shootout zielen nach ihren Regeln', () => {
  const k = E.createKiller({ players: spieler(3), seed: 5, botModell: 4 }); assert.deepEqual(B.waehleKiller(k, 0), E.dart(k.players[0].number, 2)); k.players[0].killer = true; k.players[2].killer = true; assert.equal(B.waehleKiller(k, 0).num, k.players[2].number, 'anderer Killer zuerst'); k.players[2].lives = 0; assert.equal(B.waehleKiller(k, 0).num, k.players[1].number);
  const h = E.createRounds({ game: 'halveit', players: spieler(1), seed: 1, botModell: 4 }); Object.assign(h.players[0], { score: 400 }); h.visitDarts = 2; assert.equal(feld(B.waehleRunden(h, 0, 17)), 'S17', 'letzter Dart ohne Treffer: sicheres Feld'); h.players[0].visit.hit = true; assert.equal(feld(B.waehleRunden(h, 0, 17)), 'T17');
  const s = E.createRounds({ game: 'shanghai', players: spieler(1), seed: 1, botModell: 4 }); s.visitDarts = 2; s.players[0].visit.flags = [true, false, true]; assert.equal(feld(B.waehleRunden(s, 0, 6)), 'D6'); s.players[0].visit.flags = [true, false, false]; assert.equal(feld(B.waehleRunden(s, 0, 6)), 'T6');
  for (const [variant, soll] of [['double', 'D7'], ['triple', 'T7']]) assert.equal(feld(B.waehleAtc({ variant }, p(5), 7)), soll); assert.equal(B.waehleAtc({ variant: 'standard' }, p(5), 7).num, 7);
  assert.equal(feld(B.waehleShootout({ ...p(8), rem: 50 }, 1, 1)), 'DB', 'letzter Dart des Versuchs: nur das Finish zählt'); assert.equal(feld(B.waehleShootout({ ...p(8), rem: 170 }, 9, 3)), 'T20');
});
test('Alle Spiele laufen mit Modell 4 zu Ende, Import prüft sie, ohne Modell bleibt die alte Folge', () => {
  const spiele = [...E.CRICKET_VARIANTS.map((variant) => [(o) => E.createCricket({ variant, ...o }), E.throwCricket, E.importCricket, E.exportCricket]), ...E.ATC_VARIANTS.map((variant) => [(o) => E.createAtc({ variant, ...o }), E.throwAtc, E.importAtc, E.exportAtc]), ...E.ROUND_GAMES.map((game) => [(o) => E.createRounds({ game, ...o }), E.throwRounds, E.importRounds, E.exportRounds]), [E.createKiller, E.throwKiller, E.importKiller, E.exportKiller], [Sh.createShootout, Sh.throwShootout, Sh.importShootout, Sh.exportShootout]];
  for (const [neuesSpiel, wirf, lies, gib] of spiele) {
    const lauf = (o) => { let s = neuesSpiel({ players: spieler(3), seed: 77, ...o }); while (!s.finished) { s = wirf(s, null); if (s.history) s.history = []; assert.ok(s.log.length < 6000); } return s; };
    const a = lauf({ botModell: 4 }), alt = lauf({}); assert.equal(a.botModell, 4); assert.ok(!('botModell' in alt)); assert.notDeepEqual(a.log, alt.log); lies(JSON.parse(JSON.stringify(gib(a)))); lies(JSON.parse(JSON.stringify(gib(alt))));
    assert.throws(() => lies({ ...JSON.parse(JSON.stringify(gib(a))), botModell: undefined }));
  }
});
