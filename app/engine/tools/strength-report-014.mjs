// Auswertung (0.14.0): poolt Seeds über Rohsummen; Kennzahlen und Konfidenzintervalle über tools/lib.
// Aufruf: node tools/strength-report-014.mjs datei1.jsonl [datei2.jsonl ...]   -> Markdown-Tabelle auf stdout
import { readFileSync } from 'node:fs';
import { metrics } from './lib/strength-run-014.mjs';

const SUM = ['completed', 'aborted', 'darts', 'points', 'pl', 'sP', 'sD', 'sP2', 'sD2', 'sPD', 'f9Pts', 'f9N', 'f9Partial', 'visits', 'busts', 'finishOpp', 'coAttempts', 'checkouts', 'legDartsSum', 'strongerWins'];
export function load(files) {
  const rows = [];
  for (const f of files) for (const line of readFileSync(f, 'utf8').split('\n')) if (line.trim()) rows.push(JSON.parse(line));
  return rows;
}
export function pool(rows) {
  const g = new Map();
  for (const r of rows) {
    const k = `${r.design}|${r.mode}|${r.target}|${r.offset}|${r.calib}`;
    if (!g.has(k)) {
      const a = { design: r.design, mode: r.mode, target: r.target, offset: r.offset, calib: r.calib, seeds: [], seatWins: [0, 0], seatDarts: [0, 0], seatPoints: [0, 0], hits: { S: 0, D: 0, T: 0, SB: 0, DB: 0, Miss: 0 }, strata: { '0-0': [0, 0], '0-1': [0, 0], '1-0': [0, 0], '1-1': [0, 0] } };
      for (const f of SUM) a[f] = 0;
      g.set(k, a);
    }
    const a = g.get(k);
    a.seeds.push(r.seed);
    for (const f of SUM) a[f] += r[f];
    for (let s = 0; s < 2; s++) { a.seatWins[s] += r.seatWins[s]; a.seatDarts[s] += r.seatDarts[s]; a.seatPoints[s] += r.seatPoints[s]; }
    for (const h of Object.keys(a.hits)) a.hits[h] += r.hits[h];
    for (const s of Object.keys(a.strata)) { a.strata[s][0] += r.strata[s][0]; a.strata[s][1] += r.strata[s][1]; }
  }
  return [...g.values()].sort((x, y) => x.mode - y.mode || x.target - y.target || x.offset - y.offset);
}

if (process.argv[1] && process.argv[1].endsWith('strength-report-014.mjs')) {
  const pooled = pool(load(process.argv.slice(2)));
  console.log('| Plan | Modus | Ziel | Seeds | Legs | Ø 3-Dart | 95-%-KI | First9 | Doppel-Quote | Busts/Aufnahme | Darts/Leg |');
  console.log('|---|---|---|---|---|---|---|---|---|---|---|');
  for (const p of pooled) {
    const m = metrics(p);
    const ci = m.ci ? `${m.ci[0].toFixed(2)}–${m.ci[1].toFixed(2)}` : '–';
    const dq = m.doubleQuote === null ? '–' : (100 * m.doubleQuote).toFixed(1) + ' %';
    console.log(`| ${p.design} ${p.offset ? '+' + p.offset : ''} | ${p.mode} | ${p.target} | ${p.seeds.join('/')} | ${p.completed} | ${m.avg3.toFixed(3)} | ${ci} | ${m.first9.toFixed(2)} | ${dq} | ${(100 * m.bustRate).toFixed(2)} % | ${m.dartsPerLeg.toFixed(1)} |`);
  }
}
