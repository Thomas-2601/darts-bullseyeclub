// AP 03: gemischte Teams 2v2 bis 4v4 (Mensch und Computer im selben Team, Stufe und Persönlichkeit je Mitglied).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTeamMatch, throwTeamDart, endTeamVisit, playTeamBotVisit, currentThrower, currentIsComputer,
  playerStats, exportTeamMatch, importTeamMatch } from '../src/engine/teams-x01.js';
import { exportMatch, undoVisit } from '../src/engine/x01.js';
import { dart, label } from '../src/engine/board.js';

const mixedTeams = (n = 2) => {
  const A = { name: 'Rot', players: [{ name: 'Anna' }, { name: 'Ben', bot: 5, type: 'scorer' }] };
  const B = { name: 'Blau', players: [{ name: 'Cem', bot: 4, type: 'balanced' }, { name: 'Dora', bot: 6, type: 'finisher' }] };
  if (n === 2) return [A, B];
  return [A, B, { name: 'Grün', players: [{ name: 'Eva' }, { name: 'Finn', bot: 3, type: 'consistent' }, { name: 'Gina' }] }];
};

// Spiel bis zum Ende: Menschen werfen T20 und beenden die Aufnahme, Computer werfen selbst.
function play(tm, guard = 20000) {
  let g = 0;
  while (!tm.match.finished) {
    if (g++ > guard) throw new Error('Spiel endet nicht');
    if (currentIsComputer(tm)) playTeamBotVisit(tm);
    else { throwTeamDart(tm, { num: 20, mult: 1 }); endTeamVisit(tm); }
  }
  return tm;
}

test('AP03: gemischtes 2v2 läuft bis zum Ende; Computer-Mitglieder werfen', () => {
  const tm = play(createTeamMatch({ teams: mixedTeams(2), mode: 501, seed: 11 }));
  assert.equal(tm.match.finished, true);
  const rows = playerStats(tm);
  const ben = rows.find((r) => r.name === 'Ben');
  assert.equal(ben.bot, 5);
  assert.equal(ben.type, 'scorer');
  assert.ok(ben.visits > 0, 'Computer-Mitglied hat Aufnahmen');
  assert.equal(rows.find((r) => r.name === 'Anna').bot, null);
});

test('AP03: 3v3 und 4v4 mit Mensch und Computer in jeder Mannschaft', () => {
  const t3 = play(createTeamMatch({ teams: mixedTeams(3), mode: 501, seed: 3 }));
  assert.equal(t3.match.finished, true);
  const four = [
    { name: 'A', players: [{ name: 'a1' }, { name: 'a2', bot: 2, type: 'safe' }, { name: 'a3' }, { name: 'a4', bot: 8, type: 'pressure' }] },
    { name: 'B', players: [{ name: 'b1', bot: 7, type: 'tactician' }, { name: 'b2' }, { name: 'b3', bot: 3, type: 'fast' }, { name: 'b4' }] },
  ];
  const t4 = play(createTeamMatch({ teams: four, mode: 501, seed: 4 }));
  assert.equal(t4.match.finished, true);
  assert.equal(playerStats(t4).length, 8);
});

test('AP03: Rotation ist fair – Aufnahmen je Mitglied unterscheiden sich höchstens um 1', () => {
  const tm = play(createTeamMatch({ teams: mixedTeams(2), mode: 501, seed: 21 }));
  for (const team of ['Rot', 'Blau']) {
    const vs = playerStats(tm).filter((r) => r.team === team).map((r) => r.visits);
    assert.ok(Math.max(...vs) - Math.min(...vs) <= 1, `${team}: ${vs}`);
  }
});

test('AP03: Export → Import ergibt denselben Spielstand (deterministisch)', () => {
  const tm = play(createTeamMatch({ teams: mixedTeams(2), mode: 501, seed: 31 }));
  const data = JSON.parse(JSON.stringify(exportTeamMatch(tm)));
  const back = importTeamMatch(data);
  assert.equal(JSON.stringify(exportMatch(back.match)), JSON.stringify(exportMatch(tm.match)));
});

test('AP03: Manipulation eines Computerwurfs wird abgelehnt', () => {
  const tm = play(createTeamMatch({ teams: mixedTeams(2), mode: 501, seed: 41 }));
  const data = JSON.parse(JSON.stringify(exportTeamMatch(tm)));
  const rec = data.match.log.find((r) => r.rngBefore !== null);
  const alt = rec.hit.num === 20 && rec.hit.mult === 1 ? dart(19, 1) : dart(20, 1);
  rec.hit = { ...alt, label: label(alt) };
  assert.throws(() => importTeamMatch(data), /nicht verifiziert/);
});

test('AP03: Änderung der Computerstufe eines Mitglieds wird abgelehnt', () => {
  const tm = play(createTeamMatch({ teams: mixedTeams(2), mode: 501, seed: 51 }));
  const data = JSON.parse(JSON.stringify(exportTeamMatch(tm)));
  data.teams[0].players[1].bot = 9;
  assert.throws(() => importTeamMatch(data), /nicht verifiziert|Stufe/);
});

