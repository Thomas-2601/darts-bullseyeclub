// Simulation Computergegner (C08): je Stufe 1–10 und Bot-Version (1 = bot.js, 2 = bot2.js) Solo-501-Legs
// mit festen Seeds. Gemessen werden Ø (3-Dart), First-9-Ø, Checkout-Quote, Doppelquote und Darts je Leg.
// Aufruf: node tools/simulate-x01-levels.mjs <legs> <seed> <version> <outdir>
import { createMatch, toRecord } from '../src/engine/x01.js';
import { playBotMatch } from '../src/engine/bot.js';
import { LEVEL_TARGETS } from '../src/engine/bot.js';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [legsArg = '1000', seedArg = '12345', verArg = '2', outDir = 'out'] = process.argv.slice(2);
const legs = Number(legsArg), base = Number(seedArg), version = Number(verArg);
if (![1, 2].includes(version)) throw new Error('version 1 oder 2');

function legStats(m) {
  // Solo-Spieler (Index 0). Ø = Summe Punkte / (Darts / 3). First-9 = Punkte der ersten 9 Darts / 3.
  const darts = m.log.filter((r) => r.player === 0);
  const points = darts.reduce((a, r) => a + r.creditedPoints, 0);
  const first9 = darts.slice(0, 9).reduce((a, r) => a + r.creditedPoints, 0) / 3;
  // Checkout-Versuche: Aufnahmen, die bei Rest ≤ 170 beginnen (Scoring offen). Erfolg: Leg endet in dieser Aufnahme.
  const visits = new Map();
  for (const r of darts) {
    if (!visits.has(r.visit)) visits.set(r.visit, []);
    visits.get(r.visit).push(r);
  }
  let attempts = 0, successes = 0;
  for (const vs of visits.values()) {
    const start = vs[0].remainingBefore;
    if (start <= 170 && vs[0].counted !== false) {
      attempts++;
      if (vs[vs.length - 1].remainingAfter === 0) successes++;
    }
  }
  // Doppelquote: Darts, die auf ein Doppel zielen, und davon Treffer auf ein Doppel.
  let dAim = 0, dHit = 0;
  for (const r of darts) {
    if (r.aim && r.aim.mult === 2 && r.aim.num !== 25) {
      dAim++;
      if (r.hit.mult === 2) dHit++;
    }
  }
  return { points, darts: darts.length, first9, attempts, successes, dAim, dHit };
}

const rows = [];
for (let level = 1; level <= 10; level++) {
  let pts = 0, dartsSum = 0, f9 = 0, att = 0, suc = 0, dAim = 0, dHit = 0, aborts = 0;
  for (let i = 0; i < legs; i++) {
    const seed = base + level * 1000003 + i;
    const opts = { mode: 501, players: [{ name: 'Bot', bot: level, type: 'balanced' }], seed };
    if (version === 2) opts.botVersion = 2;
    const m = createMatch(opts);
    const ok = playBotMatch(m, 5000);
    if (!ok) { aborts++; continue; }
    const s = legStats(m);
    pts += s.points; dartsSum += s.darts; f9 += s.first9;
    att += s.attempts; suc += s.successes; dAim += s.dAim; dHit += s.dHit;
  }
  const done = legs - aborts;
  const avg = (pts / dartsSum) * 3;
  const [lo, hi] = LEVEL_TARGETS[level - 1];
  rows.push({
    version, level, legs: done, aborts,
    avg: avg.toFixed(2), first9: (f9 / done).toFixed(2),
    checkout_pct: (100 * suc / att).toFixed(2), double_pct: (100 * dHit / dAim).toFixed(2),
    darts_per_leg: (dartsSum / done).toFixed(2),
    target_lo: lo, target_hi: hi, in_target: avg >= lo && avg <= hi ? 'ja' : 'nein',
  });
  console.error(`v${version} L${level}: Ø ${avg.toFixed(2)} (Ziel ${lo}–${hi}) Checkout ${(100 * suc / att).toFixed(1)} %`);
}
const header = Object.keys(rows[0]).join(',');
const csv = [header, ...rows.map((r) => Object.values(r).join(','))].join('\n') + '\n';
const file = join(outDir, `x01-levels-v${version}-seed${base}.csv`);
writeFileSync(file, csv);
console.log(file);
