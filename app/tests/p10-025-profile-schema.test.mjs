// 0.25.0 AP01: importierte Profile, Programme und Missionen werden vor der Übernahme geprüft.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';
import * as B from '../web/verified-backup.mjs';
import * as M from '../modules/src/index.mjs';

const preview = (source, current = S.fresh()) => B.previewVerifiedBackup(current, { next: source });
const program = (playerId = 'local-player') => M.createProgram({}, { programId: 'prog-' + playerId, playerId, asOf: '2026-12-20T12:00:00Z', weeks: 4 });

test('Freund mit der ID des eigenen Profils wird abgelehnt', () => {
  assert.throws(() => preview({ ...S.fresh(), friends: [{ id: 'local-player', name: 'Andere Person' }] }), /kollidiert mit dem eigenen Profil/);
});
test('Freund ohne Namen wird abgelehnt', () => {
  assert.throws(() => preview({ ...S.fresh(), friends: [{ id: 'x' }] }), /ohne gültigen Namen/);
  assert.throws(() => preview({ ...S.fresh(), friends: [{ id: 'x', name: '   ' }] }), /ohne gültigen Namen/);
});
test('Trainingsprogramm eines unbekannten Profils wird abgelehnt', () => {
  assert.throws(() => preview({ ...S.fresh(), trainingPrograms: [program('fremd')] }), /keinem bekannten Profil|Verwaiste|nicht gültig/);
});
test('Trainingsprogramm ohne Verknüpfungen oder mit ungültiger Wochenzahl wird abgelehnt', () => {
  assert.throws(() => preview({ ...S.fresh(), trainingPrograms: [Object.assign(program(), { links: undefined })] }), /ohne gültige Verknüpfungen/);
  assert.throws(() => preview({ ...S.fresh(), trainingPrograms: [Object.assign(program(), { weeks: 0 })] }), /ungültiger Wochenzahl/);
});
test('Trainingsprogramm eines bekannten Freundes wird übernommen', () => {
  const r = preview({ ...S.fresh(), friends: [{ id: 'f1', name: 'Vanessa' }], trainingPrograms: [program('f1')] });
  assert.equal(r.summary.trainingPrograms.added, 1);
});
test('Saison-Mission ohne gültige Saison-ID wird abgelehnt', () => {
  assert.throws(() => preview({ ...S.fresh(), seasonMissions: [{ seasonId: '' }] }), /ohne ID|ohne gültige Saison-ID/);
});
test('gültige Freunde werden weiterhin übernommen', () => {
  const r = preview({ ...S.fresh(), friends: [{ id: 'f1', name: 'Vanessa' }] });
  assert.equal(r.summary.friends.added, 1);
});
test('Ablehnung lässt den aktuellen Stand unverändert', () => {
  const current = S.fresh();
  const before = JSON.stringify(current);
  assert.throws(() => preview({ ...S.fresh(), friends: [{ id: 'local-player', name: 'X' }] }, current));
  assert.equal(JSON.stringify(current), before);
});
