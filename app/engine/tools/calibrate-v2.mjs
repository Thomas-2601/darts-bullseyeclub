// Kalibrierung der Bot-v2-Grundtrefferquote: sucht base0/step, sodass Ø je Stufe nahe der Zielmitte liegt.
// Nur Solo-501-Legs mit festem Seed; Ergebnis wird ausgegeben, nicht automatisch gespeichert.
import { CALIBRATION_V2 } from '../src/engine/bot2.js';
import { createMatch } from '../src/engine/x01.js';
import { playBotMatch, LEVEL_TARGETS } from '../src/engine/bot.js';

const legs = Number(process.argv[2] ?? 200);
const base0 = Number(process.argv[3] ?? CALIBRATION_V2.base0);
const step = Number(process.argv[4] ?? CALIBRATION_V2.step);
CALIBRATION_V2.base0 = base0;
CALIBRATION_V2.step = step;
const out = [];
for (let level = 1; level <= 10; level++) {
  let pts = 0, darts = 0;
  for (let i = 0; i < legs; i++) {
    const m = createMatch({ mode: 501, players: [{ name: 'Bot', bot: level, type: 'balanced' }], seed: 777 + level * 1000003 + i, botVersion: 2 });
    playBotMatch(m, 5000);
    for (const r of m.log) { pts += r.creditedPoints; darts++; }
  }
  const avg = (pts / darts) * 3;
  const mid = (LEVEL_TARGETS[level - 1][0] + LEVEL_TARGETS[level - 1][1]) / 2;
  out.push(`L${level} Ø ${avg.toFixed(1)} Mitte ${mid}`);
}
console.log(`base0=${base0} step=${step}\n` + out.join('\n'));
