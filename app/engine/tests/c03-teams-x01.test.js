import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTeamMatch, currentThrower, throwTeamDart, endTeamVisit, playTeamBotVisit, playerStats, exportTeamMatch, importTeamMatch } from '../src/engine/teams-x01.js';

const T3 = { num: 20, mult: 3 };
const teams = () => [{ name: 'Rot', players: ['Anna', 'Ben'] }, { name: 'Blau', players: ['Cem', 'Dana'] }];
const throwVisit = (tm, input) => { for (let i = 0; i < 3 && !tm.match.finished; i++) { throwTeamDart(tm, input); } return tm; };

test('C03: Wurfreihenfolge im Team wechselt je Aufnahme', () => {
  let tm = createTeamMatch({ teams: teams(), mode: 501, seed: 1 });
  const order = [];
  for (let k = 0; k < 4; k++) { order.push(currentThrower(tm)); tm = throwVisit(tm, T3); }
  assert.deepEqual(order, ['Anna', 'Cem', 'Ben', 'Dana']);
});

test('C03: Einzelstatistik je Spieler folgt aus den Aufnahmen des Teams', () => {
  let tm = createTeamMatch({ teams: teams(), mode: 501, seed: 1 });
  tm = throwVisit(tm, T3); tm = throwVisit(tm, T3); tm = throwVisit(tm, T3);
  const rows = playerStats(tm);
  const anna = rows.find((r) => r.name === 'Anna');
  const ben = rows.find((r) => r.name === 'Ben');
  assert.equal(anna.visits, 1);
  assert.equal(ben.visits, 1);
  assert.equal(anna.darts, 3);
  assert.equal(anna.points, 180);
  assert.equal(anna.average, 180);
});

test('C03: Team-Speicherstand wird importiert und geprüft', () => {
  let tm = createTeamMatch({ teams: teams(), mode: 501, seed: 1 });
  tm = throwVisit(tm, T3);
  const back = importTeamMatch(JSON.parse(JSON.stringify(exportTeamMatch(tm))));
  assert.deepEqual(back.teams, tm.teams);
  assert.equal(currentThrower(back), 'Cem');
});

test('C03: Manipulierte Teamnamen werden abgelehnt', () => {
  const tm = createTeamMatch({ teams: teams(), mode: 501, seed: 1 });
  const d = JSON.parse(JSON.stringify(exportTeamMatch(tm)));
  d.teams[0].name = 'Grün';
  assert.throws(() => importTeamMatch(d), /Team/);
});

test('C03: Ein Spieler darf nicht in zwei Teams sein; Teamgrößen 1–4', () => {
  assert.throws(() => createTeamMatch({ teams: [{ name: 'A', players: ['X'] }, { name: 'B', players: ['X'] }], seed: 1 }), /mehreren/);
  assert.throws(() => createTeamMatch({ teams: [{ name: 'A', players: [] }, { name: 'B', players: ['Y'] }], seed: 1 }), /1 bis 4/);
});

test('C03: Team mit Computer spielt über die Computer-Aufnahme', () => {
  let tm = createTeamMatch({ teams: [{ name: 'Mensch', players: ['A'] }, { name: 'Bot', players: ['B', 'C'], bot: 5 }], mode: 501, seed: 4 });
  tm = throwVisit(tm, { num: 20, mult: 1 }); // Mensch beendet, Bot ist dran
  playTeamBotVisit(tm);
  assert.ok(tm.match.log.length >= 4);
  assert.ok(playerStats(tm).some((r) => r.name === 'B' && r.darts > 0));
});
