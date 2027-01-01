// Schweizer System (AP 05 PRO, 0.11.3; Fehlerbehebung und Replay-Import in 0.12.0).
// Reine Funktionen, keine Seiteneffekte, versioniertes Speicherformat.
//
// Entscheidungen (dokumentiert in docs/TOURNAMENT-SWISS.md):
//   S1  Setzung: deterministisch aus Seed und normiertem Namen (Hash). Gleicher Seed, gleiche Setzung.
//   S2  Paarung je Runde: Rangfolge nach Punkten, Buchholz, Leg-Differenz, Legs, Setzung. Gepaart wird über die
//       ganze Runde mit Rückverfolgung: Ziel ist die minimale Zahl an Wiederholungen, Gegner werden möglichst
//       nah in der Rangfolge gewählt. Suchgrenze SEARCH_LIMIT Knoten; danach bestes gefundenes Ergebnis.
//   S3  Wiederholungen sind nur erlaubt, wenn keine wiederholungsfreie Runde existiert. Ihre Anzahl wird
//       im Feld rematches gezählt und beim Import nachgerechnet.
//   S4  Ungerade Teilnehmerzahl: Freilos an den niedrigsten Teilnehmer ohne bisheriges Freilos.
//   S5  Punkte: Sieg 2, Freilos 2, Niederlage 0. Kein Unentschieden.
//   S6  Buchholz: Summe der Punkte aller bisherigen Gegner (Freilos hat keinen Gegner).
//   S7  Rundenzahl: Standard ceil(log2 n), mindestens 3, höchstens 50.
//   S8  Namen werden getrimmt, Mehrfachleerzeichen zusammengezogen. Gleiche Namen ohne Groß-/Kleinschreibung
//       sind nach Normalisierung identisch und werden abgelehnt.
//   S9  Import = Replay: Aus Teilnehmern, Seed und Runden wird der Turnierverlauf neu berechnet. Stimmen
//       Paarungen, Freilose, Rematch-Zähler und Setzung nicht überein, wird der Stand abgelehnt.
import { isInt } from './validate.js';

export const SWISS_FORMAT = 'darts-swiss';
export const SWISS_VERSION = 1;
export const WIN_POINTS = 2;
export const BYE_POINTS = 2;
export const SEARCH_LIMIT = 200000;

function hash32(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function normalizeName(raw) {
  if (typeof raw !== 'string') throw new RangeError('Teilnehmername ungültig');
  return raw.replace(/\s+/g, ' ').trim();
}

export function defaultRounds(n) {
  return Math.max(3, Math.ceil(Math.log2(n)));
}

const pairKey = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);

export function createSwiss({ players, rounds, seed = 1 } = {}) {
  if (!Array.isArray(players) || players.length < 4 || players.length > 128) throw new RangeError('4 bis 128 Teilnehmer');
  if (!isInt(seed, 0, 0xffffffff)) throw new RangeError('seed: ganze Zahl');
  const seen = new Set();
  const ps = players.map((p, i) => {
    const name = normalizeName(typeof p === 'string' ? p : p?.name);
    if (!name || name.length > 40) throw new RangeError('Teilnehmername ungültig');
    const key = name.toLowerCase();
    if (seen.has(key)) throw new RangeError('Teilnehmernamen müssen eindeutig sein (ohne Groß-/Kleinschreibung)');
    seen.add(key);
    return { id: i + 1, name, seedKey: hash32(`${seed}:${key}`) };
  });
  const seeding = [...ps].sort((a, b) => a.seedKey - b.seedKey || a.id - b.id).map((p) => p.id);
  const R = rounds === undefined ? defaultRounds(ps.length) : rounds;
  if (!isInt(R, 1, 50)) throw new RangeError('Rundenzahl 1–50');
  return { format: SWISS_FORMAT, version: SWISS_VERSION, seed, players: ps.map(({ id, name }) => ({ id, name })), seeding,
    rounds: R, round: 0, matches: [], byes: [], rematches: 0 };
}

// Rangfolge. Buchholz braucht die Punkte aller Teilnehmer, daher zweistufig.
function standings(t) {
  const rows = new Map(t.players.map((p) => [p.id, { id: p.id, name: p.name, points: 0, wins: 0, losses: 0, legsWon: 0, legsLost: 0, byes: 0, opponents: [] }]));
  for (const m of t.matches) {
    if (!m.done) continue;
    const a = rows.get(m.a), b = rows.get(m.b);
    const w = m.legsA > m.legsB ? a : b, l = w === a ? b : a;
    w.wins++; w.points += WIN_POINTS; l.losses++;
    a.legsWon += m.legsA; a.legsLost += m.legsB; b.legsWon += m.legsB; b.legsLost += m.legsA;
    a.opponents.push(m.b); b.opponents.push(m.a);
  }
  for (const bye of t.byes) { const r = rows.get(bye.player); r.byes++; r.points += BYE_POINTS; r.wins++; }
  for (const r of rows.values()) r.buchholz = r.opponents.reduce((s, id) => s + rows.get(id).points, 0);
  const seedPos = new Map(t.seeding.map((id, i) => [id, i]));
  return [...rows.values()]
    .map((r) => ({ ...r, legDiff: r.legsWon - r.legsLost }))
    .sort((x, y) => y.points - x.points || y.buchholz - x.buchholz || y.legDiff - x.legDiff || y.legsWon - x.legsWon || seedPos.get(x.id) - seedPos.get(y.id));
}

