// 0.23.0 AP01: Karriere-Ligen werden nur übernommen, wenn jedes Ergebnis den Engine-Regeln entspricht.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';
import * as B from '../web/verified-backup.mjs';
import * as CM from '../modules/src/career.mjs';
import * as E from '../engine/src/engine/index.js';

const endedAt = '2026-12-20T11:00:00Z';
const preview = (source, current = S.fresh()) => B.previewVerifiedBackup(current, { next: source });

function leagueWithResults() {
  let s = CM.createSeason({ careerId: 'career-1', playerId: 'local-player', playerName: 'Thomas', division: 1, seasonNo: 1, seed: 7, legsToWin: 1 });
  s = CM.simulateRoundBots(s, E, { endedAt }).competition;
  return s;
}

test('unveränderte Liga mit Ergebnissen wird übernommen', () => {
  const league = leagueWithResults();
  const done = league.fixtures.filter(f => f.result).length;
  assert.ok(done > 0, 'Testliga braucht mindestens ein Ergebnis');
  const r = preview({ ...S.fresh(), competitions: [league] });
  assert.equal(r.summary.competitions.added, 1);
  assert.deepEqual(r.db.competitions[0], league);
});

test('zweiter Import derselben Liga zählt als Duplikat', () => {
  const league = leagueWithResults();
  const src = { ...S.fresh(), competitions: [league] };
  const first = preview(src);
  const again = preview(src, first.db);
  assert.equal(again.summary.competitions.duplicates, 1);
  assert.equal(again.db.competitions.length, 1);
});

test('manipuliertes Ergebnis wird abgelehnt', () => {
  const league = leagueWithResults();
  const bad = structuredClone(league);
  const f = bad.fixtures.find(x => x.result);
  f.result.homeLegs = f.result.homeLegs + 1;
  assert.throws(() => preview({ ...S.fresh(), competitions: [bad] }), /Engine-Regeln|Invalid match result/);
});

test('gleiche ID mit anderem Stand ist ein Konflikt', () => {
  const league = leagueWithResults();
  const current = { ...S.fresh(), competitions: [structuredClone(league)] };
  const changed = structuredClone(league);
  changed.name = 'Geändert';
  assert.throws(() => preview({ ...S.fresh(), competitions: [changed] }, current), /ID-Konflikt: Wettbewerb/);
});
