// 0.26.0 AP01: Trainingsprogramme mit echten Fixtures (createProgram/createSession) und geprüften Verknüpfungen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';
import * as B from '../web/verified-backup.mjs';
import * as M from '../modules/src/index.mjs';

const date = '2026-12-20T12:00:00Z';
const preview = (source, current = S.fresh()) => B.previewVerifiedBackup(current, { next: source });
const program = (playerId = 'local-player') => M.createProgram({}, { programId: 'prog-1', playerId, asOf: date, weeks: 4 });
function session(b, id = 's1', playerId = 'local-player') {
  let s = M.createSession(b.mode, { id, playerId, seed: 1, startedAt: date, options: b.options });
  for (let i = 0; i < 30; i++) s = M.recordDart(s, 'T20');
  return M.completeSession(s, date);
}

test('Programm mit echter, geprüfter Verknüpfung wird übernommen', () => {
  const p0 = program(), b = p0.sessions[0].blocks[0], s = session(b);
  const p = M.linkProgramTraining(p0, b.id, s);
  const r = preview({ ...S.fresh(), trainingSessionsV1: [s], trainingPrograms: [p] });
  assert.equal(r.summary.trainingPrograms.added, 1);
  assert.equal(r.db.trainingPrograms[0].links[b.id], s.id);
});
test('Programm ohne Verknüpfungen wird übernommen', () => {
  const r = preview({ ...S.fresh(), trainingPrograms: [program()] });
  assert.equal(r.summary.trainingPrograms.added, 1);
});
test('verwaiste Verknüpfung wird abgelehnt', () => {
  const p0 = program(), b = p0.sessions[0].blocks[0], s = session(b);
  const p = M.linkProgramTraining(p0, b.id, s);
  assert.throws(() => preview({ ...S.fresh(), trainingPrograms: [p] }), /Verwaiste Trainings-Verknüpfung/);
});
test('Verknüpfung auf fremdes Training wird abgelehnt', () => {
  const p0 = program(), b = p0.sessions[0].blocks[0], s = session(b, 's1', 'fremd');
  const p = structuredClone(p0);
  p.links[b.id] = s.id;
  assert.throws(() => preview({ ...S.fresh(), trainingSessionsV1: [s], trainingPrograms: [p] }), /Verwaiste Trainings-Verknüpfung|Verknüpfung nicht gültig/);
});
test('unbekannte Übung in Verknüpfungen wird abgelehnt', () => {
  const p0 = program(), b = p0.sessions[0].blocks[0], s = session(b);
  const p = structuredClone(p0);
  p.links['gibt-es-nicht'] = s.id;
  assert.throws(() => preview({ ...S.fresh(), trainingSessionsV1: [s], trainingPrograms: [p] }), /unbekannte Übung/);
});
test('Programm mit ungültiger Wochenzahl wird abgelehnt', () => {
  const p = structuredClone(program());
  p.weeks = 5;
  assert.throws(() => preview({ ...S.fresh(), trainingPrograms: [p] }), /ungültigem Plan/);
});
test('Ablehnung lässt den aktuellen Stand unverändert', () => {
  const current = S.fresh(), before = JSON.stringify(current);
  const p0 = program(), b = p0.sessions[0].blocks[0], s = session(b);
  assert.throws(() => preview({ ...S.fresh(), trainingPrograms: [M.linkProgramTraining(p0, b.id, s)] }, current));
  assert.equal(JSON.stringify(current), before);
});
