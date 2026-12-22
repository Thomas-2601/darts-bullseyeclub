// 0.27.0 AP01: Karrierenliga-Spielpläne werden beim Import aus den Saison-Parametern nachgerechnet.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';
import * as B from '../web/verified-backup.mjs';
import * as CM from '../modules/src/career.mjs';
import * as E from '../engine/src/engine/index.js';

const endedAt = '2026-12-20T11:00:00Z';
const preview = (source) => B.previewVerifiedBackup(S.fresh(), { next: source });
function league() {
  let s = CM.createSeason({ careerId: 'career-1', playerId: 'local-player', playerName: 'Thomas', division: 2, seasonNo: 3, seed: 11, legsToWin: 1, doubleRound: true });
  return CM.simulateRoundBots(s, E, { endedAt }).competition;
}

test('unveränderter Spielplan mit Ergebnissen wird übernommen', () => {
  const r = preview({ ...S.fresh(), competitions: [league()] });
  assert.equal(r.summary.competitions.added, 1);
});

test('vertauschte Heim- und Auswärtspaarung wird abgelehnt', () => {
  const c = league();
  const f = c.fixtures[0];
  c.fixtures[0] = { ...f, home: f.away, away: f.home };
  assert.throws(() => preview({ ...S.fresh(), competitions: [c] }), /Spielplan stimmt nicht/);
});

test('ein fehlendes Spiel im Plan wird abgelehnt', () => {
  const c = league();
  c.fixtures.pop();
  assert.throws(() => preview({ ...S.fresh(), competitions: [c] }), /Spielplan stimmt nicht/);
});

test('ungültige Saison-Parameter werden mit Grund abgelehnt', () => {
  const c = league();
  c.division = 99;
  assert.throws(() => preview({ ...S.fresh(), competitions: [c] }), /Liga-Parameter ungültig/);
});

function cupWithRound(season) {
  let cup = CM.createCup({ season, cupId: 'cup', legsToWin: 1 });
  for (const f of cup.fixtures) {
    if (f.home === 'local-player' || f.away === 'local-player') continue;
    cup = CM.simulateBotFixture(cup, f.id, E, { endedAt }).competition;
  }
  return cup;
}

test('Pokal mit Saison und gespielter Runde wird übernommen', () => {
  const s = league();
  const cup = cupWithRound(s);
  const r = preview({ ...S.fresh(), competitions: [s, cup] });
  assert.equal(r.summary.competitions.added, 2);
});

test('Pokal ohne zugehörige Saison wird abgelehnt', () => {
  const cup = cupWithRound(league());
  assert.throws(() => preview({ ...S.fresh(), competitions: [cup] }), /Pokal ohne zugehörige Saison/);
});

test('ein vertauschter Pokal-Sieger wird abgelehnt', () => {
  const s = league();
  const cup = cupWithRound(s);
  const i = cup.fixtures.findIndex(f => f.result);
  const r = cup.fixtures[i].result;
  cup.fixtures[i] = { ...cup.fixtures[i], result: { ...r, winnerId: r.winnerId === cup.fixtures[i].home ? cup.fixtures[i].away : cup.fixtures[i].home } };
  assert.throws(() => preview({ ...S.fresh(), competitions: [s, cup] }), /Pokal|Partie|Ergebnis/);
});

// Grenze: der Zeitstempel eines Ergebnisses (endedAt) ist Eingabe, kein abgeleiteter Wert. Er wird nicht geprüft.

