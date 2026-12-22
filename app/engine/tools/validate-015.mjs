// Validierung Stärke v3 je Stil und Modus auf getrennten Seeds (201, 202), 2000 Legs je Seed.
// Produktionsbedingungen: Tabelle aktiv, kein Kalibrierungs-Schalter. Ausgabe: JSONL.
import { runRow, engineHash, metrics } from './lib/strength-run-014.mjs';
import { CALIBRATION_V3 } from '../src/engine/strength-calibration-v3-table.js';
import { appendFileSync, writeFileSync } from 'node:fs';
const OUT = 'out-validation-015.jsonl';
writeFileSync(OUT, '');
const eHash = engineHash();
const SEEDS = [201, 202]; const LEGS = 2000;
for (const style of Object.keys(CALIBRATION_V3.styles)) for (const mode of [301, 501, 701, 901]) {
  const max = CALIBRATION_V3.styles[style][String(mode)].maxTarget;
  for (const target of [20, 40, 60, 80, 100, 110].filter((t) => t <= max)) {
    let P = 0, D = 0, pl = 0, sP2 = 0, sD2 = 0, sPD = 0;
    for (const seed of SEEDS) {
      const r = runRow({ design: 'sim', mode, target, seed, legs: LEGS, calib: 'on', eHash, seedKey: 0, style });
      P += r.sP; D += r.sD; pl += r.pl; sP2 += r.sP2; sD2 += r.sD2; sPD += r.sPD;
    }
    const m = metrics({ sP: P, sD: D, pl, sP2, sD2, sPD });
    const row = { style, mode, target, seeds: SEEDS, legs: LEGS * SEEDS.length, avg3: +m.avg3.toFixed(3), dev: +(m.avg3 - target).toFixed(3), ci: m.ci ?? null, engineHash: eHash };
    appendFileSync(OUT, JSON.stringify(row) + '\n');
    console.log(style, mode, target, row.avg3, row.dev);
  }
}
console.log('fertig');
