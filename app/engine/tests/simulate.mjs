// Kalibrierungssimulation 0.2.1: Computer gegen Computer, 501 Double-Out, Anwurf wechselt je Leg.
// Auswertung getrennt für beide Spieler und gesamt. First 9 = gutgeschriebene Punkte der ersten neun Darts.
// Aufruf: node tests/simulate.mjs <Ausgabeverzeichnis> [legs=1000] [seed=12345]
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createMatch, playBotMatch, LEVELS, LEVEL_TARGETS } from '../src/engine/index.js';

const outDir = process.argv[2] ?? 'out';
const legs = Number(process.argv[3] ?? 1000);
const baseSeed = Number(process.argv[4] ?? 12345);
mkdirSync(outDir, { recursive: true });

const header = [
  'level', 'name', 'strength', 'legs', 'finished', 'unfinished',
  'avg3_all', 'avg3_p0', 'avg3_p1', 'first9_all',
  'darts_mean_all', 'darts_min', 'darts_max', 'winner_darts_mean',
  'finish_dart_pct', 'bust_pct', 'n100', 'n140', 'n180', 'in_target',
].join(',');
const rows = [header];

for (const L of LEVELS) {
  const sums = [[0, 0], [0, 0]]; // [punkte, darts] je Spieler
  const dartsPerLeg = [];
  const winnerDarts = [];
  let first9Sum = 0; let first9N = 0;
  let busts = 0; let visits = 0; let unfinished = 0; let finished = 0;
  let n100 = 0; let n140 = 0; let n180 = 0;
  let finishDarts = 0; let darts = 0;

  for (let i = 0; i < legs; i++) {
    const m = createMatch({
      mode: 501, start: 'straight', end: 'double',
      players: [{ bot: L.id }, { bot: L.id }],
      starter: { policy: 'alternate', first: i % 2 },
      seed: baseSeed + L.id * 100000 + i, keepHistory: false,
    });
    if (!playBotMatch(m, 3000)) { unfinished++; continue; }
    finished++;
    dartsPerLeg.push(m.log.length);
    const winnerCount = m.log.filter((r) => r.player === m.winner).length;
    winnerDarts.push(winnerCount);
    for (const r of m.log) {
      sums[r.player][0] += r.creditedPoints;
      sums[r.player][1] += 1;
      darts++;
      if (r.checkout) finishDarts++;
      if (!r.voided) {}
    }
    for (let p = 0; p < 2; p++) {
      const pl = m.log.filter((r) => r.player === p);
      first9Sum += pl.filter((r) => r.legDart <= 9).reduce((a, r) => a + r.creditedPoints, 0);
      first9N++;
    }
    for (const v of m.visits) {
      visits++;
      if (v.bust) busts++;
      else if (v.points === 180) n180++;
      else if (v.points >= 140) n140++;
      else if (v.points >= 100) n100++;
    }
  }
  dartsPerLeg.sort((a, b) => a - b);
  winnerDarts.sort((a, b) => a - b);
  const avg = (s) => (s[1] ? (s[0] / s[1]) * 3 : 0);
  const all = [sums[0][0] + sums[1][0], sums[0][1] + sums[1][1]];
  const avgAll = avg(all);
  const [lo, hi] = LEVEL_TARGETS[L.id - 1];
  const inTarget = avgAll >= lo && avgAll <= hi ? 'ja' : 'nein';
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  rows.push([
    L.id, L.name, L.strength, legs, finished, unfinished,
    avgAll.toFixed(2), avg(sums[0]).toFixed(2), avg(sums[1]).toFixed(2), (first9Sum / first9N).toFixed(2),
    mean(dartsPerLeg).toFixed(2), dartsPerLeg[0], dartsPerLeg[dartsPerLeg.length - 1], mean(winnerDarts).toFixed(2),
    (darts ? (100 * finishDarts / darts) : 0).toFixed(2), (100 * busts / visits).toFixed(2),
    n100, n140, n180, inTarget,
  ].join(','));
  console.log(`Stufe ${L.id} ${L.name}: Ø gesamt ${avgAll.toFixed(2)} | S0 ${avg(sums[0]).toFixed(2)} | S1 ${avg(sums[1]).toFixed(2)} (Ziel ${lo}–${hi}) ${inTarget}`);
}
writeFileSync(join(outDir, `simulation-0.2.1-seed${baseSeed}.csv`), rows.join('\n') + '\n');
