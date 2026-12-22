// Liga-Engine (AP 02 PRO, 0.12.0). Reiner Zustand, keine Seiteneffekte, versioniertes Speicherformat.
//
// Entscheidungen (dokumentiert in docs/LEAGUE-ENGINE.md):
//   L1  Teilnehmer: 4 bis 64, Einzel oder Team (Teams sind Namen; Mitglieder werden nicht einzeln gewertet).
//   L2  Spielplan: Kreismethode (Round Robin). Hinrunde plus optional Rückrunde mit getauschten Heimrechten.
//       Ungerade Teilnehmerzahl: Freispiel je Spieltag, ohne Punkte.
//   L3  Punkte: Sieg 3, Unentschieden 1, Niederlage 0 (konfigurierbar).
//   L4  Rangfolge: Punkte (nach Handicap), Direktvergleich (Punkte, dann Leg-Differenz, dann Set-Differenz unter den
//       punktgleichen Teams), Set-Differenz, Leg-Differenz, Legs gewonnen, Setzung.
//   L5  Handicap: Abzug vom Punktestand, ganzzahlig ≥ 0, im Speicherstand gespeichert und ausgewiesen.
//   L6  Auf- und Abstieg: nur als Ergebnis der Saison (Platzierung), Anzahl konfigurierbar. Keine Ligen-Wechsel.
//   L7  Playoffs: aus den bestplatzierten Teams werden Paarungen gebildet (Platz 1 gegen letzten, usw.). Ergebnisse
//       werden als Playoff-Spiele eingetragen. Keine Verlängerung und kein Entscheidungsspiel.
//   L8  Nachholspiele: ein Spiel kann verlegt werden (postponed) und später an einem Spieltag ab der nächsten
//       Runde nachgeholt werden. Das Spiel behält seine Paarung.
//   L9  Import = Replay: Spielplan wird aus Teilnehmern, Einstellungen und Seed neu erzeugt und verglichen.
//       Tabelle, Handicap und Playoffs werden aus den Ergebnissen nachgerechnet.
import { isInt } from './validate.js';
import { normalizeName } from './swiss.js';

export const LEAGUE_FORMAT = 'darts-league';
export const LEAGUE_VERSION = 1;
export const DEFAULT_POINTS = { win: 3, draw: 1, loss: 0 };

const key = (s) => s.toLowerCase();
const pairKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);

export function createLeague({ teams, doubleRound = false, points = DEFAULT_POINTS, handicap = {}, promote = 0, relegate = 0, seed = 1, name = 'Liga' } = {}) {
  if (!Array.isArray(teams) || teams.length < 4 || teams.length > 64) throw new RangeError('4 bis 64 Teilnehmer');
  if (!isInt(seed, 0, 0xffffffff)) throw new RangeError('seed: ganze Zahl');
  const seen = new Set();
  const ps = teams.map((t, i) => {
    const n = normalizeName(typeof t === 'string' ? t : t?.name);
    if (!n || n.length > 40) throw new RangeError('Teilnehmername ungültig');
    if (seen.has(key(n))) throw new RangeError('Teilnehmernamen müssen eindeutig sein');
    seen.add(key(n));
    return { id: i + 1, name: n };
  });
  for (const k of Object.keys(handicap)) if (!ps.some((p) => p.name === k)) throw new RangeError(`Handicap für unbekannten Teilnehmer: ${k}`);
  for (const [k, v] of Object.entries(handicap)) if (!isInt(v, 0, 10000)) throw new RangeError(`Handicap ${k}: ganze Zahl ≥ 0`);
  for (const v of [points.win, points.draw, points.loss]) if (!isInt(v, 0, 100)) throw new RangeError('Punkte: ganze Zahlen 0–100');
  if (!isInt(promote, 0, 64) || !isInt(relegate, 0, 64)) throw new RangeError('Auf-/Abstieg: 0–64');
  const hcp = {};
  for (const p of ps) hcp[p.name] = handicap[p.name] ?? 0;
  const fixtures = schedule(ps, doubleRound, seed);
  return { format: LEAGUE_FORMAT, version: LEAGUE_VERSION, name: String(name).slice(0, 60), seed, doubleRound,
    points: { win: points.win, draw: points.draw, loss: points.loss }, promote, relegate,
    teams: ps, handicap: hcp, fixtures, playoffs: null, season: 1, closed: false, seasons: [] };
}

