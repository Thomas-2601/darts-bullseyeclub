// ST-02 (Zufall) und ST-03 (Validierung) für die kontinuierliche Zielstärke.
// Schwellen sind vorab festgelegt. Sie beschreiben Verteilung und Folgen, keine Spielstärke.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hash01, levelForVisit, mixFor, targetFromProfile, adjustTarget, MAX_STEP_PER_MATCH, STRENGTH_MIN, STRENGTH_MAX } from '../src/engine/strength.js';

function sequences(target, seeds, visits) {
  const out = [];
  for (let sd = 0; sd < seeds; sd++) {
    const seq = [];
    for (let v = 1; v <= visits; v++) seq.push(levelForVisit(target, sd, v));
    out.push(seq);
  }
  return out;
}

test('ST-02 Audit: Seeds 0–999, 12 Aufnahmen, Ziel 45 — einseitige Folgen nahe Erwartung (alt: 449)', () => {
  const seqs = sequences(45, 1000, 12);
  const oneSided = seqs.filter((s) => new Set(s).size === 1).length;
  // Erwartung bei Gewicht 0,5: 2·0,5^12·1000 ≈ 0,5. Schwelle 5 lässt Zufallsschwankung zu.
  assert.ok(oneSided <= 5, `einseitig: ${oneSided}`);
});

test('ST-02 Wechselrate nahe 50 % bei Gewicht 0,5 (alt: 5,95 %)', () => {
  const seqs = sequences(45, 1000, 12);
  let changes = 0, pairs = 0;
  for (const s of seqs) for (let i = 1; i < s.length; i++) { pairs++; if (s[i] !== s[i - 1]) changes++; }
  const rate = changes / pairs;
  assert.ok(rate > 0.45 && rate < 0.55, `Wechselrate ${rate}`);
});

test('ST-02 kurze Fenster (5, 10, 12, 20 Aufnahmen): Anzahl einseitiger Fenster passt zur Erwartung 2·0,5^L·N', () => {
  // Statistischer Test: Erwartung bei Gewicht 0,5 ist N·2·0,5^L. Toleranz 4 Standardabweichungen plus 5.
  for (const win of [5, 10, 12, 20]) {
    const seqs = sequences(45, 1000, win);
    const oneSided = seqs.filter((s) => new Set(s).size === 1).length;
    const expected = 1000 * 2 * 0.5 ** win;
    const tol = 4 * Math.sqrt(expected) + 5;
    assert.ok(Math.abs(oneSided - expected) <= tol, `Fenster ${win}: ${oneSided} vs ${expected.toFixed(2)} (Toleranz ${tol.toFixed(1)})`);
  }
});

test('ST-02 Autokorrelation Lag 1 nahe 0 über ein langes Fenster (20000 Aufnahmen, Seed 3)', () => {
  const s = [];
  for (let v = 1; v <= 20000; v++) s.push(levelForVisit(45, 3, v));
  const mean = s.reduce((a, b) => a + b, 0) / s.length;
  let num = 0, den = 0;
  for (let i = 0; i < s.length; i++) den += (s[i] - mean) ** 2;
  for (let i = 1; i < s.length; i++) num += (s[i] - mean) * (s[i - 1] - mean);
  const r1 = num / den;
  assert.ok(Math.abs(r1) < 0.03, `Lag-1 ${r1}`);
});

test('ST-02 Zielgewichte: Anteil oberer Stufe folgt dem Gewicht über mehrere Seeds', () => {
  for (const target of [22, 37, 61, 88]) {
    const m = mixFor(target);
    let up = 0;
    for (let sd = 0; sd < 6; sd++) for (let v = 1; v <= 3000; v++) if (levelForVisit(target, sd * 7919, v) === m.upper) up++;
    const share = up / (6 * 3000);
    assert.ok(Math.abs(share - m.weight) < 0.02, `Ziel ${target}: ${share} vs ${m.weight}`);
  }
});

test('ST-02 hash01 liegt in [0,1) und ist deterministisch', () => {
  for (let v = 1; v <= 500; v++) {
    const x = hash01(12345, v);
    assert.ok(x >= 0 && x < 1);
    assert.equal(x, hash01(12345, v));
  }
});

test('ST-03 Ungültige Seeds, Aufnahmen, Ziele und Modi werden abgelehnt', () => {
  for (const bad of [-1, 1.5, 2 ** 32, NaN, Infinity, '5', null]) assert.throws(() => hash01(bad, 1), RangeError, `Seed ${bad}`);
  for (const bad of [0, -3, 1.2, '1', NaN]) assert.throws(() => hash01(1, bad), RangeError, `Aufnahme ${bad}`);
  for (const bad of ['45', NaN, Infinity, null, undefined]) assert.throws(() => mixFor(bad), TypeError, `Ziel ${bad}`);
});

test('ST-03 targetFromProfile(\'40\',\'plus5\') wird abgelehnt statt \'405\' zu liefern; Prototyp-Modi werden abgelehnt', () => {
  assert.throws(() => targetFromProfile('40', 'plus5'), TypeError);
  assert.throws(() => targetFromProfile(40, 'constructor'), RangeError);
  assert.throws(() => targetFromProfile(40, '__proto__'), RangeError);
  assert.equal(targetFromProfile(40, 'plus5'), 45);
});

test('ST-03 adjustTarget mit NaN, Infinity und Strings wird abgelehnt (alt: NaN)', () => {
  assert.throws(() => adjustTarget({ current: 40, proposed: NaN }), TypeError);
  assert.throws(() => adjustTarget({ current: Infinity, proposed: 40 }), TypeError);
  assert.throws(() => adjustTarget({ current: '40', proposed: 41 }), TypeError);
  assert.throws(() => adjustTarget({ current: 40, proposed: 41, manual: 'ja' }), TypeError);
});

test('ST-03 Grenzen und Schrittlimit: Ziel bleibt in 20–110, höchstens 5 Punkte pro Match', () => {
  assert.equal(adjustTarget({ current: 50, proposed: 500 }).target, 50 + MAX_STEP_PER_MATCH);
  assert.equal(adjustTarget({ current: 109, proposed: 500 }).target, STRENGTH_MAX);
  assert.equal(adjustTarget({ current: 21, proposed: -500 }).target, STRENGTH_MIN);
  assert.equal(adjustTarget({ current: 50, proposed: 52, matchInProgress: true }).changed, false);
  assert.equal(adjustTarget({ current: 50, proposed: 52, manual: true }).changed, false);
});

import { profileFromVisits, MIN_VISITS, NEUTRAL_FALLBACK } from '../src/engine/strength.js';
test('ST-03 Profil: unter der Mindeststichprobe kein Profilwert, sondern neutraler Fallback', () => {
  const r = profileFromVisits(Array(MIN_VISITS - 1).fill(60));
  assert.equal(r.measured, false);
  assert.equal(r.target, NEUTRAL_FALLBACK);
});
test('ST-03 Profil: ab Mindeststichprobe Mittelwert mit Standardfehler; Eingaben werden geprüft', () => {
  const pts = Array.from({ length: 60 }, (_, i) => 40 + (i % 10));
  const r = profileFromVisits(pts);
  assert.equal(r.measured, true);
  assert.ok(Math.abs(r.mean - 44.5) < 0.01);
  assert.ok(r.standardError > 0);
  assert.throws(() => profileFromVisits([NaN, 1, 2]), RangeError);
  assert.throws(() => profileFromVisits([181]), RangeError);
  assert.throws(() => profileFromVisits('x'), TypeError);
});
