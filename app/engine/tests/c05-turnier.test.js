// C05: Doppel-K.o. im Competition Store: Speicherung, Wiederherstellung, Validierung, Computergegner, Fortschritt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/engine/competition-store.js';

const names = (n) => Array.from({ length: n }, (_, i) => `S${i + 1}`);
const openMatch = (c) => [...c.state.matches.values()].find((m) => m.resolved && !m.done && !m.void && !m.bye && m.aName && m.bName);

test('C05: Doppel-K.o. mit Menschen und Computern: Turnier endet, Stand verifiziert', () => {
  let c = C.createDoubleCup({ name: 'Club Cup', players: names(8), seed: 3, bots: { S1: 4, S2: 9, S5: 2 } });
  let guard = 0;
  while (!c.state.finished && guard++ < 200) {
    const m = openMatch(c);
    const computer = C.doubleCupProgress(c).open.find((o) => o.id === m.id)?.computer;
    c = computer ? C.playDoubleCupBotMatch(c, m.id, { seed: guard }).state : C.recordDoubleCupResult(c, m.id, m.aName);
  }
  const prog = C.doubleCupProgress(c);
  assert.equal(prog.finished, true);
  assert.equal(prog.placements.length, 8);
  const back = C.importCompetition(JSON.parse(JSON.stringify(C.serializeCompetition(c))));
  assert.equal(back.state.champion, c.state.champion);
  assert.equal(back.results.length, c.results.length);
});

test('C05: Teilnehmer mit Computer-Stufe müssen Teilnehmer sein und Stufe 1–10 haben', () => {
  assert.throws(() => C.createDoubleCup({ name: 'X', players: names(4), seed: 1, bots: { Fremd: 3 } }), /kein Teilnehmer/);
  assert.throws(() => C.createDoubleCup({ name: 'X', players: names(4), seed: 1, bots: { S1: 11 } }), /1–10/);
  assert.throws(() => C.createDoubleCup({ name: '', players: names(4), seed: 1 }), /Turniername/);
  assert.throws(() => C.createDoubleCup({ name: 'X', players: names(4), seed: 1, legsToWin: 0 }), /legsToWin/);
});

test('C05: Computerpartie nur zwischen zwei Computern; Mensch-Spiele nicht simulieren', () => {
  const c = C.createDoubleCup({ name: 'Mix', players: names(4), seed: 2, bots: { S1: 5 } });
  const m = openMatch(c);
  assert.throws(() => C.playDoubleCupBotMatch(c, m.id, { seed: 1 }), /Computer-Stufe/);
});

test('C05: Manipulierte Turnierdaten werden beim Import abgelehnt', () => {
  let c = C.createDoubleCup({ name: 'T', players: names(4), seed: 8 });
  const m = openMatch(c);
  c = C.recordDoubleCupResult(c, m.id, m.aName);
  const data = JSON.parse(JSON.stringify(C.serializeCompetition(c)));
  data.competition.results[0].winner = 'Nicht da';
  assert.throws(() => C.importCompetition(data), /verifiziert/);
  const data2 = JSON.parse(JSON.stringify(C.serializeCompetition(c)));
  data2.competition.config.botMap = { S1: 3 };
  data2.competition.config.gfReset = false;
  assert.throws(() => C.importCompetition(data2), /verifiziert|abgeleitete/);
});

test('C05: Fortschritt zeigt gespielte und offene Spiele, Gewinner- und Verliererbaum getrennt', () => {
  let c = C.createDoubleCup({ name: 'P', players: names(8), seed: 4 });
  const p0 = C.doubleCupProgress(c);
  assert.equal(p0.played, 0);
  assert.ok(p0.open.length > 0);
  assert.ok(p0.open.some((o) => o.bracket === 'W') && p0.open.every((o) => ['W', 'L', 'GF'].includes(o.bracket)));
  const m = openMatch(c);
  c = C.recordDoubleCupResult(c, m.id, m.aName);
  assert.equal(C.doubleCupProgress(c).played, 1);
});

test('C05: Gewinner-Ergebnis muss Teilnehmer des Spiels sein; Kein Spiel mit doppelter Wertung', () => {
  const c = C.createDoubleCup({ name: 'Q', players: names(4), seed: 6 });
  const m = openMatch(c);
  assert.throws(() => C.recordDoubleCupResult(c, m.id, 'Niemand'), /nicht Teilnehmer/);
  const once = C.recordDoubleCupResult(c, m.id, m.aName);
  assert.throws(() => C.recordDoubleCupResult(once, m.id, m.aName), /bereits entschieden|kein Ergebnis|nicht/);
});
