// Massensimulation Bot v3 (AP 12): je Persönlichkeit und Stufe Solo-501-Legs, dazu Kopf-an-Kopf-Siegquote
// gegen den ausgewogenen Spieler derselben Stufe.
// Aufruf: node tools/simulate-x01-personas.mjs <legs> <seed> <outdir>
import { createMatch, exportMatch } from '../src/engine/x01.js';
import { playBotMatch, LEVEL_TARGETS } from '../src/engine/bot.js';
import { PERSONA_IDS, PERSONAS } from '../src/engine/bot3.js';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [legsArg = '1000', seedArg = '12345', outDir = 'out'] = process.argv.slice(2);
const legs = Number(legsArg), base = Number(seedArg);

function legMetrics(m, idx) {
  const darts = m.log.filter((r) => r.player === idx);
  const visits = new Map();
  for (const r of darts) {
    const k = r.leg + ':' + r.visit;
    if (!visits.has(k)) visits.set(k, { pts: 0, first: r.remainingBefore, bust: false, checkout: false, darts: 0, counted: true });
    const v = visits.get(k);
    v.pts += r.creditedPoints; v.darts++;
    if (r.bust) v.bust = true;
    if (r.checkout) v.checkout = true;
  }
  let t180 = 0, bust = 0, attempts = 0, success = 0, highest = 0, visitCount = 0;
  for (const v of visits.values()) {
    visitCount++;
    if (v.pts === 180) t180++;
    if (v.bust) bust++;
    if (v.first <= 170) { attempts++; if (v.checkout) { success++; highest = Math.max(highest, v.pts); } }
  }
  const dAim = darts.filter((r) => r.aim && r.aim.mult === 2 && r.aim.num !== 25).length;
  const dHit = darts.filter((r) => r.aim && r.aim.mult === 2 && r.aim.num !== 25 && r.hit.mult === 2).length;
  const pts = darts.reduce((a, r) => a + r.creditedPoints, 0);
  const first9 = darts.slice(0, 9).reduce((a, r) => a + r.creditedPoints, 0) / 3;
  return { darts: darts.length, pts, first9, visitCount, t180, bust, attempts, success, highest, dAim, dHit };
}

const rows = [], h2h = [];
const t0 = Date.now();
for (const persona of PERSONA_IDS) {
  for (let level = 1; level <= 10; level++) {
    const L = [];
    let pts = 0, darts = 0, f9 = 0, t180 = 0, bust = 0, visits = 0, att = 0, suc = 0, highest = 0, dAim = 0, dHit = 0, aborts = 0;
    const legAvgs = [];
    const tLeg = Date.now();
    for (let i = 0; i < legs; i++) {
      const seed = base + level * 1000003 + PERSONA_IDS.indexOf(persona) * 7919 + i;
      const m = createMatch({ mode: 501, players: [{ name: 'Bot', bot: level, type: persona }], seed, botVersion: 3 });
      if (!playBotMatch(m, 5000)) { aborts++; continue; }
      const s = legMetrics(m, 0);
      pts += s.pts; darts += s.darts; f9 += s.first9; t180 += s.t180; bust += s.bust; visits += s.visitCount;
      att += s.attempts; suc += s.success; highest = Math.max(highest, s.highest); dAim += s.dAim; dHit += s.dHit;
      legAvgs.push(s.darts ? (s.pts / s.darts) * 3 : 0);
    }
    const done = legs - aborts;
    const avg = (pts / darts) * 3;
    const mean = legAvgs.reduce((a, b) => a + b, 0) / legAvgs.length;
    const sd = Math.sqrt(legAvgs.reduce((a, b) => a + (b - mean) ** 2, 0) / legAvgs.length);
    const [lo, hi] = LEVEL_TARGETS[level - 1];
    rows.push({
      persona, level, legs: done, aborts, avg: avg.toFixed(2), first9: (f9 / done).toFixed(2),
      checkout_pct: (100 * suc / att).toFixed(2), double_pct: (100 * dHit / dAim).toFixed(2),
      darts_per_leg: (darts / done).toFixed(2), leg_avg_sd: sd.toFixed(2),
      count_180: t180, bust_pct_visits: (100 * bust / visits).toFixed(3), highest_finish: highest,
      target_lo: lo, target_hi: hi, in_target: avg >= lo && avg <= hi ? 'ja' : 'nein',
      seconds: ((Date.now() - tLeg) / 1000).toFixed(1),
    });
    console.error(`${persona} L${level} Ø ${avg.toFixed(1)} (${lo}-${hi}) CO ${(100 * suc / att).toFixed(1)}%`);
  }
  // Kopf-an-Kopf gegen den ausgewogenen Spieler derselben Stufe, Stufe 5 und 9 (je 500 Partien)
  for (const level of [5, 9]) {
    let wins = 0, n = 0, ab = 0;
    for (let i = 0; i < Math.floor(legs / 2); i++) {
      const seed = base + 77 + level * 1000003 + PERSONA_IDS.indexOf(persona) * 7919 + i;
      const m = createMatch({ mode: 501, players: [{ name: persona, bot: level, type: persona }, { name: 'balanced', bot: level, type: 'balanced' }], seed, botVersion: 3 });
      if (!playBotMatch(m, 20000)) { ab++; continue; }
      n++; if (m.winner === 0) wins++;
    }
    h2h.push({ persona, level, vs: 'balanced', games: n, aborts: ab, win_pct: n ? (100 * wins / n).toFixed(2) : '' });
  }
}
const csv = (arr) => { const h = Object.keys(arr[0]); return [h.join(','), ...arr.map((r) => h.map((k) => r[k]).join(','))].join('\n') + '\n'; };
writeFileSync(join(outDir, `personas-seed${base}.csv`), csv(rows));
writeFileSync(join(outDir, `personas-h2h-seed${base}.csv`), csv(h2h));
console.log(`fertig in ${((Date.now() - t0) / 60000).toFixed(1)} min`);
