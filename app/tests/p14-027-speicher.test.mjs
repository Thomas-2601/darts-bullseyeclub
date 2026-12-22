// 0.27.1 AP01: Speicher voll, unbekannte Versionen, Neustart und Saison-Missionen ohne Saison.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';
import * as R from '../web/release-safety.mjs';
import * as B from '../web/verified-backup.mjs';
import * as CM from '../modules/src/career.mjs';

function memory(initial = null, { quotaAfter = Infinity } = {}) {
  const m = new Map(initial === null ? [] : [[S.KEY, initial]]);
  let writes = 0;
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem(k, v) {
      if (writes >= quotaAfter) { const e = new Error('full'); e.name = 'QuotaExceededError'; throw e; }
      writes++; m.set(k, v);
    },
    raw: () => m.get(S.KEY) ?? null,
  };
}

test('voller Speicher: Fehler mit Hinweis, alter Stand bleibt erhalten', () => {
  const st = memory(null, { quotaAfter: 0 });
  const session = R.openLocalSession(st);
  assert.throws(() => session.commit({ ...S.fresh(), profile: { id: 'local-player', name: 'Neu' } }), /Speicher voll/);
  assert.equal(st.raw(), null);
});

test('Neustart liest denselben Stand zurück', () => {
  const st = memory();
  const next = { ...S.fresh(), profile: { id: 'local-player', name: 'Thomas' } };
  R.openLocalSession(st).commit(next);
  assert.deepEqual(R.openLocalSession(st).initial, next);
});

test('unbekannte Speicherversion wird nicht überschrieben', () => {
  const raw = JSON.stringify({ version: 2, profile: { id: 'x', name: 'x' } });
  const st = memory(raw);
  assert.throws(() => R.openLocalSession(st));
  assert.equal(st.raw(), raw);
});

test('Saison-Mission ohne vorhandene Saison wird abgelehnt', () => {
  const season = CM.createSeason({ careerId: 'career-1', playerId: 'local-player', playerName: 'Thomas', division: 1, seasonNo: 1, seed: 3, legsToWin: 1 });
  const mission = { id: 'm1', seasonId: 'career-1:season:9', createdAt: '2026-12-20T10:00:00Z' };
  const src = { ...S.fresh(), competitions: [season], seasonMissions: [mission] };
  assert.throws(() => B.previewVerifiedBackup(S.fresh(), { next: src }), /Saison-Mission ohne Saison/);
});

test('Saison-Mission zu vorhandener Liga wird übernommen', async () => {
  const M = await import('../modules/src/index.mjs');
  const season = CM.createSeason({ careerId: 'career-1', playerId: 'local-player', playerName: 'Thomas', division: 1, seasonNo: 1, seed: 3, legsToWin: 1, ladderVersion: 2 });
  const mission = M.createSeasonMission(season, { createdAt: '2026-12-20T10:00:00Z', targetRank: 3, targetWins: 5, average: 60, checkout: 30 });
  const src = { ...S.fresh(), competitions: [season], seasonMissions: [mission] };
  const r = B.previewVerifiedBackup(S.fresh(), { next: src });
  assert.equal(r.summary.seasonMissions.added, 1);
});
