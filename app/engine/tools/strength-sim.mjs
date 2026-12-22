// Simulation der kontinuierlichen Zielstärke (AP02). Ein Leg = ein Match mit zwei Computer-Spielern auf demselben Ziel.
// Aufruf: node tools/strength-sim.mjs --out out/strength/run.jsonl --seed 1 --legs 1000 [--targets 20,25,...] [--mode 501]
// Eine JSONL-Zeile je (Ziel, Seed). Vorhandene Zeilen werden übersprungen (Resume, keine Doppelzeilen).
// Keine Wert-Erzwingung: Es werden nur gezählte Würfe und Legs ausgewertet.
import { createMatch } from '../src/engine/x01.js';
import { playBotMatch } from '../src/engine/bot.js';
import { existsSync, readFileSync, appendFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { createHash } from 'node:crypto';

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, arr) => {
  if (a.startsWith('--')) acc.push([a.slice(2), arr[i + 1]]);
  return acc;
}, []));
const out = args.out ?? 'out/strength/run.jsonl';
const seed = Number(args.seed ?? 1);
const legs = Number(args.legs ?? 1000);
const mode = Number(args.mode ?? 501);
const targets = (args.targets ?? '20,25,30,35,40,45,50,55,60,65,70,75,80,85,90,95,100,105,110').split(',').map(Number);
const ENGINE = 'engine 0.13.0-interim / strength v1';
const maxDarts = 5000;

mkdirSync(dirname(out), { recursive: true });
const done = new Set();
if (existsSync(out)) for (const line of readFileSync(out, 'utf8').split('\n')) {
  if (!line.trim()) continue;
  const r = JSON.parse(line);
  done.add(`${r.target}|${r.seed}|${r.mode}`);
}

function runRow(target) {
  const t0 = process.hrtime.bigint();
  const perPlayer = [{ darts: 0, points: 0, first9: 0, first9Count: 0, checkouts: 0, finishRange: 0, wins: 0 }, { darts: 0, points: 0, first9: 0, first9Count: 0, checkouts: 0, finishRange: 0, wins: 0 }];
  let completed = 0, aborted = 0, dartsTotal = 0, legDartsSum = 0, busts = 0;
  // First-9 je Spieler-Leg: Punkte der ersten (höchstens) 9 Darts geteilt durch die gespielten Aufnahmen (höchstens 3).
  let f9Sum = 0, f9Legs = 0;
  for (let leg = 1; leg <= legs; leg++) {
    const m = createMatch({
      mode,
      start: 'straight',
      end: 'double',
      players: [{ name: 'CPU A', bot: 5 }, { name: 'CPU B', bot: 5 }],
      strength: { version: 1, target, seed },
      seed: (seed * 1000003 + leg * 7919 + target * 31) >>> 0,
      starter: leg % 2,
      keepHistory: false,
    });
    const finished = playBotMatch(m, maxDarts);
    if (!finished) { aborted++; continue; }
    completed++;
    legDartsSum += m.log.length;
    const seen = [0, 0];
    for (const d of m.log) {
      const pl = perPlayer[d.player];
      pl.darts++; pl.points += d.creditedPoints;
      dartsTotal++;
      if (d.bust) busts++;
      seen[d.player]++;
      if (d.remainingBefore <= 170) pl.finishRange++;
      if (d.checkout) pl.checkouts++;
    }
    for (let p = 0; p < 2; p++) {
      const k = Math.min(9, seen[p]);
      if (k === 0) continue;
      const pts = m.log.filter((d) => d.player === p).slice(0, 9).reduce((a, d) => a + d.creditedPoints, 0);
      f9Sum += pts / Math.ceil(k / 3);
      f9Legs++;
    }
    if (m.winner === 0 || m.winner === 1) perPlayer[m.winner].wins++; // m.winner ist der Spielerindex
  }
  const ms = Number((process.hrtime.bigint() - t0) / 1000000n);
  const darts = perPlayer[0].darts + perPlayer[1].darts;
  const points = perPlayer[0].points + perPlayer[1].points;

  const co = perPlayer[0].checkouts + perPlayer[1].checkouts;
  const fr = perPlayer[0].finishRange + perPlayer[1].finishRange;
  return {
    target, seed, mode, legs, engine: ENGINE,
    hash: createHash('sha256').update(JSON.stringify([ENGINE, target, seed, mode, legs])).digest('hex').slice(0, 16),
    completed, aborted, status: aborted ? 'partial' : 'complete',
    darts, avg3: darts ? Number((points / darts * 3).toFixed(3)) : null,
    first9Avg: f9Legs ? Number((f9Sum / f9Legs).toFixed(3)) : null, // Ø Punkte je Aufnahme der ersten 3 Aufnahmen (Spieler-Legs)
    first9Legs: f9Legs,
    dartsPerLeg: completed ? Number((legDartsSum / completed).toFixed(2)) : null,
    bustRate: darts ? Number((busts / darts).toFixed(5)) : null,
    checkoutDartRate: fr ? Number((co / fr).toFixed(5)) : null,
    checkoutDenominator: fr, checkouts: co,
    winsA: perPlayer[0].wins, winsB: perPlayer[1].wins,
    runtimeMs: ms,
  };
}

for (const target of targets) {
  const key = `${target}|${seed}|${mode}`;
  if (done.has(key)) { console.log('übersprungen', key); continue; }
  const row = runRow(target);
  appendFileSync(out, JSON.stringify(row) + '\n');
  console.log(JSON.stringify(row));
}
