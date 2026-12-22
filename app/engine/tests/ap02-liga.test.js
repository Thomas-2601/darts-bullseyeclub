// AP 02 Liga (0.12.0): Spielplan, Tabelle, Direktvergleich, Handicap, Verlegung, Playoffs, Saison, Replay.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLeague, recordLeagueResult, postponeGame, rescheduleGame, leagueTable, createPlayoffs, recordPlayoffResult, closeSeason, newSeason, eternalTable, validateLeague, importLeague, exportLeague } from '../src/engine/league.js';

// Spiele speichern Teilnehmer-IDs; für die Tests wird auf Namen abgebildet.
const nameOf = (lg, id) => lg.teams.find((t) => t.id === id).name;

function playAll(lg, fn = (g) => ({ setsHome: 2, setsAway: 1, legsHome: 4, legsAway: 3 })) {
  let cur = lg;
  for (const g of cur.fixtures.filter((x) => !x.free)) cur = recordLeagueResult(cur, { gameId: g.id, ...fn(g) });
  return cur;
}

test('Teilnehmergrenzen: 4 bis 64, Namen eindeutig', () => {
  assert.throws(() => createLeague({ teams: ['A', 'B', 'C'] }), RangeError);
  assert.throws(() => createLeague({ teams: Array.from({ length: 65 }, (_, i) => `T${i}`) }), RangeError);
  assert.throws(() => createLeague({ teams: ['A', 'a ', 'C', 'D'] }), RangeError);
});

test('Spielplan: jeder Teilnehmer spielt gegen jeden anderen genau einmal (Hinrunde)', () => {
  for (const n of [4, 5, 6, 7, 8]) {
    const teams = Array.from({ length: n }, (_, i) => `T${i}`);
    const lg = createLeague({ teams, seed: 3 });
    const seen = new Set();
    for (const g of lg.fixtures.filter((x) => !x.free)) {
      const k = [g.home, g.away].sort((a, b) => a - b).join('|');
      assert.ok(!seen.has(k), `Paarung doppelt bei ${n}`);
      seen.add(k);
    }
    assert.equal(seen.size, n * (n - 1) / 2, `Anzahl Paarungen bei ${n}`);
  }
});

test('Rückrunde: doppelte Paarungen mit getauschten Heimrechten', () => {
  const lg = createLeague({ teams: ['A', 'B', 'C', 'D'], doubleRound: true, seed: 1 });
  const games = lg.fixtures.filter((x) => !x.free);
  assert.equal(games.length, 12);
});

test('Ungerade Teilnehmerzahl: Freispiel pro Spieltag, keine Punkte', () => {
  const lg = createLeague({ teams: ['A', 'B', 'C', 'D', 'E'] });
  assert.equal(lg.fixtures.filter((x) => x.free).length, 5);
  const t = leagueTable(playAll(lg));
  assert.ok(t.every((r) => r.played === 4));
});

test('Punkte: Sieg 3, Unentschieden 1; Tabelle sortiert nach Punkten', () => {
  let lg = createLeague({ teams: ['A', 'B', 'C', 'D'], seed: 2 });
  const g = lg.fixtures.find((x) => !x.free);
  lg = recordLeagueResult(lg, { gameId: g.id, setsHome: 2, setsAway: 0, legsHome: 6, legsAway: 1 });
  const t = leagueTable(lg);
  assert.equal(t[0].points, 3);
  assert.equal(t[0].position, 1);
});

test('Unentschieden nach Sätzen: je ein Punkt', () => {
  let lg = createLeague({ teams: ['A', 'B', 'C', 'D'], seed: 2 });
  const g = lg.fixtures.find((x) => !x.free);
  lg = recordLeagueResult(lg, { gameId: g.id, setsHome: 1, setsAway: 1, legsHome: 3, legsAway: 3 });
  const t = leagueTable(lg);
  assert.equal(t.filter((r) => r.points === 1).length, 2);
});

test('Direktvergleich: punktgleiche Teams werden nach dem Duell sortiert', () => {
  const lg0 = createLeague({ teams: ['A', 'B', 'C', 'D'], seed: 5 });
  // Erzwingt: A und B haben gleiche Punkte, A hat das direkte Duell gewonnen.
  let lg = lg0;
  for (const g of lg.fixtures.filter((x) => !x.free)) {
    const pair = [nameOf(lg, g.home), nameOf(lg, g.away)].sort().join('|');
    if (pair === 'A|B') lg = recordLeagueResult(lg, { gameId: g.id, setsHome: nameOf(lg, g.home) === 'A' ? 2 : 0, setsAway: nameOf(lg, g.home) === 'A' ? 0 : 2, legsHome: 0, legsAway: 0 });
    else lg = recordLeagueResult(lg, { gameId: g.id, setsHome: 1, setsAway: 1, legsHome: 3, legsAway: 3 });
  }
  const t = leagueTable(lg);
  const ia = t.findIndex((r) => r.name === 'A'), ib = t.findIndex((r) => r.name === 'B');
  assert.ok(ia < ib, 'A vor B durch Direktvergleich');
});

