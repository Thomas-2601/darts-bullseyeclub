// AP 04 PRO (0.11.2 → 0.11.3): Team-Average, Team-Checkout, Rückkampf, Pausieren und Fortsetzen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTeamMatch, throwTeamDart, endTeamVisit, playTeamBotVisit, currentIsComputer, playerStats,
  teamStats, rematchTeamMatch, exportTeamMatch, importTeamMatch } from '../src/engine/teams-x01.js';
import { exportMatch } from '../src/engine/x01.js';

const teams = () => [
  { name: 'Rot', players: [{ name: 'Anna' }, { name: 'Ben', bot: 5, type: 'scorer' }] },
  { name: 'Blau', players: [{ name: 'Cem', bot: 4, type: 'balanced' }, { name: 'Dora', bot: 6, type: 'finisher' }] },
];
function step(tm) {
  if (currentIsComputer(tm)) playTeamBotVisit(tm);
  else { throwTeamDart(tm, { num: 20, mult: 1 }); endTeamVisit(tm); }
}
function play(tm, guard = 20000) { let g = 0; while (!tm.match.finished) { if (g++ > guard) throw new Error('endlos'); step(tm); } return tm; }

test('AP04 PRO: Team-Average stimmt mit den Einzelstatistiken überein', () => {
  const tm = play(createTeamMatch({ teams: teams(), mode: 501, seed: 7 }));
  const ts = teamStats(tm);
  const rows = playerStats(tm);
  for (let i = 0; i < ts.length; i++) {
    const darts = rows.filter((r) => r.team === ts[i].name).reduce((a, r) => a + r.darts, 0);
    assert.equal(ts[i].darts, darts, `Darts ${ts[i].name}`);
    assert.equal(ts[i].average, Math.round((ts[i].points / ts[i].darts) * 300) / 100);
  }
});

test('AP04 PRO: Team-Checkout-Quote ist konsistent (Checkouts ≤ Versuche, Quote 0–100)', () => {
  const tm = play(createTeamMatch({ teams: teams(), mode: 501, seed: 8 }));
  for (const t of teamStats(tm)) {
    assert.ok(t.checkouts <= t.attempts);
    if (t.checkoutPct !== null) assert.ok(t.checkoutPct >= 0 && t.checkoutPct <= 100);
  }
});

test('AP04 PRO: Rückkampf behält Teams und Regeln, ändert nur den Seed', () => {
  const tm = createTeamMatch({ teams: teams(), mode: 301, start: 'straight', end: 'master', legs: { type: 'firstTo', n: 3 }, seed: 9 });
  const re = rematchTeamMatch(tm, { seed: 10 });
  assert.deepEqual(re.teams.map((t) => t.name), tm.teams.map((t) => t.name));
  const a = exportMatch(tm.match).config, b = exportMatch(re.match).config;
  assert.deepEqual(b.mode, a.mode);
  assert.deepEqual(b.legs, a.legs);
  assert.deepEqual(b.end, a.end);
  assert.equal(re.teams[1].members[1].form, tm.teams[1].members[1].form, 'Form bleibt erhalten');
});

test('AP04 PRO: Pausieren und Fortsetzen ergibt denselben Endstand wie ohne Pause', () => {
  const straight = play(createTeamMatch({ teams: teams(), mode: 501, seed: 11 }));
  const tm = createTeamMatch({ teams: teams(), mode: 501, seed: 11 });
  let n = 0;
  while (!tm.match.finished && n < 6) { step(tm); n++; }
  // Pause: speichern, neu laden, fortsetzen.
  const resumed = importTeamMatch(JSON.parse(JSON.stringify(exportTeamMatch(tm))));
  let g = 0;
  while (!resumed.match.finished) { if (g++ > 20000) throw new Error('endlos'); step(resumed); }
  assert.equal(JSON.stringify(exportMatch(resumed.match)), JSON.stringify(exportMatch(straight.match)));
});

test('AP04 PRO: Rückkampf ist ein eigenes, vollständiges Spiel', () => {
  const tm = play(createTeamMatch({ teams: teams(), mode: 501, seed: 12 }));
  const re = play(rematchTeamMatch(tm, { seed: 13 }));
  assert.equal(re.match.finished, true);
});
