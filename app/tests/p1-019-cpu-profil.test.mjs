// 0.19.0 P1: Leistungsprofil des Computergegners – Mindeststichprobe, Voreinstellungen, Erreichbarkeit, adaptive Anpassung.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../web/cpu-profile.mjs';

const period = (over = {}) => ({
  days: 30,
  current: { metrics: {
    matches: { value: over.matches ?? 5 }, knownDarts: { value: over.darts ?? 300 }, activeDays: { value: over.days ?? 4 },
    average3: { value: over.avg ?? 52.4 }, first9: { value: 48.1 }, checkoutPct: { value: 0.31 }, fullVisitSD: { value: 14.2 },
  } },
  delta: { average3: over.change ?? 1.5 },
});

test('Profil mit ausreichender Stichprobe liefert Ziel, Durchschnitt und Begründung', () => {
  const p = P.periodProfile(period());
  assert.equal(p.enough, true);
  assert.equal(p.target, 52.4);
  assert.equal(p.averageChange, 1.5);
  assert.match(p.reason, /Ø 52\.4/);
});

test('Zu wenige Daten: kein Zielwert, verständliche Erklärung', () => {
  const p = P.periodProfile(period({ matches: 2, darts: 40, days: 1 }));
  assert.equal(p.enough, false);
  assert.equal(p.target, null);
  assert.match(p.reason, /Zu wenige Daten/);
});

test('Mindeststichprobe: genau an der Grenze gilt', () => {
  assert.equal(P.periodProfile(period({ matches: 3, darts: 90, days: 2 })).enough, true);
  assert.equal(P.periodProfile(period({ matches: 3, darts: 89, days: 2 })).enough, false);
});

test('Voreinstellungen: gleich stark, +5, +10, leichter Trainingsgegner – innerhalb 20 bis 110', () => {
  assert.deepEqual(P.opponentPresets(50), { equal: 50, plus5: 55, plus10: 60, training: 35 });
  const high = P.opponentPresets(105);
  assert.equal(high.plus10, 110);
  const low = P.opponentPresets(22);
  assert.equal(low.training, 20);
  assert.equal(P.opponentPresets(null), null);
});

test('Erreichbarkeit: Ziel über dem Stilhöchstwert wird erklärt', () => {
  const r = P.reachability(110, 'consistent', 501);
  assert.equal(r.ok, false);
  assert.match(r.text, /nicht erreichbar/);
  const ok = P.reachability(50, 'balanced', 501);
  assert.equal(ok.ok, true);
});

test('Erreichbarkeit: unkalibrierter Modus wird als solcher gemeldet', () => {
  const r = P.reachability(50, 'balanced', 999);
  assert.equal(r.ok, false);
  assert.match(r.text, /nicht kalibriert/);
});

test('Adaptive Anpassung: höchstens 5 Punkte je Partie, begrenzt auf den Bereich', () => {
  assert.equal(P.adaptTarget(50, 70), 55);
  assert.equal(P.adaptTarget(50, 30), 45);
  assert.equal(P.adaptTarget(50, 52), 52);
  assert.equal(P.adaptTarget(50, null), 50);
  assert.equal(P.adaptTarget(108, 130), 110);
});