export function standingsOf(t) { return standings(t).map(({ opponents, ...r }) => r); }

// Paarung der Teilnehmer in Rangfolge mit Rückverfolgung. Gibt { pairs, repeats, nodes } zurück.
function pairOrdered(order, played) {
  let best = null, nodes = 0;
  const pairs = [];
  function dfs(rem, repeats) {
    if (best && best.repeats === 0) return;
    if (rem.length === 0) {
      if (!best || repeats < best.repeats) best = { pairs: pairs.slice(), repeats };
      return;
    }
    if (best && repeats >= best.repeats) return;
    if (++nodes > SEARCH_LIMIT && best) return;
    const a = rem[0];
    for (let j = 1; j < rem.length; j++) {
      const b = rem[j];
      const rep = played.has(pairKey(a, b)) ? 1 : 0;
      pairs.push({ a, b });
      dfs(rem.slice(1, j).concat(rem.slice(j + 1)), repeats + rep);
      pairs.pop();
      if (best && best.repeats === 0) return;
    }
  }
  dfs(order, 0);
  return { pairs: best.pairs, repeats: best.repeats, nodes };
}

// Paarungen der nächsten Runde. Ändert t nicht.
export function pairNextRound(t) {
  if (t.round >= t.rounds) throw new Error('Turnier ist beendet');
  if (t.round > 0 && t.matches.filter((m) => m.round === t.round).some((m) => !m.done)) throw new Error('Runde noch nicht vollständig');
  const table = standings(t).map((r) => r.id);
  const played = new Set(t.matches.map((m) => pairKey(m.a, m.b)));
  const byeUsed = new Set(t.byes.map((b) => b.player));
  let pool = table;
  let bye = null;
  if (pool.length % 2 === 1) {
    bye = [...pool].reverse().find((id) => !byeUsed.has(id)) ?? pool[pool.length - 1]; // S4
    pool = pool.filter((id) => id !== bye);
  }
  const res = pairOrdered(pool, played);
  return { round: t.round + 1, pairs: res.pairs, bye, rematches: res.repeats };
}

export function startNextRound(t) {
  const p = pairNextRound(t);
  const next = JSON.parse(JSON.stringify(t));
  next.round = p.round;
  for (const { a, b } of p.pairs) next.matches.push({ round: p.round, a, b, legsA: 0, legsB: 0, done: false });
  if (p.bye !== null) next.byes.push({ round: p.round, player: p.bye });
  next.rematches += p.rematches;
  validate(next);
  return next;
}

export function recordResult(t, { a, b, legsA, legsB }) {
  for (const v of [a, b, legsA, legsB]) if (!isInt(v, 0, 1000)) throw new RangeError('Ergebnisfelder: ganze Zahlen');
  const next = JSON.parse(JSON.stringify(t));
  const m = next.matches.find((x) => x.round === next.round && ((x.a === a && x.b === b) || (x.a === b && x.b === a)));
  if (!m) throw new RangeError('Paarung nicht in der aktuellen Runde');
  if (m.done) throw new RangeError('Paarung bereits eingetragen');
  if (legsA === legsB) throw new RangeError('Ein Match braucht einen Sieger (keine Unentschieden)');
  if (m.a === a) { m.legsA = legsA; m.legsB = legsB; } else { m.legsA = legsB; m.legsB = legsA; }
  m.done = true;
  validate(next);
  return next;
}

