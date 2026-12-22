// 0.15.0 AP02: CPU-Stile (Stärke Version 3) – Validierung, Kalibrierung, Ablehnung, Determinismus.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STYLES, validStyle, applyStyle } from '../src/engine/styles.js';
import { CALIBRATION_V3 } from '../src/engine/strength-calibration-v3-table.js';
import { maxTargetForStyle, effectiveTargetV3 } from '../src/engine/strength-calibration.js';
import { createMatch, exportMatch } from '../src/engine/x01.js';
import { playBotMatch, levelParams } from '../src/engine/bot.js';
import { validStrengthConfig } from '../src/engine/strength.js';

const pl = (strength) => [{ name: 'A', bot: 5, strength }, { name: 'B', bot: 5 }];

test('Stile: genau fünf, gültig nur für bekannte Namen', () => {
  assert.deepEqual(STYLES, ['balanced', 'scorer', 'doubles', 'consistent', 'streaky']);
  for (const s of STYLES) assert.equal(validStyle(s), s);
  assert.throws(() => validStyle('bogus'), RangeError);
  assert.throws(() => validStyle(undefined), RangeError);
});

test('Stile: applyStyle ist deterministisch und verändert die Basisparameter nur im vorgesehenen Umfang', () => {
  const base = levelParams(5);
  const a = applyStyle({ ...base }, 'doubles', 0.5);
  const b = applyStyle({ ...base }, 'doubles', 0.5);
  assert.deepEqual(a, b);
  assert.ok(a.tryOut > base.tryOut && a.tryOut <= 0.98);
  const c = applyStyle({ ...base }, 'consistent', 0.5);
  assert.ok(c.spread < base.spread);
  const s = applyStyle({ ...base }, 'streaky', 0);
  const t = applyStyle({ ...base }, 'streaky', 1);
  assert.ok(s.acc < base.acc && t.acc > base.acc, 'Form wirkt in beide Richtungen');
  assert.ok(Math.abs(t.acc / base.acc - 1) <= 0.15 + 1e-9);
});

test('Scorer: zielt bei Rest über 170 auf T20 (Scorer-Flag gesetzt)', () => {
  const p = applyStyle({ ...levelParams(5) }, 'scorer', 0.5);
  assert.equal(p.scorerAim, true);
});

test('Kalibrierung: alle Stile und Modi vorhanden, Höchstwerte stammen aus der Tabelle', () => {
  for (const s of STYLES) for (const m of [301, 501, 701, 901]) {
    const entry = CALIBRATION_V3.styles[s][String(m)];
    assert.ok(entry, `${s} ${m} fehlt`);
    assert.equal(maxTargetForStyle(m, s), entry.maxTarget);
    const pts = entry.points;
    for (let i = 1; i < pts.length; i++) assert.ok(pts[i][1] > pts[i - 1][1], `${s} ${m}: nicht streng monoton`);
  }
});

test('Kalibrierung: effektives Ziel liegt auf den Stützpunkten', () => {
  const [t, e] = CALIBRATION_V3.styles.balanced['501'].points[4];
  assert.equal(effectiveTargetV3(t, 501, 'balanced'), e);
});

test('Ablehnung: unbekannter Stil, falsche Version, Ziel über Höchstwert', () => {
  assert.throws(() => createMatch({ mode: 501, players: pl({ version: 3, target: 50, seed: 1, style: 'bogus' }) }));
  assert.throws(() => createMatch({ mode: 501, players: pl({ version: 4, target: 50, seed: 1, style: 'balanced' }) }));
  assert.throws(() => createMatch({ mode: 301, players: pl({ version: 3, target: 100, seed: 1, style: 'consistent' }) }), /Ziel|Stärke|Höchst|erreichbar|max/i);
  assert.doesNotThrow(() => createMatch({ mode: 301, players: pl({ version: 3, target: 95, seed: 1, style: 'consistent' }) }));
});

test('Konfiguration: Version-3-Schlüssel streng geprüft', () => {
  assert.deepEqual(validStrengthConfig({ version: 3, target: 50, seed: 1, style: 'balanced' }), { version: 3, target: 50, seed: 1, style: 'balanced' });
  assert.throws(() => validStrengthConfig({ version: 3, target: 50, seed: 1 }), RangeError);
  assert.throws(() => validStrengthConfig({ version: 3, target: 50, seed: 1, style: 'x' }), RangeError);
  assert.throws(() => validStrengthConfig({ version: 3, target: 50, seed: 1, style: 'balanced', extra: 1 }), RangeError);
});

test('Determinismus und Replay: gleiche Config ergibt identisches Ergebnis; Export bleibt gültig', () => {
  const cfg = { version: 3, target: 60, seed: 77, style: 'streaky' };
  const m1 = createMatch({ mode: 501, players: pl(cfg), seed: 5 });
  playBotMatch(m1, 3000);
  const m2 = createMatch({ mode: 501, players: pl(cfg), seed: 5 });
  playBotMatch(m2, 3000);
  assert.equal(JSON.stringify(m1.log ?? m1.darts ?? []), JSON.stringify(m2.log ?? m2.darts ?? []));
  assert.doesNotThrow(() => exportMatch(m1));
});
