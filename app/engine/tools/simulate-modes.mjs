// Massensimulation der neuen Modi mit Computergegnern. Ausgabe: out/modes-0.3.0-seed<seed>.csv
// Aufruf: node tools/simulate-modes.mjs [Spiele je Kombination, Standard 1000] [seed, Standard 12345]
// Dimensionen: Modus × Variante × Stufe 1–10 × Spielertyp (balanced, scorer, doubles, consistent, streaky).
// mean_darts = Darts je Spieler; bei Cricket und Killer geteilt durch die Spieleranzahl;
// beim 121-Training Darts je Versuch. mean_score: Punkte bzw. Endziel (121-Training).
import { writeFileSync, mkdirSync } from 'node:fs';
import {
  createAtc, playBotAtcVisit, createCricket, playBotCricketVisit, createKiller, playBotKillerVisit,
  createRounds, playBotRoundsVisit, createLadder121, playBotLadderVisit, PLAYER_TYPES,
} from '../src/engine/index.js';

const games = Number(process.argv[2] ?? 1000);
const seed = Number(process.argv[3] ?? 12345);
if (!Number.isInteger(games) || games < 1 || games > 10000) throw new RangeError('games: 1–10000');
if (!Number.isInteger(seed)) throw new RangeError('seed: ganze Zahl');
const MAX_ITER = 5000;
mkdirSync(new URL('../out/', import.meta.url), { recursive: true });

const rows = ['game,variant,type,level,games,finished,aborted,mean_darts,mean_score,mean_turns'];

function run(label, variant, type, level, make, step, metric) {
  let finished = 0, aborted = 0, dartsSum = 0, scoreSum = 0, turnsSum = 0;
  for (let i = 0; i < games; i++) {
    let s = make(i);
    let it = 0;
    while (!s.finished && it++ < MAX_ITER) s = step(s);
    if (!s.finished) { aborted++; continue; }
    finished++;
    const m = metric(s);
    dartsSum += m.darts; scoreSum += m.score; turnsSum += m.turns;
  }
  const f = Math.max(finished, 1);
  rows.push([label, variant, type, level, games, finished, aborted,
    (dartsSum / f).toFixed(2), (scoreSum / f).toFixed(2), (turnsSum / f).toFixed(2)].join(','));
}

const sd = (level, t) => seed + level * 100000 + PLAYER_TYPES.indexOf(t) * 1000000;

for (const type of PLAYER_TYPES) {
  for (const v of ['standard', 'double', 'triple']) {
    for (let level = 1; level <= 10; level++) {
      run('around-the-clock', v, type, level,
        (i) => createAtc({ variant: v, players: [{ bot: level, type }], seed: sd(level, type) + i }),
        playBotAtcVisit,
        (s) => ({ darts: s.players[0].darts, score: 0, turns: s.log.length / 3 }));
    }
  }
  for (const v of ['standard', 'cutthroat', 'noscore', 'tactics']) {
    for (let level = 1; level <= 10; level++) {
      run('cricket', v, type, level,
        (i) => createCricket({ variant: v, players: [{ bot: level, type }, { bot: level, type }], seed: sd(level, type) + i }),
        playBotCricketVisit,
        (s) => ({ darts: s.log.length / 2, score: s.players[0].score, turns: s.log.length / 6 }));
    }
  }
  for (let level = 1; level <= 10; level++) {
    run('killer', 'standard', type, level,
      (i) => createKiller({ players: [{ bot: level, type }, { bot: level, type }, { bot: level, type }], seed: sd(level, type) + i }),
      playBotKillerVisit,
      (s) => ({ darts: s.log.length / 3, score: 0, turns: s.log.length / 9 }));
  }
  for (const g of ['countup', 'highscore', 'halveit', 'shanghai']) {
    for (let level = 1; level <= 10; level++) {
      run('rounds', g, type, level,
        (i) => createRounds({ game: g, players: [{ bot: level, type }], seed: sd(level, type) + i }),
        playBotRoundsVisit,
        (s) => ({ darts: s.log.length, score: s.players[0].score, turns: s.log.length / 3 }));
    }
  }
  for (let level = 1; level <= 10; level++) {
    run('checkout-121', 'ladder', type, level,
      (i) => createLadder121({ attempts: 10, bot: level, type, seed: sd(level, type) + i }),
      playBotLadderVisit,
      (s) => ({ darts: s.results.reduce((a, r) => a + r.darts, 0) / Math.max(1, s.results.length), score: s.target, turns: s.log.length / 3 }));
  }
}

const file = new URL(`../out/modes-0.3.0-seed${seed}.csv`, import.meta.url);
writeFileSync(file, rows.join('\n') + '\n');
console.log('geschrieben:', rows.length - 1, 'Zeilen');