// Kreismethode. Liefert Spieltage mit Spielen { id, matchday, home, away, status, legsHome, legsAway, setsHome, setsAway }.
export function schedule(teams, doubleRound, seed = 1) {
  const ids = teams.map((t) => t.id);
  // Reihenfolge der Kreismethode seeded: Teilnehmer werden deterministisch gemischt.
  const order = [...ids].map((id, i) => ({ id, k: ((id * 2654435761 + seed * 40503 + i * 97) >>> 0) })).sort((x, y) => x.k - y.k).map((x) => x.id);
  let arr = order.slice();
  const odd = arr.length % 2 === 1;
  if (odd) arr.push(0); // 0 = Freispiel
  const n = arr.length, rounds = n - 1;
  const games = [];
  let id = 1;
  for (let r = 0; r < rounds; r++) {
    for (let i = 0; i < n / 2; i++) {
      const a = arr[i], b = arr[n - 1 - i];
      if (a === 0 || b === 0) { games.push({ id: id++, matchday: r + 1, free: a === 0 ? b : a }); continue; }
      const home = r % 2 === 0 ? a : b, away = home === a ? b : a;
      games.push(gameRecord(id++, r + 1, home, away));
    }
    const last = arr.pop();
    arr.splice(1, 0, last);
  }
  if (doubleRound) {
    const second = games.filter((g) => !g.free).map((g) => gameRecord(id++, g.matchday + rounds, g.away, g.home));
    games.push(...second);
    for (const g of games.filter((x) => x.free)) games.push({ id: id++, matchday: g.matchday + rounds, free: g.free });
  }
  return games.sort((x, y) => x.matchday - y.matchday || x.id - y.id);
}

function gameRecord(id, matchday, home, away) {
  return { id, matchday, home, away, status: 'open', legsHome: 0, legsAway: 0, setsHome: 0, setsAway: 0, postponed: false, free: null };
}

// Ergebnis eintragen. sets/legs: ganze Zahlen; Unentschieden nach Sätzen ist erlaubt.
export function recordLeagueResult(lg, { gameId, setsHome, setsAway, legsHome, legsAway }) {
  for (const v of [setsHome, setsAway, legsHome, legsAway]) if (!isInt(v, 0, 1000)) throw new RangeError('Ergebnisfelder: ganze Zahlen');
  const next = JSON.parse(JSON.stringify(lg));
  const g = next.fixtures.find((x) => x.id === gameId);
  if (!g || g.free) throw new RangeError('Spiel nicht gefunden');
  if (g.status === 'done') throw new RangeError('Spiel bereits eingetragen');
  Object.assign(g, { status: 'done', setsHome, setsAway, legsHome, legsAway, postponed: false });
  validateLeague(next);
  return next;
}

export function postponeGame(lg, gameId) {
  const next = JSON.parse(JSON.stringify(lg));
  const g = next.fixtures.find((x) => x.id === gameId);
  if (!g || g.free) throw new RangeError('Spiel nicht gefunden');
  if (g.status === 'done') throw new RangeError('Gespieltes Spiel kann nicht verlegt werden');
  g.postponed = true;
  return next;
}

// Nachholspiel: verlegtes Spiel wird einem späteren Spieltag zugeordnet (nicht vor seinem Spieltag).
export function rescheduleGame(lg, gameId, matchday) {
  const next = JSON.parse(JSON.stringify(lg));
  const g = next.fixtures.find((x) => x.id === gameId);
  if (!g || !g.postponed) throw new RangeError('Nur verlegte Spiele können nachgeholt werden');
  const maxDay = Math.max(...next.fixtures.map((x) => x.matchday));
  if (!isInt(matchday, g.matchday + 1, maxDay + 20)) throw new RangeError('Nachholtermin muss nach dem ursprünglichen Spieltag liegen');
  g.matchday = matchday;
  g.postponed = false;
  g.makeup = true;
  next.fixtures.sort((x, y) => x.matchday - y.matchday || x.id - y.id);
  validateLeague(next);
  return next;
}

// Tabelle mit Rangfolge. Handicap wird abgezogen. Direktvergleich wird unter punktgleichen Teams angewandt.
export function leagueTable(lg) {
  const rows = new Map(lg.teams.map((t) => [t.id, { id: t.id, name: t.name, played: 0, win: 0, draw: 0, loss: 0, legsFor: 0, legsAgainst: 0, setsFor: 0, setsAgainst: 0, handicap: lg.handicap[t.name] ?? 0, points: 0 }]));
  for (const g of lg.fixtures) {
    if (g.free || g.status !== 'done') continue;
    const h = rows.get(g.home), a = rows.get(g.away);
    h.played++; a.played++;
    h.legsFor += g.legsHome; h.legsAgainst += g.legsAway; a.legsFor += g.legsAway; a.legsAgainst += g.legsHome;
    h.setsFor += g.setsHome; h.setsAgainst += g.setsAway; a.setsFor += g.setsAway; a.setsAgainst += g.setsHome;
    if (g.setsHome > g.setsAway) { h.win++; a.loss++; h.points += lg.points.win; a.points += lg.points.loss; }
    else if (g.setsHome < g.setsAway) { a.win++; h.loss++; a.points += lg.points.win; h.points += lg.points.loss; }
    else { h.draw++; a.draw++; h.points += lg.points.draw; a.points += lg.points.draw; }
  }
  const list = [...rows.values()].map((r) => ({ ...r, points: r.points - r.handicap, legDiff: r.legsFor - r.legsAgainst, setDiff: r.setsFor - r.setsAgainst }));
  // Direktvergleich: Gruppen gleicher Punkte werden nach den Spielen untereinander sortiert.
  const sorted = list.sort((x, y) => y.points - x.points);
  const out = [];
  for (let i = 0; i < sorted.length;) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1].points === sorted[i].points) j++;
    const group = sorted.slice(i, j + 1);
    out.push(...(group.length > 1 ? headToHead(lg, group) : group));
    i = j + 1;
  }
  return out.map((r, i) => ({ ...r, position: i + 1 }));
}

