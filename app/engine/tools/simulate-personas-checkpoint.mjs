// Massensimulation Bot v3 mit Checkpoints (0.11.1, P0).
// Je Kombination (Persona × Stufe × Seed) wird genau eine Zeile in den Checkpoint-Ordner geschrieben,
// sobald sie vollständig berechnet ist. Ein Neustart überspringt bereits abgeschlossene Kombinationen.
//
// Aufruf (alle Parameter optional):
//   node tools/simulate-personas-checkpoint.mjs legs=1000 seeds=12345,987654 personas=balanced,scorer \
//        levels=1-10 out=out/v3-run maxSeconds=0
// maxSeconds=0 bedeutet: keine Zeitgrenze. Wird die Grenze erreicht, werden keine neuen Kombinationen begonnen.
//
// Kennzeichnung: status "complete" (alle Legs), "partial" (Zeitgrenze erreicht, nicht ausgewertet),
// Abbrüche (Dartlimit überschritten) werden als "aborts" gezählt und nie stillschweigend verworfen.
import { createMatch, exportMatch } from '../src/engine/x01.js';
import { playBotMatch, LEVEL_TARGETS } from '../src/engine/bot.js';
import { PERSONA_IDS } from '../src/engine/bot3.js';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const args = Object.fromEntries(process.argv.slice(2).map((a) => {
  const i = a.indexOf('='); return i < 0 ? [a, true] : [a.slice(0, i), a.slice(i + 1)];
}));
const legs = Number(args.legs ?? 1000);
const seeds = String(args.seeds ?? '12345,987654').split(',').map(Number);
const personas = args.personas ? String(args.personas).split(',') : PERSONA_IDS;
const [lvFrom, lvTo] = String(args.levels ?? '1-10').split('-').map(Number);
const outDir = String(args.out ?? 'out/v3-run');
const maxSeconds = Number(args.maxSeconds ?? 0);
const DART_LIMIT = 5000;

for (const p of personas) if (!PERSONA_IDS.includes(p)) throw new Error(`Unbekannte Persona: ${p}`);

// Run-ID aus allen Parametern, damit Checkpoints nicht zwischen Läufen mit anderen Einstellungen gemischt werden.
const manifest = { engine: 'claude-0.11.1-wip', botVersion: 3, legs, seeds, personas, levels: [lvFrom, lvTo], dartLimit: DART_LIMIT };
const runId = createHash('sha256').update(JSON.stringify(manifest)).digest('hex').slice(0, 16);
mkdirSync(outDir, { recursive: true });
const cpFile = join(outDir, `checkpoints-${runId}.jsonl`);
const manFile = join(outDir, 'manifest.json');
if (!existsSync(manFile)) writeFileSync(manFile, JSON.stringify({ runId, ...manifest }, null, 2));

// Bereits abgeschlossene Kombinationen einlesen. Defekte letzte Zeile (Abbruch mitten im Schreiben) wird ignoriert.
const done = new Set();
if (existsSync(cpFile)) {
  for (const line of readFileSync(cpFile, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    try { const r = JSON.parse(line); if (r.status === 'complete') done.add(r.key); } catch { /* defekte Zeile */ }
  }
}

function legMetrics(m, idx) {
  const darts = m.log.filter((r) => r.player === idx);
  const visits = new Map();
  for (const r of darts) {
    const k = r.leg + ':' + r.visit;
    if (!visits.has(k)) visits.set(k, { pts: 0, first: r.remainingBefore, bust: false, checkout: false, darts: 0 });
    const v = visits.get(k);
    v.pts += r.creditedPoints; v.darts++;
    if (r.bust) v.bust = true;
    if (r.checkout) v.checkout = true;
  }
  const out = { darts: darts.length, pts: darts.reduce((a, r) => a + r.creditedPoints, 0), first9: darts.slice(0, 9).reduce((a, r) => a + r.creditedPoints, 0),
    visits: visits.size, t180: 0, t140: 0, t100: 0, bust: 0, attempts: 0, success: 0, highest: 0,
    dAim: 0, dHit: 0 };
  for (const v of visits.values()) {
    if (v.pts === 180) out.t180++;
    if (v.pts >= 140) out.t140++;
    if (v.pts >= 100) out.t100++;
    if (v.bust) out.bust++;
    if (v.first <= 170) { out.attempts++; if (v.checkout) { out.success++; out.highest = Math.max(out.highest, v.pts); } }
  }
  for (const r of darts) if (r.aim && r.aim.mult === 2 && r.aim.num !== 25) { out.dAim++; if (r.hit.mult === 2) out.dHit++; }
  return out;
}

const quantile = (arr, q) => { const s = [...arr].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(q * (s.length - 1)))]; };
const t0 = Date.now();
let stopped = false;
const summary = [];

