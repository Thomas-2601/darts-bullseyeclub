// Direktduelle (AP02): Ziel t gegen Ziel t+d (d = 0, 5, 10).
// Sitz des stärkeren Spielers wechselt pro Leg (leg%2), Starter unabhängig davon (floor(leg/2)%2).
// So hebt sich ein Sitzeffekt der Engine heraus; Starter-Effekt wird getrennt ausgewiesen.
// Aufruf: node tools/strength-duel.mjs --out out/strength/duel-501.jsonl --seed 1 --legs 1000
import { createMatch } from '../src/engine/x01.js';
import { playBotMatch } from '../src/engine/bot.js';
import { mkdirSync, existsSync, readFileSync, appendFileSync } from 'node:fs';
import { dirname } from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, arr) => (a.startsWith('--') ? [...acc, [a.slice(2), arr[i + 1]]] : acc), []));
const out = args.out ?? 'out/strength/duel-501.jsonl';
const seed = Number(args.seed ?? 1);
const legs = Number(args.legs ?? 1000);
const mode = Number(args.mode ?? 501);
const bases = Array.from({ length: 17 }, (_, i) => 20 + i * 5); // 20…100
const offsets = [0, 5, 10];
mkdirSync(dirname(out), { recursive: true });
const done = new Set();
if (existsSync(out)) for (const l of readFileSync(out, 'utf8').split('\n')) if (l.trim()) { const r = JSON.parse(l); done.add(`${r.base}|${r.offset}|${r.seed}|${r.mode}`); }

for (const base of bases) for (const offset of offsets) {
  if (done.has(`${base}|${offset}|${seed}|${mode}`)) continue;
  const S = { strongerWins: 0, completed: 0, aborted: 0, darts: 0, sN: 0, sW: 0, oN: 0, oW: 0 };
  for (let leg = 1; leg <= legs; leg++) {
    const strongerSeat = leg % 2;
    const starter = Math.floor(leg / 2) % 2;
    const targets = [0, 1].map((seat) => (seat === strongerSeat ? base + offset : base));
    const m = createMatch({
      mode, start: 'straight', end: 'double', starter,
      seed: (seed * 1000003 + leg * 7919 + base * 131 + offset * 17) >>> 0,
      keepHistory: false,
      players: [0, 1].map((seat) => ({ name: seat === strongerSeat ? 'stark' : 'schwach', bot: 5,
        strength: { version: 1, target: targets[seat], seed: targets[seat] === base + offset ? seed * 2 + 2 : seed * 2 + 1 } })),
    });
    if (!playBotMatch(m, 5000)) { S.aborted++; continue; }
    S.completed++;
    S.darts += m.log.length;
    const won = m.winner === strongerSeat;
    if (won) S.strongerWins++;
    if (starter === strongerSeat) { S.sN++; if (won) S.sW++; } else { S.oN++; if (won) S.oW++; }
  }
  appendFileSync(out, JSON.stringify({
    base, offset, seed, mode, legs, strongerTarget: base + offset, weakerTarget: base,
    completed: S.completed, aborted: S.aborted,
    strongerWinShare: Number((S.strongerWins / S.completed).toFixed(4)),
    strongerWinShareWhenStarting: S.sN ? Number((S.sW / S.sN).toFixed(4)) : null,
    strongerWinShareWhenNotStarting: S.oN ? Number((S.oW / S.oN).toFixed(4)) : null,
    dartsPerLeg: Number((S.darts / S.completed).toFixed(2)),
  }) + '\n');
}
console.log('fertig', out);