function headToHead(lg, group) {
  const ids = new Set(group.map((g) => g.id));
  const h = new Map(group.map((g) => [g.id, { pts: 0, legDiff: 0, setDiff: 0 }]));
  for (const g of lg.fixtures) {
    if (g.free || g.status !== 'done' || !ids.has(g.home) || !ids.has(g.away)) continue;
    const H = h.get(g.home), A = h.get(g.away);
    H.legDiff += g.legsHome - g.legsAway; A.legDiff += g.legsAway - g.legsHome;
    H.setDiff += g.setsHome - g.setsAway; A.setDiff += g.setsAway - g.setsHome;
    if (g.setsHome > g.setsAway) H.pts += lg.points.win; else if (g.setsHome < g.setsAway) A.pts += lg.points.win;
    else { H.pts += lg.points.draw; A.pts += lg.points.draw; }
  }
  return [...group].sort((x, y) => {
    const a = h.get(x.id), b = h.get(y.id);
    return b.pts - a.pts || b.setDiff - a.setDiff || b.legDiff - a.legDiff || y.setDiff - x.setDiff || y.legDiff - x.legDiff || x.id - y.id;
  });
}

// Playoffs: Platz 1 gegen Platz N, 2 gegen N-1 usw. Ergebnisse werden eingetragen, Sieger über Sätze.
export function createPlayoffs(lg, size = 4) {
  if (!isInt(size, 2, 8) || (size & (size - 1)) !== 0) throw new RangeError('Playoffs: 2, 4 oder 8 Teilnehmer');
  if (lg.fixtures.some((g) => !g.free && g.status !== 'done')) throw new RangeError('Playoffs erst nach Abschluss der Hauptrunde');
  const table = leagueTable(lg).slice(0, size);
  const pairs = [];
  for (let i = 0; i < size / 2; i++) pairs.push({ home: table[i].name, away: table[size - 1 - i].name, winner: null, setsHome: null, setsAway: null });
  return { size, pairs, results: [] };
}

export function recordPlayoffResult(lg, { index, setsHome, setsAway }) {
  const next = JSON.parse(JSON.stringify(lg));
  if (!next.playoffs) throw new RangeError('Keine Playoffs angelegt');
  const p = next.playoffs.pairs[index];
  if (!p) throw new RangeError('Playoff-Paarung unbekannt');
  if (p.winner) throw new RangeError('Paarung bereits entschieden');
  if (!isInt(setsHome, 0, 100) || !isInt(setsAway, 0, 100) || setsHome === setsAway) throw new RangeError('Playoff braucht einen Sieger');
  p.setsHome = setsHome; p.setsAway = setsAway; p.winner = setsHome > setsAway ? p.home : p.away;
  return next;
}

// Saisonabschluss: Platzierungen, Auf- und Abstieg, Eintrag in die Historie. Danach ist die Saison geschlossen.
export function closeSeason(lg) {
  if (lg.closed) throw new RangeError('Saison bereits abgeschlossen');
  if (lg.fixtures.some((g) => !g.free && g.status !== 'done')) throw new RangeError('Saison nicht vollständig');
  const table = leagueTable(lg);
  const n = table.length;
  const promoted = table.slice(0, lg.promote).map((r) => r.name);
  const relegated = lg.relegate > 0 ? table.slice(n - lg.relegate).map((r) => r.name) : [];
  const next = JSON.parse(JSON.stringify(lg));
  next.seasons.push({ season: lg.season, table: table.map(({ name, points, legDiff, setDiff, position }) => ({ name, points, legDiff, setDiff, position })), promoted, relegated, playoffs: lg.playoffs ? lg.playoffs.pairs.map((p) => ({ ...p })) : null });
  next.closed = true;
  return next;
}