for (const seed of seeds) for (const persona of personas) for (let level = lvFrom; level <= lvTo; level++) {
  const key = `${persona}|${level}|${seed}`;
  if (done.has(key)) { summary.push(`${key} übersprungen (Checkpoint vorhanden)`); continue; }
  if (maxSeconds > 0 && (Date.now() - t0) / 1000 >= maxSeconds) { stopped = true; break; }

  const tStart = Date.now();
  const sums = { darts: 0, pts: 0, first9: 0, visits: 0, t180: 0, t140: 0, t100: 0, bust: 0, attempts: 0, success: 0, highest: 0, dAim: 0, dHit: 0 };
  const legDarts = [];
  let aborts = 0, completedLegs = 0;
  for (let i = 0; i < legs; i++) {
    const legSeed = seed + level * 1000003 + PERSONA_IDS.indexOf(persona) * 7919 + i;
    const m = createMatch({ mode: 501, players: [{ name: 'Bot', bot: level, type: persona }], seed: legSeed, botVersion: 3 });
    if (!playBotMatch(m, DART_LIMIT)) { aborts++; continue; }
    const s = legMetrics(m, 0);
    for (const k of Object.keys(sums)) sums[k] += s[k];
    legDarts.push(s.darts);
    completedLegs++;
  }
  const [lo, hi] = LEVEL_TARGETS[level - 1];
  const avg3 = sums.darts ? (sums.pts / sums.darts) * 3 : null;
  const row = {
    key, runId, persona, level, seed, legsRequested: legs, legsCompleted: completedLegs, aborts,
    status: aborts === 0 && completedLegs === legs ? 'complete' : 'partial',
    avg3: avg3 === null ? null : +avg3.toFixed(2), first9: completedLegs ? +(sums.first9 / completedLegs / 3).toFixed(2) : null,
    targetLo: lo, targetHi: hi, inTarget: avg3 === null ? null : avg3 >= lo && avg3 <= hi,
    checkoutPct: sums.attempts ? +((sums.success / sums.attempts) * 100).toFixed(2) : null,
    doublePct: sums.dAim ? +((sums.dHit / sums.dAim) * 100).toFixed(2) : null,
    dartsPerLegMedian: legDarts.length ? quantile(legDarts, 0.5) : null,
    dartsPerLegP90: legDarts.length ? quantile(legDarts, 0.9) : null,
    dartsPerLegMin: legDarts.length ? Math.min(...legDarts) : null,
    dartsPerLegMax: legDarts.length ? Math.max(...legDarts) : null,
    count180: sums.t180, count140: sums.t140, count100: sums.t100,
    bustPctVisits: sums.visits ? +((sums.bust / sums.visits) * 100).toFixed(2) : null,
    highestFinish: sums.highest, seconds: +((Date.now() - tStart) / 1000).toFixed(1),
  };
  // Atomar genug für eine Zeile: eine Zeile pro Kombination, nur nach vollständiger Berechnung.
  appendFileSync(cpFile, JSON.stringify(row) + '\n');
  summary.push(`${key} Ø ${row.avg3} (${lo}-${hi}) ${row.inTarget ? 'im Band' : 'AUSSERHALB'} Abbrüche ${aborts} [${row.status}]`);
  console.log(summary[summary.length - 1]);
}
if (stopped) console.log('Zeitgrenze erreicht: restliche Kombinationen nicht begonnen, Lauf kann fortgesetzt werden.');