// Strukturprüfung (ohne Replay).
export function validate(t) {
  if (!t || t.format !== SWISS_FORMAT || t.version !== SWISS_VERSION) throw new RangeError('Swiss-Speicherstand: Format oder Version falsch');
  if (!Array.isArray(t.players) || t.players.length < 4 || t.players.length > 128) throw new RangeError('Teilnehmerzahl 4–128');
  const ids = new Set(t.players.map((p) => p.id));
  if (ids.size !== t.players.length) throw new RangeError('Teilnehmer-IDs doppelt');
  const names = new Set();
  for (const p of t.players) {
    if (normalizeName(p.name) !== p.name || !p.name) throw new RangeError('Teilnehmername nicht normalisiert');
    if (names.has(p.name.toLowerCase())) throw new RangeError('Teilnehmernamen doppelt');
    names.add(p.name.toLowerCase());
  }
  if (!Array.isArray(t.seeding) || t.seeding.length !== t.players.length || new Set(t.seeding).size !== t.seeding.length || t.seeding.some((id) => !ids.has(id))) {
    throw new RangeError('Setzung ungültig (doppelte oder fremde IDs)');
  }
  if (!isInt(t.rounds, 1, 50) || !isInt(t.round, 0, t.rounds)) throw new RangeError('Rundenzahl passt nicht');
  if (!isInt(t.rematches, 0, 100000)) throw new RangeError('rematches ungültig');
  const perRound = new Map();
  for (const m of t.matches) {
    if (!ids.has(m.a) || !ids.has(m.b) || m.a === m.b) throw new RangeError('Paarung ungültig');
    if (!isInt(m.round, 1, t.round)) throw new RangeError('Paarung in unbekannter Runde');
    if (m.done && (!isInt(m.legsA, 0, 1000) || !isInt(m.legsB, 0, 1000) || m.legsA === m.legsB)) throw new RangeError('Ergebnis ungültig');
    if (!m.done && (m.legsA !== 0 || m.legsB !== 0)) throw new RangeError('offene Paarung mit Ergebnis');
    const r = perRound.get(m.round) ?? new Set();
    if (r.has(m.a) || r.has(m.b)) throw new RangeError('Teilnehmer doppelt in einer Runde');
    r.add(m.a); r.add(m.b); perRound.set(m.round, r);
  }
  const byeCount = new Map();
  for (const b of t.byes) {
    if (!ids.has(b.player) || !isInt(b.round, 1, t.round)) throw new RangeError('Freilos ungültig');
    byeCount.set(b.player, (byeCount.get(b.player) ?? 0) + 1);
    if (byeCount.get(b.player) > 1) throw new RangeError('Freilos mehrfach vergeben');
    if (perRound.get(b.round)?.has(b.player)) throw new RangeError('Freilos und Paarung in derselben Runde');
  }
  // Jede Runde 1..round muss vollständig und in sich abgeschlossen sein (auch wenn Runden fehlen).
  for (let r = 1; r <= t.round; r++) {
    const set = perRound.get(r);
    const byeHere = t.byes.filter((b) => b.round === r).length;
    if (!set || set.size + byeHere !== t.players.length) throw new RangeError(`Runde ${r}: fehlt oder unvollständig`);
    if (t.byes.filter((b) => b.round === r).length > 1) throw new RangeError(`Runde ${r}: mehr als ein Freilos`);
    if (r < t.round && t.matches.some((m) => m.round === r && !m.done)) throw new RangeError(`Runde ${r}: offene Ergebnisse`);
  }
  return true;
}

// Replay: rechnet den Turnierverlauf aus Teilnehmern, Seed und Ergebnissen neu und vergleicht.
export function replaySwiss(t) {
  validate(t);
  let s = createSwiss({ players: t.players, rounds: t.rounds, seed: t.seed });
  if (JSON.stringify(s.seeding) !== JSON.stringify(t.seeding)) throw new RangeError('Setzung nicht reproduzierbar');
  for (let r = 1; r <= t.round; r++) {
    const p = pairNextRound(s);
    const stored = t.matches.filter((m) => m.round === r);
    const storedBye = t.byes.find((b) => b.round === r) ?? null;
    const want = new Set(p.pairs.map((x) => pairKey(x.a, x.b)));
    const have = new Set(stored.map((m) => pairKey(m.a, m.b)));
    if (want.size !== have.size || [...want].some((k) => !have.has(k))) throw new RangeError(`Runde ${r}: Paarungen nicht reproduzierbar`);
    if ((storedBye ? storedBye.player : null) !== p.bye) throw new RangeError(`Runde ${r}: Freilos nicht reproduzierbar`);
    s = startNextRound(s);
    for (const m of stored) {
      if (!m.done) continue;
      s = recordResult(s, { a: m.a, b: m.b, legsA: m.legsA, legsB: m.legsB });
    }
  }
  if (s.rematches !== t.rematches) throw new RangeError(`rematches nicht reproduzierbar (${t.rematches} statt ${s.rematches})`);
  if (JSON.stringify(s.matches) !== JSON.stringify(t.matches) || JSON.stringify(s.byes) !== JSON.stringify(t.byes)) {
    throw new RangeError('Turnierverlauf nicht reproduzierbar');
  }
  return s;
}

export function exportSwiss(t) { return JSON.parse(JSON.stringify(t)); }

export function importSwiss(data) {
  return JSON.parse(JSON.stringify(replaySwiss(data)));
}
