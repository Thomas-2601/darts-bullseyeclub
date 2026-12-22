// Kalibrierung Stärke v3 je Stil (0.15.0). Entwicklungs-Seeds 101, 102 (je LEGS Legs). Keine Validierungsseeds.
// Sekantenverfahren je Stil, Modus, Ziel (20…110 in 5er-Schritten) mit gemeinsamen Zufallszahlen.
// Ausgabe: tools/out-calibration-015.json und src/engine/strength-calibration-v3-table.js (nur wenn WRITE=1).
import { runRow, engineHash, metrics } from './lib/strength-run-014.mjs';
import { setCalibrationTable, setAllowUncalibratedV3 } from '../src/engine/strength-calibration.js';
import { STYLES } from '../src/engine/styles.js';
import { writeFileSync } from 'node:fs';

setCalibrationTable(null);
setAllowUncalibratedV3(true); // Rohmessung eines Stils ohne Tabelle (nur Kalibrierwerkzeug)
const MODES = (process.env.MODES ?? '301,501,701,901').split(',').map(Number);
const STY = (process.env.STYLES ?? STYLES.join(',')).split(',');
const DEV_SEEDS = (process.env.DEV_SEEDS ?? '101,102').split(',').map(Number);
const LEGS = Number(process.env.LEGS ?? 1000);
const GRID = Array.from({ length: 19 }, (_, i) => 20 + 5 * i);
const eHash = engineHash();
const OUT = process.env.OUT ?? 'tools/out-calibration-015.json';

function measure(mode, style, e) {
  const ec = Math.min(110, Math.max(20, e));
  let P = 0, D = 0, pl = 0, sP2 = 0, sD2 = 0, sPD = 0;
  for (const seed of DEV_SEEDS) {
    const r = runRow({ design: 'sim', mode, target: ec, seed, legs: LEGS, calib: 'off', eHash, seedKey: 0, style });
    P += r.sP; D += r.sD; pl += r.pl; sP2 += r.sP2; sD2 += r.sD2; sPD += r.sPD;
  }
  return metrics({ sP: P, sD: D, pl, sP2, sD2, sPD }).avg3;
}

const result = { version: 1, styles: {}, log: [], devSeeds: DEV_SEEDS, legsPerSeed: LEGS, engineHash: eHash };
for (const style of STY) {
  result.styles[style] = {};
  for (const mode of MODES) {
    const pts = [];
    for (const t of GRID) {
      let e0 = t, f0 = measure(mode, style, e0) - t;
      let e1 = t - f0, f1 = measure(mode, style, e1) - t;
      let it = 0;
      while (Math.abs(f1) > 0.12 && it < 6 && e1 !== e0 && f1 !== f0) {
        const e2 = e1 - f1 * (e1 - e0) / (f1 - f0);
        e0 = e1; f0 = f1; e1 = e2; f1 = measure(mode, style, e1) - t; it++;
      }
      const reachable = e1 <= 110.5 && Math.abs(f1) <= 0.3;
      pts.push({ t, e: Number(e1.toFixed(3)), reachable });
      result.log.push({ style, mode, target: t, effective: Number(e1.toFixed(3)), reachable, residualDev: Number(f1.toFixed(3)), iterations: it + 1 });
      console.log(`${style} ${mode} t=${t} -> e=${e1.toFixed(3)} res=${f1.toFixed(3)} (${it + 1})`);
    }
    const ok = pts.filter((p) => p.reachable).map((p) => [p.t, Math.min(110, p.e)]);
    // Stützpunkte nur bis zum ersten nicht erreichbaren Ziel (monoton, lückenlos)
    const cut = [];
    for (const p of ok) { if (cut.length && p[1] <= cut[cut.length - 1][1]) break; cut.push(p); }
    result.styles[style][String(mode)] = { points: cut, maxTarget: cut.length ? cut[cut.length - 1][0] : null };
  }
}
writeFileSync(OUT, JSON.stringify(result, null, 2));
if (process.env.WRITE === '1') {
  writeFileSync(new URL('../src/engine/strength-calibration-v3-table.js', import.meta.url),
    `// Generiert von tools/strength-calibrate-015.mjs (Entwicklungs-Seeds ${DEV_SEEDS.join(',')}, ${LEGS} Legs je Seed). Nicht von Hand ändern.\nexport const CALIBRATION_V3 = ${JSON.stringify({ version: 1, styles: result.styles }, null, 2)};\n`);
}
console.log('fertig', OUT);
