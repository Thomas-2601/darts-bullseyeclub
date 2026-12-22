// 0.21.0 AP01: beschädigte und übergroße Sicherungen werden abgelehnt, ohne den aktuellen Stand zu verändern.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';
import * as B from '../web/verified-backup.mjs';

const preview = (source, current = S.fresh()) => B.previewVerifiedBackup(current, { next: source });

test('Liste statt Array wird abgelehnt', () => {
  const src = { ...S.fresh(), matches: 'kaputt' };
  assert.throws(() => preview(src), /Ungültige Liste: matches/);
});
test('übergroße Liste wird abgelehnt', () => {
  const src = { ...S.fresh(), matches: new Array(10001).fill(null) };
  assert.throws(() => preview(src), /Ungültige Liste: matches/);
});
test('Match ohne ID oder mit doppelter ID wird abgelehnt', () => {
  const src = { ...S.fresh(), matches: [{ record: {} }] };
  assert.throws(() => preview(src), /Fehlende oder doppelte ID/);
});
test('aktueller Stand bleibt nach abgelehntem Import unverändert', () => {
  const current = S.fresh();
  const before = JSON.stringify(current);
  assert.throws(() => preview({ ...S.fresh(), matches: 'kaputt' }, current));
  assert.equal(JSON.stringify(current), before);
});
