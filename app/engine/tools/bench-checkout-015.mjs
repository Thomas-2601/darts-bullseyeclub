// Benchmark Checkout 0.15.0: Laufzeit je Empfehlung und je Fehlwurf-Berechnung (p50/p95 in Millisekunden).
import { recommend, missAlternatives } from '../src/engine/checkout-pro.js';
import { writeFileSync } from 'node:fs';
const times = { recommend: [], missAlternatives: [] };
const rules = ['double', 'straight', 'master'];
const t0 = performance.now();
for (const rule of rules) for (const profile of ['pro', 'beginner']) for (let d = 1; d <= 3; d++) for (let r = 2; r <= 170; r++) {
  const s = performance.now(); recommend({ remaining: r, dartsLeft: d, rule, profile }); times.recommend.push(performance.now() - s);
}
for (let r = 2; r <= 170; r++) for (const planned of ['T20', 'S20', 'D16', 'T19']) {
  const s = performance.now(); missAlternatives({ remaining: r, dartsLeft: 3, planned: { label: planned }, rule: 'double' }); times.missAlternatives.push(performance.now() - s);
}
const pct = (a, p) => { const b = [...a].sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(p * b.length))]; };
const out = { node: process.version, cpus: 2, sampleCounts: { recommend: times.recommend.length, missAlternatives: times.missAlternatives.length }, ms: {} };
for (const k of Object.keys(times)) out.ms[k] = { p50: +pct(times[k], 0.5).toFixed(4), p95: +pct(times[k], 0.95).toFixed(4), max: +Math.max(...times[k]).toFixed(4) };
out.totalMs = +(performance.now() - t0).toFixed(0);
writeFileSync('out-bench-checkout-015.json', JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
