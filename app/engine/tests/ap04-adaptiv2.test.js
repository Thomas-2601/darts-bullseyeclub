// AP 04: adaptLevel2 (adaptive Schwierigkeit 2.0).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adaptLevel2, MIN_CONFIDENCE, FULL_CONFIDENCE_VISITS } from '../src/engine/adaptive2.js';
import { adaptLevel } from '../src/engine/adaptive.js';

const m = (average, visits = 40, won = true) => ({ average, visits, won });
const run = (history, extra = {}) => adaptLevel2({ current: 5, history, ...extra });

test('AP04: zu wenige Matches → keine Änderung', () => {
  const r = run([m(90), m(90)]);
  assert.equal(r.changed, false);
  assert.match(r.reason, /zu wenige Matches/);
});

test('AP04: kleine Stichprobe (wenige Aufnahmen) → keine Änderung trotz hoher Werte', () => {
  const h = [m(120, 5), m(120, 5), m(120, 5), m(120, 5)];
  const r = run(h);
  assert.equal(r.changed, false);
  assert.match(r.reason, /Stichprobe zu klein/);
  assert.ok(r.samples.confidence < MIN_CONFIDENCE);
});

test('AP04: ausreichende Daten, starke Leistung → höchstens eine Stufe nach oben', () => {
  const h = Array.from({ length: 10 }, () => m(105, 30));
  const r = run(h);
  assert.equal(r.changed, true);
  assert.equal(r.level, 6);
});

test('AP04: schwache Leistung → eine Stufe nach unten, nie mehr', () => {
  const h = Array.from({ length: 10 }, () => m(20, 30));
  const r = run(h, { current: 7 });
  assert.equal(r.level, 6);
  assert.equal(run(h, { current: 1 }).level, 1, 'Untergrenze');
});

test('AP04: Grenzstufe 10 bleibt 10', () => {
  const h = Array.from({ length: 10 }, () => m(180, 30));
  const r = run(h, { current: 10 });
  assert.equal(r.level, 10);
  assert.equal(r.changed, false);
});

test('AP04: Ausreißer werden begrenzt und zählen ausgewiesen', () => {
  const base = Array.from({ length: 9 }, () => m(50, 30));
  const r = run([...base, m(180, 30)], { current: 5 });
  assert.ok(r.samples.outliersClamped >= 1);
  assert.ok(r.samples.average20 < 70, 'einzelner Ausreißer dominiert nicht');
});

test('AP04: manuelle Stärke wird nicht überschrieben', () => {
  const h = Array.from({ length: 10 }, () => m(180, 30));
  const r = run(h, { manual: true });
  assert.equal(r.changed, false);
  assert.equal(r.manual, true);
});

test('AP04: laufendes Match ändert nichts', () => {
  const h = Array.from({ length: 10 }, () => m(180, 30));
  const r = run(h, { matchInProgress: true });
  assert.equal(r.changed, false);
});

test('AP04: Totband verhindert Wechsel bei Mittelwerten nahe der Zielmitte', () => {
  // Stufe 5 Mitte liegt bei (55+65)/2 = 60.
  const h = Array.from({ length: 10 }, () => m(61, 30));
  assert.equal(run(h).changed, false);
});

test('AP04: Kennzahlen werden angegeben (Checkout, Sieg, Form)', () => {
  const h = Array.from({ length: 10 }, (_, i) => ({ average: 60, visits: 30, won: i % 2 === 0, checkoutAttempts: 4, checkoutHits: 1 }));
  const r = run(h);
  assert.equal(r.samples.checkoutRate, 25);
  assert.equal(r.samples.winRate10, 50);
  assert.equal(r.samples.form, 0);
});

test('AP04: Eingabefehler werden abgelehnt', () => {
  assert.throws(() => run([{ average: 200, visits: 3, won: true }]), RangeError);
  assert.throws(() => run([{ average: 50, visits: 0, won: true }]), RangeError);
  assert.throws(() => run([{ average: 50, visits: 3 }]), TypeError);
  assert.throws(() => run([{ average: 50, visits: 3, won: true, checkoutAttempts: 1, checkoutHits: 2 }]), RangeError);
  assert.throws(() => adaptLevel2({ current: 11, history: [] }), RangeError);
});

test('AP04: Sicherheitsabstand: Aussagekraft wächst mit Aufnahmen', () => {
  const h = Array.from({ length: 20 }, () => m(60, 10));
  const r = run(h);
  assert.equal(r.samples.confidence, 1, `20 Matches × 10 Aufnahmen im 20er-Fenster ergeben ≥ ${FULL_CONFIDENCE_VISITS}`);
});

test('AP04: Regression – alte adaptLevel-Funktion unverändert', () => {
  const r = adaptLevel({ current: 5, history: Array.from({ length: 10 }, () => ({ average: 105, visits: 30, botLevel: 5 })) });
  assert.equal(r.level, 6);
});

test('AP04 v0.11.2: First-9 wird ausgewiesen, wenn vorhanden', () => {
  const h = Array.from({ length: 10 }, () => ({ average: 60, visits: 30, won: true, first9: 66 }));
  assert.equal(run(h).samples.first9, 66);
  assert.equal(run(Array.from({ length: 10 }, () => m(60))).samples.first9, null);
});

test('AP04 v0.11.2: stark schwankende Leistung senkt Aussagekraft und verhindert Wechsel', () => {
  const h = Array.from({ length: 10 }, (_, i) => m(i % 2 ? 30 : 110, 60));
  const r = run(h);
  assert.equal(r.samples.unsteady, true);
  assert.equal(r.changed, false);
  assert.match(r.reason, /schwankt/);
  assert.equal(r.samples.confidence, 1);
});

test('AP04 v0.11.2: Entwicklung über die Zeit wird als Steigung ausgewiesen', () => {
  const h = Array.from({ length: 10 }, (_, i) => m(40 + i * 2, 30));
  assert.ok(run(h).samples.trend > 1.5);
  assert.ok(run(Array.from({ length: 10 }, () => m(50, 30))).samples.trend === 0);
});

test('AP04 v0.11.2: ungültiges first9 wird abgelehnt', () => {
  assert.throws(() => run([{ average: 50, visits: 3, won: true, first9: 200 }]), RangeError);
});
