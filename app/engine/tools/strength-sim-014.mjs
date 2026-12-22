// Simulation Stärke v2 (0.14.0). Pläne: --design sim (gleiches Ziel) oder duel (Ziel t+d gegen t, 2×2-Schichtung).
// Aufruf: node tools/strength-sim-014.mjs --design sim --mode 501 --seeds 101,102 --legs 1000 --calib off --out out/s014/x.jsonl
import { runRow, engineHash } from './lib/strength-run-014.mjs';
import { setCalibrationTable } from '../src/engine/strength-calibration.js';
import { existsSync, readFileSync, appendFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, arr) => (a.startsWith('--') ? [...acc, [a.slice(2), arr[i + 1]]] : acc), []));
const design = args.design ?? 'sim';
const mode = Number(args.mode ?? 501);
const seeds = (args.seeds ?? '101').split(',').map(Number);
const legs = Number(args.legs ?? 1000);
const targets = (args.targets ?? '20,25,30,35,40,45,50,55,60,65,70,75,80,85,90,95,100,105,110').split(',').map(Number);
const offsets = design === 'duel' ? (args.offsets ?? '0,5,10').split(',').map(Number) : [0];
const out = args.out ?? 'out/s014/run.jsonl';
const calib = args.calib ?? 'on';
if (calib === 'off') setCalibrationTable(null);

mkdirSync(dirname(out), { recursive: true });
const eHash = engineHash();
const done = new Set();
if (existsSync(out)) for (const line of readFileSync(out, 'utf8').split('\n')) if (line.trim()) done.add(JSON.parse(line).key);

for (const seed of seeds) for (const target of targets) for (const offset of offsets) {
  const probe = `${design}|${mode}|${target}|${offset}|${seed}|${legs}|calib=${calib}|${eHash}`;
  if (done.has(probe)) continue;
  const t0 = Date.now();
  const row = runRow({ design, mode, target, offset, seed, legs, calib, eHash });
  row.runtimeMs = Date.now() - t0;
  appendFileSync(out, JSON.stringify(row) + '\n');
  console.log(`${design} ${mode} t=${target} d=${offset} s=${seed}: completed=${row.completed} aborted=${row.aborted} ${row.runtimeMs}ms`);
}
