// Ermittelt je Stufe 7–10 den Trefferquoten-Faktor, bei dem Ø 3 Darts (beide Spieler)
// nahe der Mitte des Zielbereichs liegt. Bisektion, feste Seeds, 300 Legs je Schritt.
import { CALIBRATION, LEVEL_TARGETS, createMatch, playBotMatch } from '../src/engine/index.js';

function avgFor(id, legs = 300, seedBase = 555000) {
  let pts = 0; let darts = 0;
  for (let i = 0; i < legs; i++) {
    const m = createMatch({ mode: 501, players: [{ bot: id }, { bot: id }], starter: { policy: 'alternate', first: i % 2 }, seed: seedBase + id * 1000 + i, keepHistory: false });
    playBotMatch(m);
    for (const r of m.log) { pts += r.creditedPoints; darts++; }
  }
  return (pts / darts) * 3;
}

const out = {};
for (const id of [7, 8, 9, 10]) {
  const [lo, hi] = LEVEL_TARGETS[id - 1];
  const mid = (lo + hi) / 2;
  let a = 0.80; let b = 1.00;
  for (let it = 0; it < 7; it++) {
    const g = (a + b) / 2;
    CALIBRATION.acc[id - 1] = g;
    const v = avgFor(id);
    if (v > mid) b = g; else a = g;
  }
  const g = (a + b) / 2;
  CALIBRATION.acc[id - 1] = g;
  out[id] = Number(g.toFixed(4));
  console.log(`Stufe ${id}: Faktor ${g.toFixed(4)} (Ziel-Mitte ${mid})`);
}
console.log(JSON.stringify(out));
