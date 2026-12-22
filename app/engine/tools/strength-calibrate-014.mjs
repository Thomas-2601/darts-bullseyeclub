// Kalibrierung Stärke v2 (0.14.0). Entwicklung: Seeds 101, 102 (je 1000 Legs). Keine Validierungsseeds hier.
// Je Modus und Ziel (20…110, Schritt 5) wird der effektive Mischwert e gesucht, bei dem die gemessene
// 3-Dart-Average (gewichtet, gepoolt) dem Ziel entspricht (Sekantenverfahren, höchstens 6 Iterationen).
// Ausgabe: tools/out-calibration-014.json mit Stützpunkten [Ziel, e] je Modus.
import { runRow, engineHash, metrics } from './lib/strength-run-014.mjs';
import { setCalibrationTable } from '../src/engine/strength-calibration.js';
import { writeFileSync } from 'node:fs';

setCalibrationTable(null); // Rohmessung: keine Tabelle aktiv
const MODES = (process.env.MODES ?? '301,501,701,901').split(',').map(Number);
const DEV_SEEDS = [101, 102];
const LEGS = Number(process.env.LEGS ?? 1000);
const GRID = Array.from({ length: 19 }, (_, i) => 20 + 5 * i);
const eHash = engineHash();

function measure(mode, e) {
  const ec = Math.min(110, Math.max(20, e)); // Konfigurationsbereich 20–110; darüber ist der Wert nicht darstellbar
  let P = 0, D = 0, n = 0, sP2 = 0, sD2 = 0, sPD = 0, pl = 0;
  for (const seed of DEV_SEEDS) {
    const r = runRow({ design: 'sim', mode, target: ec, seed, legs: LEGS, calib: 'off', eHash, seedKey: 0 });
    P += r.sP; D += r.sD; pl += r.pl; sP2 += r.sP2; sD2 += r.sD2; sPD += r.sPD;
  }
  return metrics({ sP: P, sD: D, pl, sP2, sD2, sPD }).avg3;
}

const table = {};
const log = [];
for (const mode of MODES) {
  const pts = [];
  for (const t of GRID) {
    // Sekante auf f(e) = measure(e) − t
    let e0 = t, f0 = measure(mode, e0) - t;
    let e1 = t - f0, f1 = measure(mode, e1) - t;
    let it = 0;
    while (Math.abs(f1) > 0.12 && it < 6 && e1 !== e0 && f1 !== f0) {
      const e2 = e1 - f1 * (e1 - e0) / (f1 - f0);
      e0 = e1; f0 = f1; e1 = e2; f1 = measure(mode, e1) - t; it++;
    }
    const reachable = e1 <= 110.5 && Math.abs(f1) <= 0.3;
    pts.push([t, Number(Math.min(110, e1).toFixed(3))]);
    log.push({ mode, target: t, effective: Number(e1.toFixed(3)), reachable, residualDev: Number(f1.toFixed(3)), iterations: it + 1 });
    console.log(`mode ${mode} t=${t} -> e=${e1.toFixed(3)} (Restabweichung im Entwicklungssatz ${f1.toFixed(3)}, ${it + 1} Auswertungen)`);
  }
  // Nur erreichbare Stützpunkte in die Tabelle; maxTarget = höchstes erreichbares Ziel dieses Modus.
  const ok = pts.filter((_, i) => log[log.length - GRID.length + i].reachable);
  table[String(mode)] = { points: ok, maxTarget: ok.length ? ok[ok.length - 1][0] : null };
}
writeFileSync(new URL('./out-calibration-014.json', import.meta.url), JSON.stringify({ version: 1, table, log, devSeeds: DEV_SEEDS, legsPerSeed: LEGS, engineHash: eHash }, null, 2));
writeFileSync(new URL('../src/engine/strength-calibration-table.js', import.meta.url), `// Generiert von tools/strength-calibrate-014.mjs (Entwicklungs-Seeds ${DEV_SEEDS.join(',')}, ${LEGS} Legs je Seed). Nicht von Hand ändern.\nexport const CALIBRATION_TABLE = ${JSON.stringify({ version: 1, table }, null, 2)};\n`);
console.log('geschrieben: tools/out-calibration-014.json');
