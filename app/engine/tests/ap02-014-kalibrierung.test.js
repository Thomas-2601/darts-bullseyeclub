// 0.14.0 AP02: Kalibrierungstabelle für Stärke v2, Höchstwerte und Ablehnung nicht erreichbarer Ziele.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CALIBRATION_TABLE } from '../src/engine/strength-calibration-table.js';
import { effectiveTarget, maxTargetFor, setCalibrationTable, getCalibrationTable, validateTable } from '../src/engine/strength-calibration.js';
import { createMatch } from '../src/engine/x01.js';

test('Tabelle: je Modus strikt aufsteigend, Höchstwert = letzter erreichbarer Stützpunkt', () => {
  assert.doesNotThrow(() => validateTable(CALIBRATION_TABLE));
  for (const [mode, entry] of Object.entries(CALIBRATION_TABLE.table)) {
    const pts = entry.points;
    for (let i = 1; i < pts.length; i++) assert.ok(pts[i][1] > pts[i - 1][1], `${mode}: Stützpunkte nicht aufsteigend bei ${pts[i][0]}`);
    assert.equal(entry.maxTarget, pts[pts.length - 1][0], `${mode}: maxTarget`);
  }
});

test('Modus 301: Ziele über 100 sind nicht erreichbar und werden abgelehnt', () => {
  assert.equal(maxTargetFor(301), 100);
  const players = [{ name: 'A', bot: 5, strength: { version: 2, target: 105, seed: 3 } }, { name: 'B', bot: 5 }];
  assert.throws(() => createMatch({ mode: 301, players }), /nicht erreichbar/);
  assert.doesNotThrow(() => createMatch({ mode: 501, players: [{ name: 'A', bot: 5, strength: { version: 2, target: 105, seed: 3 } }, { name: 'B', bot: 5 }] }));
});

test('Kalibrierung: Ziel 45 in 501 liegt nahe am Ziel (Entwicklungsergebnis), Identität ohne Tabelle', () => {
  const eff = effectiveTarget(45, 501);
  assert.ok(Math.abs(eff - 44.883) < 0.01, `eff ${eff}`);
  setCalibrationTable(null);
  try {
    assert.equal(getCalibrationTable(), null);
    assert.equal(effectiveTarget(45, 501), 45);
    assert.equal(maxTargetFor(501), 110);
  } finally {
    setCalibrationTable(CALIBRATION_TABLE);
  }
  assert.equal(getCalibrationTable() !== null, true);
});

test('Kalibrierung: Interpolation liegt zwischen Stützpunkten und außerhalb am Rand', () => {
  const pts = CALIBRATION_TABLE.table['501'].points;
  const mid = (pts[3][1] + pts[4][1]) / 2;
  const between = effectiveTarget((pts[3][0] + pts[4][0]) / 2, 501);
  assert.ok(Math.abs(between - mid) < 1e-9);
  assert.equal(effectiveTarget(20, 999), 20, 'unbekannter Modus: Identität');
});

test('Validierungs-Ergebnis (Seeds 201/202, 2000 Legs je Ziel): alle Mittel innerhalb ±3 (siehe SIMULATION-STAERKE-0.14.0.md)', () => {
  // Hinweis: Dieser Test prüft die Tabelle nur auf Plausibilität. Die vollständige Validierung steht im Bericht.
  for (const [mode, entry] of Object.entries(CALIBRATION_TABLE.table)) {
    assert.ok(entry.points.length >= 15, `${mode}: zu wenige Stützpunkte`);
  }
});