test('AP03: Änderung der Persönlichkeit eines Mitglieds wird abgelehnt', () => {
  const tm = play(createTeamMatch({ teams: mixedTeams(2), mode: 501, seed: 61 }));
  const data = JSON.parse(JSON.stringify(exportTeamMatch(tm)));
  data.teams[0].players[1].type = 'safe';
  assert.throws(() => importTeamMatch(data), /nicht verifiziert/);
});

test('AP03: Computerdart eines Menschen wird abgelehnt (Zufallszustand bei menschlichem Mitglied)', () => {
  const tm = play(createTeamMatch({ teams: mixedTeams(2), mode: 501, seed: 71 }));
  const data = JSON.parse(JSON.stringify(exportTeamMatch(tm)));
  const human = data.match.log.find((r) => r.rngBefore === null);
  human.rngBefore = 12345;
  assert.throws(() => importTeamMatch(data), /nicht verifiziert/);
});

test('AP03: Undo einer Computer-Aufnahme im gemischten Team stellt den Zustand wieder her', () => {
  const tm = createTeamMatch({ teams: mixedTeams(2), mode: 501, seed: 81 });
  // Bis ein Computer am Zug ist, Menschen werfen.
  let g = 0;
  while (!currentIsComputer(tm) && g++ < 10) { throwTeamDart(tm, { num: 5, mult: 1 }); endTeamVisit(tm); }
  assert.equal(currentIsComputer(tm), true);
  const before = JSON.stringify(exportMatch(tm.match));
  playTeamBotVisit(tm);
  undoVisit(tm.match);
  assert.equal(JSON.stringify(exportMatch(tm.match)), before);
});

test('AP03: Menschen dürfen keinen Computerzug werfen und umgekehrt', () => {
  const tm = createTeamMatch({ teams: mixedTeams(2), mode: 501, seed: 91 });
  if (currentIsComputer(tm)) assert.throws(() => throwTeamDart(tm, { num: 20, mult: 1 }), /Computerspieler/);
  else assert.throws(() => playTeamBotVisit(tm), /Mensch/);
  assert.ok(['Anna', 'Cem'].includes(currentThrower(tm)));
});

test('AP03: Computer-Mitglied ohne Form beim Import wird abgelehnt', () => {
  const tm = play(createTeamMatch({ teams: mixedTeams(2), mode: 501, seed: 101 }));
  const data = JSON.parse(JSON.stringify(exportTeamMatch(tm)));
  delete data.teams[0].players[1].form;
  assert.throws(() => importTeamMatch(data), /Form fehlt/);
});

test('AP03: Ungültige Konfigurationen werden abgelehnt', () => {
  assert.throws(() => createTeamMatch({ teams: [
    { name: 'X', players: [{ name: 'x1', bot: 3 }], bot: 4 },
    { name: 'Y', players: ['y1'] }] }), /gemischtes Team zugleich/);
  assert.throws(() => createTeamMatch({ teams: [
    { name: 'X', players: [{ name: 'x1', bot: 3, type: 'unbekannt' }] },
    { name: 'Y', players: ['y1'] }] }), /Persönlichkeit unbekannt/);
  assert.throws(() => createTeamMatch({ teams: [
    { name: 'X', players: [{ name: 'x1', bot: 11 }] },
    { name: 'Y', players: ['y1'] }] }), /Stufe 1–10/);
  assert.throws(() => createTeamMatch({ teams: [
    { name: 'X', players: [{ name: 'x1' }] },
    { name: 'Y', players: [{ name: 'x1' }] }] }), /mehreren Teams/);
  assert.throws(() => createTeamMatch({ teams: [
    { name: 'X', players: [{ name: 'x1', type: 'safe' }] },
    { name: 'Y', players: ['y1'] }] }), /ohne Computerstufe/);
});

test('AP03: Leg-Grenze: gemischtes Team mit legs = 2 beendet ein Leg und zählt es', () => {
  const tm = play(createTeamMatch({ teams: mixedTeams(2), mode: 501, legs: { type: 'firstTo', n: 2 }, seed: 111 }));
  assert.equal(tm.match.finished, true);
  assert.ok(tm.match.legResults.length >= 2);
});

test('AP03: Altes Format mit Textnamen und Team-Stufe bleibt gültig (Regression)', () => {
  const tm = createTeamMatch({ teams: [{ name: 'A', players: ['x', 'y'], bot: 4 }, { name: 'B', players: ['z'] }], mode: 501, seed: 5 });
  assert.equal(tm.teams[0].mixed, false);
  assert.equal(importTeamMatch(JSON.parse(JSON.stringify(exportTeamMatch(tm)))).teams[0].bot, 4);
});
