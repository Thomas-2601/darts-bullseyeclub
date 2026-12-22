// 0.27.1 AP03: Fehlwurftraining auf Basis der Engine-Restwege.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../engine/src/engine/checkout-pro.js';
import * as D from '../modules/src/checkout-drill.mjs';

const planned = { label: 'T20' };
const alts = E.missAlternatives({ remaining: 60, dartsLeft: 3, planned, rule: 'double', profile: 'pro' });
const cases = D.drillCases(alts);

test('jeder Engine-Ausgang wird ein Übungsfall, Bust bleibt sichtbar', () => {
  assert.equal(cases.length, alts.length);
  assert.ok(cases.some(c => c.kind === 'fehlwurf'));
});

test('richtiger erster Dart nach dem Fehlwurf wird als richtig gewertet', () => {
  const miss = cases.find(c => c.outcome === 'miss');
  const expected = miss.expected.first;
  assert.ok(expected, 'Erwartung vorhanden');
  assert.equal(D.checkDrillAnswer(miss, expected).correct, true);
  assert.equal(D.checkDrillAnswer(miss, expected.toLowerCase()).correct, true);
});

test('falsche Antwort wird als falsch gewertet und nennt die Erwartung', () => {
  const miss = cases.find(c => c.outcome === 'miss');
  const wrong = miss.expected.first === 'T1' ? 'T2' : 'T1';
  const r = D.checkDrillAnswer(miss, wrong);
  assert.equal(r.correct, false);
  assert.equal(r.expected, miss.expected.first);
});

test('Bust wird als eigene Antwort erkannt', () => {
  const bust = D.expectedAnswer({ kind: 'bust' });
  assert.equal(bust.first, 'bust');
  assert.equal(D.checkDrillAnswer({ expected: bust }, 'bust').correct, true);
});

test('Auswertung zählt richtige Antworten in Prozent', () => {
  const s = D.drillScore([{ correct: true }, { correct: false }, { correct: true }]);
  assert.deepEqual(s, { asked: 3, correct: 2, percent: 67 });
  assert.deepEqual(D.drillScore([]), { asked: 0, correct: 0, percent: 0 });
});

test('ungültige Eingaben werden abgelehnt', () => {
  assert.throws(() => D.drillCases([]), /Keine Ausgänge/);
  assert.throws(() => D.checkDrillAnswer({}, 'T20'), /Erwartung/);
});
