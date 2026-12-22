import { readFileSync, writeFileSync } from 'node:fs';
const STY = ['balanced','scorer','doubles','consistent','streaky'];
const styles = {}; const log = []; let eh = null;
for (const s of STY) {
  const r = JSON.parse(readFileSync(`out-cal-${s}-all.json`, 'utf8'));
  eh = r.engineHash; styles[s] = r.styles[s]; log.push(...r.log);
}
const problems = [];
for (const [s, modes] of Object.entries(styles)) for (const [m, v] of Object.entries(modes)) {
  const pts = v.points;
  for (let i = 1; i < pts.length; i++) if (pts[i][1] <= pts[i-1][1]) problems.push(`${s} ${m}: nicht monoton bei ${pts[i][0]}`);
  const res = log.filter(x => x.style === s && x.mode == +m && x.reachable).map(x => Math.abs(x.residualDev));
  console.log(s.padEnd(11), m.padEnd(4), 'maxTarget', String(v.maxTarget).padEnd(4), 'Stützpunkte', String(pts.length).padEnd(3), 'max|Rest|', Math.max(...res).toFixed(2));
}
console.log('Probleme:', problems.length ? problems : 'keine');
writeFileSync('out-calibration-015.json', JSON.stringify({ version: 1, engineHash: eh, devSeeds: [101,102], legsPerSeed: 1000, styles, log }, null, 2));
writeFileSync('../src/engine/strength-calibration-v3-table.js',
`// Generiert von tools/strength-calibrate-015.mjs und tools/merge-cal-015.mjs (Entwicklungs-Seeds 101,102; je 1000 Legs). Nicht von Hand ändern.\nexport const CALIBRATION_V3 = ${JSON.stringify({ version: 1, styles }, null, 2)};\n`);