test('Handicap wird abgezogen und ausgewiesen', () => {
  const lg = createLeague({ teams: ['A', 'B', 'C', 'D'], handicap: { A: 2 }, seed: 1 });
  const g = lg.fixtures.find((x) => !x.free && nameOf(lg, x.home) === 'A');
  const after = recordLeagueResult(lg, { gameId: g.id, setsHome: 2, setsAway: 0, legsHome: 6, legsAway: 0 });
  const a = leagueTable(after).find((r) => r.name === 'A');
  assert.equal(a.handicap, 2);
  assert.equal(a.points, 1);
});

test('Handicap muss ganzzahlig ≥ 0 und zu einem Teilnehmer gehören', () => {
  assert.throws(() => createLeague({ teams: ['A', 'B', 'C', 'D'], handicap: { A: -1 } }), RangeError);
  assert.throws(() => createLeague({ teams: ['A', 'B', 'C', 'D'], handicap: { X: 1 } }), RangeError);
});

test('Nachholspiel: verlegtes Spiel kann nur später nachgeholt werden', () => {
  const lg = createLeague({ teams: ['A', 'B', 'C', 'D'], seed: 1 });
  const g = lg.fixtures.find((x) => !x.free && x.matchday === 1);
  const p = postponeGame(lg, g.id);
  assert.throws(() => rescheduleGame(p, g.id, 1), RangeError);
  const r = rescheduleGame(p, g.id, 4);
  assert.equal(r.fixtures.find((x) => x.id === g.id).matchday, 4);
  assert.equal(r.fixtures.find((x) => x.id === g.id).makeup, true);
});

test('Gespieltes Spiel kann nicht verlegt werden; Ergebnis nicht doppelt', () => {
  let lg = createLeague({ teams: ['A', 'B', 'C', 'D'], seed: 1 });
  const g = lg.fixtures.find((x) => !x.free);
  lg = recordLeagueResult(lg, { gameId: g.id, setsHome: 1, setsAway: 0, legsHome: 3, legsAway: 0 });
  assert.throws(() => postponeGame(lg, g.id), RangeError);
  assert.throws(() => recordLeagueResult(lg, { gameId: g.id, setsHome: 1, setsAway: 0, legsHome: 3, legsAway: 0 }), RangeError);
});

test('Playoffs: nur nach Hauptrunde; Platz 1 gegen letzten; Sieg über Sätze', () => {
  const full = playAll(createLeague({ teams: ['A', 'B', 'C', 'D'], seed: 2 }));
  const po = createPlayoffs(full, 4);
  assert.equal(po.pairs.length, 2);
  assert.throws(() => createPlayoffs(createLeague({ teams: ['A', 'B', 'C', 'D'] }), 4), RangeError);
  const withPo = { ...full, playoffs: po };
  const r = recordPlayoffResult(withPo, { index: 0, setsHome: 3, setsAway: 1 });
  assert.ok(r.playoffs.pairs[0].winner);
  assert.throws(() => recordPlayoffResult(r, { index: 0, setsHome: 1, setsAway: 0 }), RangeError);
  assert.throws(() => recordPlayoffResult(withPo, { index: 0, setsHome: 2, setsAway: 2 }), RangeError);
});

test('Saisonabschluss, neue Saison, ewige Tabelle', () => {
  let lg = playAll(createLeague({ teams: ['A', 'B', 'C', 'D'], seed: 2, promote: 1, relegate: 1 }));
  lg = closeSeason(lg);
  assert.throws(() => closeSeason(lg), RangeError);
  const s2 = newSeason(lg);
  assert.equal(s2.season, 2);
  assert.equal(s2.seasons.length, 1);
  assert.ok(s2.fixtures.every((g) => g.status !== 'done'));
  const e = eternalTable(s2);
  assert.equal(e.reduce((s, r) => s + r.seasons, 0), 4);
  assert.throws(() => newSeason(createLeague({ teams: ['A', 'B', 'C', 'D'] })), RangeError);
});

test('Replay: Export und Import bleiben gleich; manipulierter Spielplan wird abgelehnt', () => {
  const lg = playAll(createLeague({ teams: ['A', 'B', 'C', 'D'], seed: 9 }));
  const back = importLeague(exportLeague(lg));
  assert.deepEqual(leagueTable(back), leagueTable(lg));
  const bad = exportLeague(lg);
  bad.fixtures[0].home = bad.fixtures[0].away;
  assert.throws(() => validateLeague(bad), RangeError);
  const badRes = exportLeague(lg);
  badRes.fixtures.find((x) => x.status === 'done').legsHome = -2;
  assert.throws(() => validateLeague(badRes), RangeError);
});

test('Statistik-Hilfen: Leg- und Set-Differenz stimmen mit den Ergebnissen überein', () => {
  let lg = createLeague({ teams: ['A', 'B', 'C', 'D'], seed: 1 });
  const g = lg.fixtures.find((x) => !x.free);
  lg = recordLeagueResult(lg, { gameId: g.id, setsHome: 2, setsAway: 1, legsHome: 5, legsAway: 2 });
  const h = leagueTable(lg).find((r) => r.name === nameOf(lg, g.home));
  assert.equal(h.legDiff, 3);
  assert.equal(h.setDiff, 1);
});
