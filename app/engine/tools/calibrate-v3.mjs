// Prüft die Kalibrierung von Bot v3 für eine Persönlichkeit: Solo-501-Legs je Stufe, Ø gegen Zielmitte.
// Aufruf: node tools/calibrate-v3.mjs <legs> <persona> [base0 step]
import { createMatch } from '../src/engine/x01.js';
import { playBotMatch, LEVEL_TARGETS } from '../src/engine/bot.js';
import { CALIBRATION_V3 } from '../src/engine/bot3.js';

const legs = Number(process.argv[2] ?? 100);
const persona = process.argv[3] ?? 'balanced';
if (process.argv[4] !== undefined) CALIBRATION_V3.base0 = Number(process.argv[4]);
if (process.argv[5] !== undefined) CALIBRATION_V3.step = Number(process.argv[5]);
for (let level = 1; level <= 10; level++) {
  let pts = 0, darts = 0;
  for (let i = 0; i < legs; i++) {
    const m = createMatch({ mode: 501, players: [{ name: 'Bot', bot: level, type: persona }], seed: 555 + level * 1000003 + i, botVersion: 3 });
    playBotMatch(m, 5000);
    for (const r of m.log) { pts += r.creditedPoints; darts++; }
  }
  const avg = (pts / darts) * 3;
  const [lo, hi] = LEVEL_TARGETS[level - 1];
  console.log(`${persona} L${level} Ø ${avg.toFixed(1)} Ziel ${lo}-${hi} ${avg >= lo && avg <= hi ? 'ok' : 'NEIN'}`);
}
