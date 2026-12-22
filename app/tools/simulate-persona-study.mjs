// AP02: Simulationsstudie für Computer-Persönlichkeiten (Botversion 3).
// Solo-501, je Kombination (Persönlichkeit, Stufe, Seed-Satz) mindestens 1000 Legs, zwei unabhängige Seed-Sätze.
// Gemessen: Darts je Leg (Mittelwert, Streuung als Konstanz-Maß) mit 95-%-Konfidenzintervall.
// Verändert keine Engine-Dateien. Ausgabe: app/out/persona-study.json (eine Datei, alle Zellen).
//
// Einstellungen (Umgebungsvariablen):
//   CPU_SHARE  Anteil der Kerne, der genutzt wird (Standard 0.8 = 80 %). Mindestens 1 Arbeiter.
//   WORKERS    fester Arbeiterwert; überschreibt CPU_SHARE.
//   LEGS       Legs je Kombination (Standard 1000).
//   LEVELS     Stufen, kommagetrennt (Standard 1,3,5,7,9,10).
import {createMatch} from '../engine/src/engine/x01.js';
import {playBotMatch} from '../engine/src/engine/bot.js';
import {PERSONAS} from '../engine/src/engine/bot3.js';
import {writeFileSync} from 'node:fs';
import {availableParallelism} from 'node:os';
import {fork} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const LEGS = Number(process.env.LEGS ?? 1000);
const SEED_SETS = [0x1a2b3c4d, 0x5e6f7a8b]; // zwei unabhängige Basis-Seeds
const LEVELS = (process.env.LEVELS ?? '1,3,5,7,9,10').split(',').map(Number);
const TYPES = Object.keys(PERSONAS);
const CELLS = [];
SEED_SETS.forEach((base, si) => TYPES.forEach((type, t) => LEVELS.forEach(level => CELLS.push({si, base, t, type, level}))));

function workerCount() {
  const cores = availableParallelism();
  if (process.env.WORKERS) return Math.max(1, Math.min(cores, Number(process.env.WORKERS)));
  const share = Number(process.env.CPU_SHARE ?? 0.8);
  return Math.max(1, Math.floor(cores * share));
}

// Unabhängige Seeds je Leg: Hash aus Basis, Persönlichkeit, Stufe und Legnummer.
function legSeed(base, t, lvl, i) {
  let h = (base ^ Math.imul(t + 1, 0x9e3779b1) ^ Math.imul(lvl, 0x85ebca77) ^ Math.imul(i + 1, 0xc2b2ae3d)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

function cell({type, level, base, t}) {
  const darts = [];
  let aborted = 0;
  for (let i = 0; i < LEGS; i++) {
    const m = createMatch({mode: 501, botVersion: 3, players: [{name: 'CPU', bot: level, type}], seed: legSeed(base, t, level, i), keepHistory: false});
    if (!playBotMatch(m, 5000)) { aborted++; continue; }
    darts.push(m.log.length);
  }
  const n = darts.length;
  const mean = darts.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(darts.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1));
  const ci = 1.96 * sd / Math.sqrt(n);
  return {type, level, seedSet: base.toString(16), legs: n, aborted, meanDarts: +mean.toFixed(3), ci95: +ci.toFixed(3), sdDarts: +sd.toFixed(3)};
}

// Arbeiter-Modus: läuft als Kindprozess und bearbeitet die ihm zugeteilten Zellen.
if (process.env.STUDY_WORKER === '1') {
  const mine = JSON.parse(process.env.STUDY_CELLS);
  for (const c of mine) process.send({row: cell(CELLS[c])});
  process.exit(0);
}

const W = workerCount();
const shares = Array.from({length: W}, () => []);
CELLS.forEach((_, idx) => shares[idx % W].push(idx));
console.log(`Arbeiter: ${W} von ${availableParallelism()} Kernen, Zellen: ${CELLS.length}, Legs je Zelle: ${LEGS}`);
const rows = [];
const self = fileURLToPath(import.meta.url);
await Promise.all(shares.map(list => new Promise((resolve, reject) => {
  const child = fork(self, [], {env: {...process.env, STUDY_WORKER: '1', STUDY_CELLS: JSON.stringify(list)}});
  child.on('message', msg => { rows.push(msg.row); console.log(`${msg.row.type.padEnd(12)} L${String(msg.row.level).padEnd(3)} Satz ${msg.row.seedSet}: ${msg.row.meanDarts} ± ${msg.row.ci95} Darts (sd ${msg.row.sdDarts}, n=${msg.row.legs}, abgebrochen ${msg.row.aborted})`); });
  child.on('exit', code => code === 0 ? resolve() : reject(new Error('Arbeiter beendet mit Code ' + code)));
})));
rows.sort((x, y) => x.seedSet.localeCompare(y.seedSet) || TYPES.indexOf(x.type) - TYPES.indexOf(y.type) || x.level - y.level);
writeFileSync(new URL('../out/persona-study.json', import.meta.url), JSON.stringify({legs: LEGS, workers: W, seedSets: SEED_SETS.map(s => s.toString(16)), rows}, null, 2) + '\n');
console.log('Zellen: ' + rows.length + ', Legs gesamt: ' + rows.reduce((n, r) => n + r.legs, 0));
