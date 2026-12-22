import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../src/engine/competition-store.js';

const roundtrip = (x) => JSON.parse(JSON.stringify(x));

test('C01: Ligen bleiben nach Speichern und Import unverändert, Tabelle wird neu berechnet', () => {
  let l = S.createLeague({ name: 'Freunde', players: ['A', 'B', 'C'], handicap: { C: 1 } });
  l = S.recordLeagueResult(l, { a: 'A', b: 'B', legsA: 3, legsB: 1 });
  l = S.recordLeagueResult(l, { a: 'C', b: 'A', legsA: 1, legsB: 3 });
  const back = S.importCompetition(roundtrip(S.serializeCompetition(l)));
  assert.deepEqual(back, l);
  assert.equal(S.leagueTable(back)[0].name, 'A');
});

test('C01: Manipulierte Ligaergebnisse werden abgelehnt (first-to-Regel)', () => {
  let l = S.recordLeagueResult(S.createLeague({ name: 'L', players: ['A', 'B'] }), { a: 'A', b: 'B', legsA: 3, legsB: 0 });
  const d = roundtrip(S.serializeCompetition(l));
  d.competition.results[0].legsA = 2;
  assert.throws(() => S.importCompetition(d), /nicht verifiziert/);
});

test('C01: Ligaergebnis ohne Spielplaneintrag und doppelte Paarungen werden abgelehnt', () => {
  const l = S.createLeague({ name: 'L', players: ['A', 'B', 'C'] });
  assert.throws(() => S.recordLeagueResult(l, { a: 'A', b: 'X', legsA: 3, legsB: 0 }), /Spielplan/);
  const l2 = S.recordLeagueResult(l, { a: 'A', b: 'B', legsA: 3, legsB: 0 });
  assert.throws(() => S.recordLeagueResult(l2, { a: 'B', b: 'A', legsA: 3, legsB: 0 }), /bereits/);
});

test('C01: Abgeleitete Daten dürfen im Speicherstand nicht abweichen', () => {
  let c = S.createCup({ name: 'Pokal', players: ['A', 'B', 'C', 'D'] });
  c = S.recordCupResult(c, 'R1-M1', 'A');
  const d = roundtrip(S.serializeCompetition(c));
  d.competition.tree.rounds[1][0].a = 'Z';
  assert.throws(() => S.importCompetition(d), /nicht verifiziert/);
});

test('C01: K.o.-Turnier mit Freilosen wird gespeichert und wieder geladen', () => {
  let c = S.createCup({ name: 'Pokal', players: ['A', 'B', 'C', 'D', 'E'] });
  c = S.recordCupResult(c, 'R1-M2', 'D');
  c = S.recordCupResult(c, 'R2-M1', 'A');
  assert.deepEqual(S.importCompetition(roundtrip(S.serializeCompetition(c))), c);
});

test('C01: Gruppenturnier: Gruppenphase, Qualifikation, K.o. und Import', () => {
  let g = S.createGroupCup({ name: 'Meister', players: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'], groupCount: 2, perGroup: 2 });
  for (const grp of g.groups) {
    const ps = grp.players;
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) g = S.recordGroupResult(g, grp.name, { a: ps[i], b: ps[j], legsA: 3, legsB: 2 });
  }
  g = S.startGroupKnockout(g);
  assert.equal(g.ko.players.length, 4);
  g = S.recordGroupKoResult(g, 'R1-M1', g.ko.players[0]);
  const back = S.importCompetition(roundtrip(S.serializeCompetition(g)));
  assert.deepEqual(back, g);
});

test('C01: K.o.-Runde startet nicht vor Abschluss der Gruppenphase', () => {
  const g = S.createGroupCup({ name: 'G', players: ['A', 'B', 'C', 'D'], groupCount: 2, perGroup: 1 + 1 });
  assert.throws(() => S.startGroupKnockout(g), /nicht abgeschlossen/);
});

test('C01: Gruppen mit weniger als vier Qualifizierten werden abgelehnt', () => {
  assert.throws(() => S.createGroupCup({ name: 'G', players: ['A', 'B', 'C', 'D'], groupCount: 2, perGroup: 1 }), /vier/);
});

test('C01: Falsches Format und unbekannte Art werden abgelehnt', () => {
  assert.throws(() => S.importCompetition({ format: 'x', version: 1 }), /Format/);
  assert.throws(() => S.importCompetition({ format: 'darts-competition', version: 2, competition: {} }), /Version/);
  assert.throws(() => S.importCompetition({ format: 'darts-competition', version: 1, competition: { kind: 'x' } }), /unbekannt/);
});

test('C01: Teamliga speichert Teammitgliedschaft und lehnt Doppelmitgliedschaft ab', () => {
  let l = S.createLeague({ name: 'Team', teams: [{ name: 'Rot', players: ['A', 'B'] }, { name: 'Blau', players: ['C', 'D'] }] });
  l = S.recordLeagueResult(l, { a: 'Rot', b: 'Blau', legsA: 3, legsB: 2 });
  const back = S.importCompetition(roundtrip(S.serializeCompetition(l)));
  assert.deepEqual(back.teams.map((t) => t.players), [['A', 'B'], ['C', 'D']]);
  assert.throws(() => S.createLeague({ name: 'x', teams: [{ name: 'R', players: ['A'] }, { name: 'B', players: ['A'] }] }), /mehreren/);
  const d = roundtrip(S.serializeCompetition(l));
  d.competition.teams[0].players = ['A', 'C'];
  assert.throws(() => S.importCompetition(d), /nicht verifiziert/);
});
