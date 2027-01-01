// Partyspiele: Gotcha, Golf, Baseball, Bermuda. Reine Daten, ohne DOM. Regeln siehe GAME-RULES.md.
//   gotcha:   Von 0 auf genau 301. Steht nach einem Dart dein Stand genau auf dem eines Gegners, fällt dieser auf 0. Über 301: Aufnahme zählt nicht.
//   golf9/18: Loch = Zahl. Doppel 1, Triple 2, Single 4, daneben 5 Schläge. Der beste Dart zählt, ein Doppel beendet das Loch. Wenigste Schläge gewinnen.
//   baseball: Inning = Zahl. Single 1, Doppel 2, Triple 3 Runs. Bei Gleichstand nach neun Innings geht es mit 10, 11 … weiter, höchstens bis 20.
//   bermuda:  13 Runden mit festen Zielen. Treffer zählen ihren Feldwert, eine Runde ohne Treffer halbiert die Punkte (abgerundet).
import { dart } from '../board.js';
import { isInt, isPlainObject } from '../validate.js';
import { botSpec, formen } from './bot-profile.js';
import { verteilung, wirfModus4 } from '../bot4.js';

export const PARTY_GAMES = Object.freeze(['gotcha', 'golf9', 'golf18', 'baseball', 'bermuda']);
export const GOTCHA_ZIEL = 301;
export const BERMUDA_ZIELE = Object.freeze([12, 13, 14, 'D', 15, 16, 17, 'T', 18, 19, 20, 25, 'DB']);
const RUNDEN = Object.freeze({ gotcha: null, golf9: 9, golf18: 18, baseball: 9, bermuda: 13 }), LETZTES_INNING = 20, DANEBEN = 5;
const istGolf = (game) => game === 'golf9' || game === 'golf18';

/** Ziel einer Runde (ab 0): Zahl, 25 für Bull, 'D' und 'T' für jedes Doppel und Triple, 'DB' für Bull 50, null ohne Ziel. */
export const partyZiel = (game, runde) => game === 'gotcha' ? null : game === 'bermuda' ? BERMUDA_ZIELE[runde] ?? null : runde + 1;
const punkte = (num, mult) => num === 0 ? 0 : num * mult;
/** Was ein Dart in dieser Runde bringt: Schläge bei Golf, Runs bei Baseball, sonst Punkte. */
export function partyWert(game, ziel, num, mult) {
  if (game === 'gotcha') return punkte(num, mult);
  if (istGolf(game)) return num === ziel ? [4, 1, 2][mult - 1] : DANEBEN;
  if (game === 'baseball') return num === ziel ? mult : 0;
  if (ziel === 'D') return mult === 2 ? punkte(num, mult) : 0;
  if (ziel === 'T') return mult === 3 ? punkte(num, mult) : 0;
  if (ziel === 'DB') return num === 25 && mult === 2 ? 50 : 0;
  if (ziel === 25) return num === 25 ? 25 : 0; // beide Bullringe zählen hier gleich, Bull 50 hat die eigene Schlussrunde
  return num === ziel ? punkte(num, mult) : 0;
}

export function createParty({ game, players, seed = 1, botModell = null } = {}) {
  if (!PARTY_GAMES.includes(game)) throw new RangeError(`unbekanntes Spiel: ${game}`);
  const min = game === 'gotcha' ? 2 : 1;
  if (!Array.isArray(players) || players.length < min || players.length > 8) throw new RangeError(`Spieleranzahl ${min}–8`);
  if (!isInt(seed, 0, 2 ** 32 - 1)) throw new RangeError('seed: 0–2^32-1');
  const ps = players.map((p, i) => {
    if (!isPlainObject(p)) throw new TypeError('Spieler: Objekt erwartet');
    const { bot, type } = botSpec(p);
    return { name: typeof p.name === 'string' && p.name.trim() ? p.name.trim().slice(0, 40) : `Spieler ${i + 1}`, bot, type, form: 1, score: 0, start: 0, runden: [] };
  });
  if (ps.some((p) => p.bot != null) && botModell !== 4) throw new RangeError('Partyspiele brauchen Computergegner 4');
  const { rng, initRng } = formen(ps, seed, botModell);
  return { game, rounds: RUNDEN[game], players: ps, round: 0, turn: 0, visitDarts: 0, finished: false, winner: null, rng: { algo: rng.algo, state: rng.state }, initRng, seed, log: [], ...(botModell ? { botModell } : {}) };
}

const aufnahme = (s) => s.visitDarts ? s.log.slice(-s.visitDarts) : [];
/** Zwischenstand der laufenden Aufnahme: bester Schlag bei Golf, sonst die Summe. null vor dem ersten Dart. */
export function partyAufnahme(s) {
  const l = aufnahme(s).map((d) => partyWert(s.game, d.target, d.num, d.mult));
  return !l.length ? null : istGolf(s.game) ? Math.min(...l) : l.reduce((a, b) => a + b, 0);
}

