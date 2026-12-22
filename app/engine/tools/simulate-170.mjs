// Reproduzierbare Simulation des 170 Shootouts (C12). Ausgabe: out/shootout170-seed<seed>.csv
// Aufruf: node tools/simulate-170.mjs [Spiele je Kombination, Standard 1000] [seed, Standard 12345]
// Solo-Computer je Stufe 1–10, Spielertyp und Slots (3/6/9). Je Spiel zehn Versuche.
import { writeFileSync, mkdirSync } from 'node:fs';
import { createShootout, playBotShootoutVisit, standings } from '../src/engine/modes/shootout170.js';
import { PLAYER_TYPES } from '../src/engine/index.js';

const games = Number(process.argv[2] ?? 1000);
const seed = Number(process.argv[3] ?? 12345);
if (!Number.isInteger(games) || games < 1 || games > 10000) throw new RangeError('games: 1–10000');
mkdirSync(new URL('../out/', import.meta.url), { recursive: true });

const rows = ['slots,type,level,games,finished,mean_successes,mean_darts_in_successes,share_with_3plus_successes'];
for (const slots of [3, 6, 9]) {
  for (const type of PLAYER_TYPES) {
    for (let level = 1; level <= 10; level++) {
      let fin = 0, succ = 0, dsum = 0, dcount = 0, three = 0;
      for (let i = 0; i < games; i++) {
        let s = createShootout({ players: [{ name: 'Bot', bot: level, type }], slots, seed: seed + level * 100000 + i * 7 + slots });
        let g = 0;
        while (!s.finished && g++ < 5000) s = playBotShootoutVisit(s);
        if (!s.finished) continue;
        fin++;
        const ok = s.players[0].results.filter((r) => r.ok);
        succ += ok.length;
        dsum += ok.reduce((a, r) => a + r.darts, 0);
        dcount += ok.length;
        if (ok.length >= 3) three++;
      }
      const f = Math.max(fin, 1);
      rows.push([slots, type, level, games, fin, (succ / f).toFixed(3), dcount ? (dsum / dcount).toFixed(2) : '', (three / f).toFixed(3)].join(','));
    }
  }
}
writeFileSync(new URL(`../out/shootout170-seed${seed}.csv`, import.meta.url), rows.join('\n') + '\n');
console.log('geschrieben:', rows.length - 1, 'Zeilen');
