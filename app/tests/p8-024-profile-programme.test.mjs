// 0.24.0 AP01: Freunde/Profile, Trainingsprogramme und Saison-Missionen werden additiv übernommen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';
import * as B from '../web/verified-backup.mjs';
import * as M from '../modules/src/index.mjs';
import * as CM from '../modules/src/career.mjs';
// 0.27.1: Saison-Missionen brauchen eine vorhandene Liga-Saison.
const SEASON = CM.createSeason({ careerId: 'career-1', playerId: 'local-player', playerName: 'Thomas', division: 1, seasonNo: 1, seed: 3, legsToWin: 1 });

const preview = (source, current = S.fresh()) => B.previewVerifiedBackup(current, { next: source });
const friend = (id, extra = {}) => ({ id, name: 'Freund ' + id, ...extra });

test('Freunde/Profile werden übernommen und beim zweiten Import nicht verdoppelt', () => {
  const src = { ...S.fresh(), friends: [friend('f1'), friend('f2')] };
  const first = preview(src);
  assert.equal(first.summary.friends.added, 2);
  const again = preview(src, first.db);
  assert.equal(again.summary.friends.duplicates, 2);
  assert.equal(again.db.friends.length, 2);
});

test('Trainingsprogramme und Saison-Missionen werden additiv übernommen', () => {
  const src = { ...S.fresh(), trainingPrograms: [M.createProgram({}, { programId: 'p1', playerId: 'local-player', asOf: '2026-12-20T12:00:00Z', weeks: 4 })], competitions: [SEASON], seasonMissions: [{ seasonId: SEASON.id, title: 'Ziel' }] };
  const r = preview(src);
  assert.equal(r.summary.trainingPrograms.added, 1);
  assert.equal(r.summary.seasonMissions.added, 1);
  assert.equal(r.db.trainingPrograms.length, 1);
});

test('gleiche ID mit anderem Inhalt ist ein Konflikt und lässt den Stand unverändert', () => {
  const current = { ...S.fresh(), friends: [friend('f1')] };
  const before = JSON.stringify(current);
  assert.throws(() => preview({ ...S.fresh(), friends: [friend('f1', { name: 'Anders' })] }, current), /ID-Konflikt: friends f1/);
  assert.equal(JSON.stringify(current), before);
});

test('Eintrag ohne ID wird mit Grund abgelehnt', () => {
  assert.throws(() => preview({ ...S.fresh(), trainingPrograms: [{ title: 'ohne ID' }] }), /Ungültiger Eintrag ohne ID: trainingPrograms/);
});

test('Gruppenturniere bleiben ausgewiesen und werden nicht still übernommen', () => {
  const r = preview({ ...S.fresh(), groupCups: [{ id: 'g1' }] });
  assert.equal(r.skipped.groupCups, 1);
});

test('Saison-Missionen sind je seasonId eindeutig: gleicher Inhalt Duplikat, anderer Inhalt Konflikt', () => {
  const src = { ...S.fresh(), competitions: [SEASON], seasonMissions: [{ seasonId: SEASON.id, title: 'Ziel' }] };
  const first = preview(src);
  assert.equal(first.summary.seasonMissions.added, 1);
  assert.equal(preview(src, first.db).summary.seasonMissions.duplicates, 1);
  const changed = { ...S.fresh(), competitions: [SEASON], seasonMissions: [{ seasonId: SEASON.id, title: 'Anders' }] };
  assert.throws(() => preview(changed, first.db), /ID-Konflikt: seasonMissions/);
});
