// 0.19.0 P0: Backup-Import für Schweizer Turniere – Übernahme, Idempotenz, Konflikt, Manipulation.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';
import * as B from '../web/verified-backup.mjs';
import * as V from '../web/swiss-view.mjs';

function sampleTournament(id = 'sw-a', name = 'Clubabend') {
  let rec = V.newSwissRecord({ name, namesText: 'Anna\nBen\nCara\nDirk', rounds: 2, seed: 9, id });
  rec = V.nextRound(rec);
  for (const p of V.openPairs(rec.t)) rec = V.enterResult(rec, { pair: p.value, legsA: 3, legsB: 1 });
  return rec;
}
const preview = (rec, dest = S.fresh()) => B.previewVerifiedBackup(dest, { next: { ...S.fresh(), swissTournaments: [rec] } });

test('Schweizer Turnier wird aus dem Backup übernommen', () => {
  const rec = sampleTournament();
  const p = preview(rec);
  assert.equal(p.db.swissTournaments.length, 1);
  assert.equal(p.db.swissTournaments[0].id, 'sw-a');
  assert.equal(p.summary.swissTournaments.added, 1);
  assert.deepEqual(p.db.swissTournaments[0].t.matches.length, rec.t.matches.length);
});

test('Mehrfachimport desselben Turniers erzeugt keine Duplikate', () => {
  const rec = sampleTournament();
  const once = preview(rec);
  const twice = B.previewVerifiedBackup(once.db, { next: { ...S.fresh(), swissTournaments: [rec] } });
  assert.equal(twice.db.swissTournaments.length, 1);
  assert.equal(twice.summary.swissTournaments.duplicates, 1);
  assert.equal(twice.summary.swissTournaments.added, 0);
});

test('Gleiche ID mit anderem Inhalt wird als Konflikt abgelehnt', () => {
  const dest = { ...S.fresh(), swissTournaments: [sampleTournament('sw-a', 'Anderer Name')] };
  assert.throws(() => preview(sampleTournament('sw-a', 'Clubabend'), dest), /ID-Konflikt/);
});

test('Ungültige Ergebnisse (Unentschieden in gespielter Partie) werden abgelehnt', () => {
  const rec = sampleTournament();
  const bad = JSON.parse(JSON.stringify(rec));
  bad.t.matches[0].legsA = 2; bad.t.matches[0].legsB = 2;
  assert.throws(() => preview(bad));
});

test('Ein vertauschtes, aber gültiges Ergebnis wird übernommen (Tabelle wird aus den Partien berechnet)', () => {
  const rec = sampleTournament();
  const other = JSON.parse(JSON.stringify(rec));
  other.t.matches[0].legsA = 1; other.t.matches[0].legsB = 3;
  assert.doesNotThrow(() => preview(other));
});

test('Bestehende Daten bleiben erhalten (Doppel-K.o., andere Listen)', () => {
  const dest = { ...S.fresh(), friends: [{ id: 'f1', name: 'Freund' }] };
  const p = preview(sampleTournament(), dest);
  assert.deepEqual(p.db.friends, dest.friends);
});

test('Leere Sicherung ohne Schweizer Turniere ändert das Format nicht', () => {
  const p = B.previewVerifiedBackup(S.fresh(), { next: S.fresh() });
  assert.equal('swissTournaments' in p.db, false);
});