export function throwParty(s, input) {
  if (s.finished) throw new Error('Spiel ist beendet');
  const { log, ...rest } = s, n = { ...structuredClone(rest), log: log.slice() }; // Protokolleinträge ändern sich nie, nur neue kommen dazu
  const p = n.players[n.turn], ziel = partyZiel(n.game, n.round);
  let num = 0, mult = 0;
  if (p.bot == null) {
    if (!isPlainObject(input)) throw new TypeError('Dart: Objekt erwartet');
    if (input.num !== 0 || input.mult !== 0) {
      if (!isInt(input.num, 1, 25) || !isInt(input.mult, 1, 3) || (input.num > 20 && input.num !== 25) || (input.num === 25 && input.mult === 3)) throw new RangeError('Dart: ungültiges Feld');
      ({ num, mult } = input);
    }
  } else {
    const r = wirfModus4(n, p, waehleParty(n, n.turn));
    n.rng = r.rng; if (r.dart.num !== 0) ({ num, mult } = r.dart);
  }
  n.visitDarts += 1;
  const e = { player: n.turn, round: n.round, target: ziel, num, mult, visitDart: n.visitDarts };
  n.log.push(e);
  let ende = n.visitDarts === 3;
  if (n.game === 'gotcha') {
    const neu = p.score + punkte(num, mult);
    if (neu > GOTCHA_ZIEL) { p.score = p.start; e.bust = true; ende = true; } else {
      p.score = neu;
      const raus = neu > 0 ? n.players.flatMap((q, i) => i !== n.turn && q.score === neu ? [i] : []) : [];
      if (raus.length) { e.raus = raus; for (const i of raus) { n.players[i].score = 0; n.players[i].start = 0; } }
      if (neu === GOTCHA_ZIEL) { n.finished = true; n.winner = n.turn; return n; }
    }
  } else if (istGolf(n.game)) ende ||= partyWert(n.game, ziel, num, mult) === 1;
  if (!ende) return n;
  if (n.game !== 'gotcha') {
    const wert = partyAufnahme(n);
    p.score = n.game === 'bermuda' && wert === 0 ? Math.floor(p.score / 2) : p.score + wert;
    p.runden.push(wert);
  }
  p.start = p.score; n.visitDarts = 0; n.turn = (n.turn + 1) % n.players.length;
  if (n.turn === 0) { n.round += 1; if (n.rounds != null && n.round >= n.rounds) schluss(n); }
  return n;
}

function schluss(n) {
  const l = n.players.map((p) => p.score), best = istGolf(n.game) ? Math.min(...l) : Math.max(...l), vorn = l.flatMap((x, i) => x === best ? [i] : []);
  if (vorn.length > 1 && n.game === 'baseball' && n.round < LETZTES_INNING) { n.rounds = n.round + 1; return; }
  n.finished = true; n.winner = vorn.length === 1 ? vorn[0] : null;
}

const JEDES = [...Array.from({ length: 20 }, (_, i) => [1, 2, 3].map((m) => dart(i + 1, m))).flat(), dart(25, 1), dart(25, 2)];
/** Zielwahl des Computers: der Dart mit dem besten Erwartungswert aus seiner eigenen Streuung. */
export function waehleParty(s, i) {
  const p = s.players[i], ziel = partyZiel(s.game, s.round), uebrig = 3 - s.visitDarts, wert = (d) => partyWert(s.game, ziel, d.num, d.mult);
  const auswahl = s.game === 'gotcha' ? JEDES : JEDES.filter((d) => istGolf(s.game) ? d.num === ziel : wert(d) > 0);
  const erwartet = (z, f) => verteilung(p.bot, p.type, z).reduce((n, d) => n + d.p * f(d), 0);
  let nutzen;
  if (s.game === 'gotcha') {
    // Gewinnen zählt am meisten, Überwerfen kostet die Aufnahme, ein Rauswurf ist so viel wert wie der halbe Stand des Gegners.
    const gegner = s.players.filter((_, j) => j !== i), plus = (d) => {
      const neu = p.score + punkte(d.num, d.mult);
      if (neu === GOTCHA_ZIEL) return 300;
      if (neu > GOTCHA_ZIEL) return p.start - p.score - 20;
      return neu - p.score + (neu >= GOTCHA_ZIEL - 20 ? 5 : 0) + (neu > 0 ? gegner.reduce((n, g) => n + (g.score === neu ? neu / 2 : 0), 0) : 0);
    };
    nutzen = (z) => erwartet(z, plus);
  } else if (istGolf(s.game)) {
    const bisher = partyAufnahme(s) ?? DANEBEN; nutzen = (z) => -erwartet(z, (d) => Math.min(bisher, wert(d)));
  } else {
    // Bermuda: Solange noch nichts getroffen ist, kostet die Runde die halbe Punktzahl. Je weniger Darts bleiben, desto mehr zählt das sichere Feld.
    const strafe = s.game === 'bermuda' && !partyAufnahme(s) ? p.score / 2 : 0, trifft = (z) => erwartet(z, (d) => wert(d) > 0 ? 1 : 0), sicher = strafe ? Math.max(...auswahl.map(trifft)) : 0;
    nutzen = (z) => erwartet(z, wert) - (strafe ? strafe * (1 - trifft(z)) * (1 - sicher) ** (uebrig - 1) : 0);
  }
  let best = null, w = -Infinity; for (const z of auswahl) { const x = Math.round(nutzen(z) * 1e6) / 1e6; if (x > w) { w = x; best = z; } }
  return dart(best.num, best.mult);
}

export function playBotPartyVisit(s) {
  let n = s; const wer = s.turn;
  if (n.finished || n.players[wer].bot == null) return n;
  do n = throwParty(n, null); while (!n.finished && n.visitDarts > 0);
  return n;
}
