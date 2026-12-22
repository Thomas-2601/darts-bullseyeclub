// Auswertung der Persona-Studie (AP02). Liest app/out/persona-study.json (von simulate-persona-study.mjs).
// Prüft je Persönlichkeit und Stufe, ob die beiden unabhängigen Seed-Sätze überlappende 95-%-Konfidenzintervalle haben (Replikation).
import {readFileSync} from 'node:fs';
const {rows} = JSON.parse(readFileSync(new URL('../out/persona-study.json', import.meta.url), 'utf8'));
const sets = [...new Set(rows.map(r => r.seedSet))];
if (sets.length !== 2) throw new Error('Erwartet genau zwei Seed-Sätze, gefunden: ' + sets.join(', '));
const [sa, sb] = sets;
const key = r => r.type + '|' + r.level;
const bi = new Map(rows.filter(r => r.seedSet === sb).map(r => [key(r), r]));
let ok = 0;
const bad = [];
const lines = [];
for (const r of rows.filter(x => x.seedSet === sa)) {
  const s = bi.get(key(r));
  if (!s) continue;
  const overlap = Math.abs(r.meanDarts - s.meanDarts) <= r.ci95 + s.ci95;
  if (overlap) ok++; else bad.push(`${r.type} L${r.level}: ${r.meanDarts} vs ${s.meanDarts}`);
  lines.push(`${r.type.padEnd(12)} L${String(r.level).padEnd(3)} Satz ${sa} ${r.meanDarts} ± ${r.ci95} | Satz ${sb} ${s.meanDarts} ± ${s.ci95} | sd ${r.sdDarts}/${s.sdDarts} | ${overlap ? 'repliziert' : 'NICHT repliziert'}`);
}
console.log(lines.join('\n'));
console.log(`\nZellen repliziert: ${ok} von ${ok + bad.length}`);
if (bad.length) console.log('Nicht replizierte Zellen:\n' + bad.join('\n'));