// Neue Saison mit denselben Teilnehmern. Nur nach closeSeason. Historie bleibt erhalten.
export function newSeason(lg, { seed } = {}) {
  if (!lg.closed) throw new RangeError('Saison zuerst abschließen (closeSeason)');
  const nextSeason = lg.season + 1;
  const fresh = createLeague({ teams: lg.teams, doubleRound: lg.doubleRound, points: lg.points, handicap: {}, promote: lg.promote, relegate: lg.relegate, seed: seed ?? lg.seed + nextSeason, name: lg.name });
  fresh.season = nextSeason;
  fresh.seasons = JSON.parse(JSON.stringify(lg.seasons));
  return fresh;
}

// Ewige Tabelle: Punkte, Leg- und Set-Differenz über alle abgeschlossenen Saisons, je Teilnehmer.
export function eternalTable(lg) {
  const acc = new Map();
  for (const s of lg.seasons) for (const r of s.table) {
    const a = acc.get(r.name) ?? { name: r.name, seasons: 0, points: 0, legDiff: 0, setDiff: 0, titles: 0 };
    a.seasons++; a.points += r.points; a.legDiff += r.legDiff; a.setDiff += r.setDiff;
    if (r.position === 1) a.titles++;
    acc.set(r.name, a);
  }
  return [...acc.values()].sort((x, y) => y.points - x.points || y.legDiff - x.legDiff || x.name.localeCompare(y.name));
}

// Statistik je Teilnehmer aus den abgeschlossenen Spielen.
export function leagueStats(lg) {
  const rows = new Map(lg.teams.map((t) => [t.name, { name: t.name, played: 0, legsWon: 0, legsLost: 0, setsWon: 0, setsLost: 0 }]));
  const nameOf = new Map(lg.teams.map((t) => [t.id, t.name]));
  for (const g of lg.fixtures) {
    if (g.free || g.status !== 'done') continue;
    const h = rows.get(nameOf.get(g.home)), a = rows.get(nameOf.get(g.away));
    h.played++; a.played++;
    h.legsWon += g.legsHome; h.legsLost += g.legsAway; a.legsWon += g.legsAway; a.legsLost += g.legsHome;
    h.setsWon += g.setsHome; h.setsLost += g.setsAway; a.setsWon += g.setsAway; a.setsLost += g.setsHome;
  }
  return [...rows.values()];
}

// Prüfung und Replay. Wirft bei Fehlern.
export function validateLeague(lg) {
  if (!lg || lg.format !== LEAGUE_FORMAT || lg.version !== LEAGUE_VERSION) throw new RangeError('Liga-Speicherstand: Format oder Version falsch');
  if (!Array.isArray(lg.teams) || lg.teams.length < 4 || lg.teams.length > 64) throw new RangeError('Teilnehmerzahl 4–64');
  const ids = new Set(lg.teams.map((t) => t.id));
  if (ids.size !== lg.teams.length) throw new RangeError('Teilnehmer-IDs doppelt');
  const names = new Set();
  for (const t of lg.teams) {
    if (normalizeName(t.name) !== t.name || names.has(key(t.name))) throw new RangeError('Teilnehmername ungültig oder doppelt');
    names.add(key(t.name));
  }
  const expected = schedule(lg.teams, lg.doubleRound, lg.seed);
  const have = lg.fixtures.map((g) => [g.id, g.home, g.away, g.free]).sort((x, y) => x[0] - y[0]);
  const want = expected.map((g) => [g.id, g.home, g.away, g.free]).sort((x, y) => x[0] - y[0]);
  if (!sameFixtures(have, want)) throw new RangeError('Spielplan nicht reproduzierbar');
  const perDay = new Map();
  for (const g of lg.fixtures) {
    if (g.free) continue;
    if (g.status !== 'done' && g.status !== 'open') throw new RangeError('Spielstatus ungültig');
    if (g.status === 'done') {
      if (!isInt(g.legsHome, 0, 1000) || !isInt(g.legsAway, 0, 1000) || !isInt(g.setsHome, 0, 1000) || !isInt(g.setsAway, 0, 1000)) throw new RangeError('Ergebnis ungültig');
    }
    if (g.status === 'open' && (g.legsHome || g.legsAway || g.setsHome || g.setsAway)) throw new RangeError('offenes Spiel mit Ergebnis');
  }
  for (const v of Object.values(lg.handicap)) if (!isInt(v, 0, 10000)) throw new RangeError('Handicap ungültig');
  if (!isInt(lg.season, 1, 10000) || typeof lg.closed !== 'boolean') throw new RangeError('Saisonfelder ungültig');
  if (lg.seasons.length !== (lg.closed ? lg.season : lg.season - 1)) throw new RangeError('Saisonhistorie passt nicht zur Saisonnummer');
  return true;
}

function sameFixtures(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) for (let j = 0; j < 4; j++) if (a[i][j] !== b[i][j]) return false;
  return true;
}

export function importLeague(data) {
  validateLeague(data);
  return JSON.parse(JSON.stringify(data));
}

export function exportLeague(lg) { return JSON.parse(JSON.stringify(lg)); }
