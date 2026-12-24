// Persistenz für Ligen, K.o.-Turniere und Gruppenturniere (C01). Gespeichert werden nur Eingaben (Teilnehmer, Regeln,
// eingetragene Ergebnisse). Spielpläne, Tabellen, Qualifikation und K.o.-Baum werden beim Import neu berechnet und
// mit dem gespeicherten Stand verglichen. Jede Abweichung lehnt den Import ab.
import {
  createKnockout, recordKnockoutResult, roundRobinFixtures, createGroups, qualifiers, validateLegResult, table,
} from './competition.js';
import { isInt, isPlainObject } from './validate.js';
import { createDoubleElim, recordDoubleElimResult, placements as dePlacements } from './double-elim.js';
import { createMatch } from './x01.js';
import { playBotMatch } from './bot.js';

export const COMPETITION_FORMAT = 'darts-competition';
export const COMPETITION_VERSION = 1;
const MAX_NAME = 60;

function checkName(name) {
  if (typeof name !== 'string' || name.trim() === '' || name.length > MAX_NAME) throw new RangeError('Name: 1–60 Zeichen');
  return name.trim();
}

function checkPlayers(players, min, max) {
  if (!Array.isArray(players) || players.length < min || players.length > max) throw new RangeError(`${min} bis ${max} Teilnehmer`);
  const names = players.map((p) => {
    if (typeof p !== 'string' || p.trim() === '' || p.length > 40) throw new RangeError('Teilnehmername 1–40 Zeichen');
    return p.trim();
  });
  if (new Set(names).size !== names.length) throw new RangeError('Teilnehmernamen müssen eindeutig sein');
  return names;
}

function checkLegs(legsToWin) {
  if (!isInt(legsToWin, 1, 30)) throw new RangeError('legsToWin 1–30');
  return legsToWin;
}

// ---------- Liga ----------
// Teamliga: teams = [{ name, players: [...] }]. Die Teamnamen ersetzen dann die Teilnehmer in der Tabelle.
// Jeder Spieler gehört genau einem Team an.
export function checkTeamList(teams) {
  if (!Array.isArray(teams) || teams.length < 2 || teams.length > 8) throw new RangeError('2 bis 8 Teams');
  const members = new Set();
  return teams.map((t) => {
    const name = checkName(t?.name);
    if (!Array.isArray(t.players) || t.players.length < 1 || t.players.length > 4) throw new RangeError(`${name}: 1 bis 4 Spieler`);
    const ps = checkPlayers(t.players, 1, 4);
    for (const p of ps) {
      if (members.has(p)) throw new RangeError(`Spieler ${p} gehört zu mehreren Teams`);
      members.add(p);
    }
    return { name, players: ps };
  });
}

export function createLeague({ name, players, legsToWin = 3, pointsWin = 2, pointsDraw = 1, handicap = {}, teams } = {}) {
  if (teams !== undefined) players = checkTeamList(teams).map((t) => t.name);
  const teamList = teams !== undefined ? checkTeamList(teams) : null;
  const ps = checkPlayers(players, 2, 8);
  if (!isInt(pointsWin, 0, 10) || !isInt(pointsDraw, 0, 10)) throw new RangeError('Punkte 0–10');
  for (const [n, h] of Object.entries(handicap)) {
    if (!ps.includes(n) || !isInt(h, -20, 20)) throw new RangeError('Handicap: bekannter Spieler, −20 bis 20');
  }
  const out = {
    kind: 'league', name: checkName(name ?? 'Liga'), players: ps,
    config: { legsToWin: checkLegs(legsToWin), pointsWin, pointsDraw, handicap: { ...handicap } },
    results: [],
  };
  if (teamList) out.teams = teamList;
  return out;
}

// Ergebnis eintragen. Paarung muss im Spielplan stehen und darf nur einmal eingetragen werden.
export function recordLeagueResult(l, { a, b, legsA, legsB }) {
  const fixtures = roundRobinFixtures(l.players).flat();
  const key = (x, y) => [x, y].sort().join('|');
  const fixture = fixtures.find(([p, q]) => key(p, q) === key(a, b));
  if (!fixture) throw new RangeError('Paarung steht nicht im Spielplan');
  if (l.results.some((r) => key(r.a, r.b) === key(a, b))) throw new RangeError('Paarung ist bereits eingetragen');
  const v = validateLegResult({ a, b, legsA, legsB, legsToWin: l.config.legsToWin });
  return { ...l, results: [...l.results, { a, b, legsA: v.legsA, legsB: v.legsB }] };
}

export function leagueTable(l) {
  return table(l.results, { pointsWin: l.config.pointsWin, pointsDraw: l.config.pointsDraw, handicap: l.config.handicap });
}

// ---------- K.o.-Turnier ----------
export function createCup({ name, players, legsToWin = 3 } = {}) {
  const ps = checkPlayers(players, 4, 64);
  return { kind: 'knockout', name: checkName(name ?? 'Turnier'), players: ps, config: { legsToWin: checkLegs(legsToWin) }, tree: createKnockout(ps), results: [] };
}

export function recordCupResult(c, matchId, winner) {
  const tree = recordKnockoutResult(structuredClone(c.tree), matchId, winner);
  return { ...c, tree, results: [...c.results, { matchId, winner }] };
}

// ---------- Gruppenturnier ----------
export function createGroupCup({ name, players, groupCount, perGroup = 2, legsToWin = 3 } = {}) {
  const ps = checkPlayers(players, 4, 64);
  if (!isInt(perGroup, 1, 8)) throw new RangeError('perGroup 1–8');
  if (!isInt(groupCount, 2, 16) || groupCount * perGroup < 4) throw new RangeError('Mindestens vier Teilnehmer für die K.o.-Runde (Gruppen × perGroup ≥ 4)');
  const groups = createGroups(ps, groupCount);
  return {
    kind: 'groups', name: checkName(name ?? 'Gruppenturnier'), players: ps,
    config: { groupCount, perGroup, legsToWin: checkLegs(legsToWin) },
    groups: groups.map((g) => ({ name: g.name, players: g.players })), groupResults: [], ko: null,
  };
}

function groupFixturesDone(g) {
  const need = g.groups.reduce((a, grp) => a + (grp.players.length * (grp.players.length - 1)) / 2, 0);
  return g.groupResults.length === need;
}

export function recordGroupResult(g, groupName, { a, b, legsA, legsB }) {
  const grp = g.groups.find((x) => x.name === groupName);
  if (!grp) throw new RangeError('Gruppe unbekannt');
  if (!grp.players.includes(a) || !grp.players.includes(b)) throw new RangeError('Spieler gehören nicht zu dieser Gruppe');
  const key = (x, y) => [x, y].sort().join('|');
  if (g.groupResults.some((r) => r.group === groupName && key(r.a, r.b) === key(a, b))) throw new RangeError('Paarung ist bereits eingetragen');
  const v = validateLegResult({ a, b, legsA, legsB, legsToWin: g.config.legsToWin });
  return { ...g, groupResults: [...g.groupResults, { group: groupName, a, b, legsA: v.legsA, legsB: v.legsB }] };
}

// Tabellen je Gruppe, aus den Ergebnissen berechnet.
export function groupTables(g) {
  return g.groups.map((grp) => ({
    group: grp.name,
    table: table(g.groupResults.filter((r) => r.group === grp.name)),
  }));
}

// K.o.-Runde starten, sobald alle Gruppenspiele eingetragen sind.
export function startGroupKnockout(g) {
  if (!groupFixturesDone(g)) throw new Error('Gruppenphase noch nicht abgeschlossen');
  if (g.ko) throw new Error('K.o.-Runde bereits gestartet');
  const q = qualifiers(groupTables(g).map((t) => t.table), g.config.perGroup);
  return { ...g, ko: { players: q, tree: createKnockout(q), results: [] } };
}

export function recordGroupKoResult(g, matchId, winner) {
  if (!g.ko) throw new Error('K.o.-Runde noch nicht gestartet');
  const tree = recordKnockoutResult(structuredClone(g.ko.tree), matchId, winner);
  return { ...g, ko: { ...g.ko, tree, results: [...g.ko.results, { matchId, winner }] } };
}

// ---------- Speichern und Import ----------
// C05: Doppel-K.o. im Speicher. Teilnehmer sind Namen und optional eine Computer-Stufe. Eingaben: Teilnehmer, Seed oder
// Reihenfolge, Reset-Regel und eingetragene Siege. Baum und Platzierungen werden beim Import neu berechnet.
export function createDoubleCup({ name, players, seed, order, gfReset = true, legsToWin = 1, bots = {} } = {}) {
  if (typeof name !== 'string' || name.trim() === '' || name.length > 60) throw new RangeError('Turniername: 1–60 Zeichen');
  if (!isInt(legsToWin, 1, 15)) throw new RangeError('legsToWin 1–15');
  const names = Array.isArray(players) ? players.map((p) => (typeof p === 'string' ? p : p?.name)) : players;
  const st = createDoubleElim({ players: names, seed, order, gfReset });
  const botMap = normalizeBots(bots, st.config.players);
  return { kind: 'doubleElim', name: name.trim(), config: { legsToWin, gfReset, botMap }, state: st, results: [] };
}

function normalizeBots(bots, names) {
  if (!isPlainObject(bots)) throw new TypeError('bots: Objekt Name → Stufe erwartet');
  const out = {};
  for (const [who, level] of Object.entries(bots)) {
    if (!names.includes(who)) throw new RangeError(`Computer „${who}“ ist kein Teilnehmer`);
    if (!isInt(level, 1, 10)) throw new RangeError(`Stufe von „${who}“ muss 1–10 sein`);
    out[who] = level;
  }
  return out;
}

export function recordDoubleCupResult(c, matchId, winner) {
  if (c.kind !== 'doubleElim') throw new Error('kein Doppel-K.o.-Turnier');
  const state = recordDoubleElimResult(c.state, matchId, winner);
  return { ...c, state, results: [...c.results, { matchId, winner }] };
}

// Computer-gegen-Computer-Partie für ein Spiel des Turniers (Version 2). Der Sieger wird in den Baum übernommen.
// Menschen-Spiele werden nicht simuliert: dort wird der Sieger manuell eingetragen (recordDoubleCupResult).
export function playDoubleCupBotMatch(c, matchId, { seed } = {}) {
  if (c.kind !== 'doubleElim') throw new Error('kein Doppel-K.o.-Turnier');
  const m = c.state.matches.get(matchId);
  if (!m || !m.resolved || m.done || m.void || m.bye || !m.aName || !m.bName) throw new Error('Spiel ist nicht spielbar');
  const a = c.config.botMap[m.aName], b = c.config.botMap[m.bName];
  if (a === undefined || b === undefined) throw new Error('Spiel hat einen Teilnehmer ohne Computer-Stufe');
  const x = createMatch({ mode: 501, start: 'straight', end: 'double', legs: { type: 'firstTo', n: c.config.legsToWin }, players: [{ name: m.aName, bot: a, type: 'balanced' }, { name: m.bName, bot: b, type: 'balanced' }], seed: seed ?? 1, botVersion: 2 });
  playBotMatch(x, 20000);
  const winnerName = x.players[x.winner].name;
  return { match: x, winner: winnerName, state: recordDoubleCupResult(c, matchId, winnerName) };
}

// Fortschritt und Spielplan eines Doppel-K.o.-Turniers: gespielte, offene und kommende Spiele; Computer-Spiele markiert.
export function doubleCupProgress(c) {
  if (c.kind !== 'doubleElim') throw new Error('kein Doppel-K.o.-Turnier');
  const all = [...c.state.matches.values()].filter((m) => !m.void && !m.bye);
  const played = all.filter((m) => m.done).length;
  const open = all.filter((m) => m.resolved && !m.done && m.aName && m.bName).map((m) => ({
    id: m.id, bracket: m.bracket, round: m.round, a: m.aName, b: m.bName,
    computer: Boolean(c.config.botMap[m.aName] !== undefined && c.config.botMap[m.bName] !== undefined),
  }));
  return {
    total: all.length, played, open, finished: c.state.finished,
    champion: c.state.champion, runnerUp: c.state.runnerUp, placements: dePlacements(c.state),
  };
}

export function serializeCompetition(c) {
  return { format: COMPETITION_FORMAT, version: COMPETITION_VERSION, competition: structuredClone(c) };
}

function replayKo(players, legsToWin, results) {
  let tree = createKnockout(players);
  for (const r of results) tree = recordKnockoutResult(tree, r.matchId, r.winner);
  return tree;
}

// Import: Eingaben werden erneut angewendet, abgeleitete Daten neu berechnet und mit dem Speicherstand verglichen.
export function importCompetition(data) {
  if (!isPlainObject(data) || data.format !== COMPETITION_FORMAT) throw new RangeError('Turnier-Speicherstand: Format fehlt');
  if (data.version !== COMPETITION_VERSION) throw new RangeError(`Version ${data.version} wird nicht unterstützt`);
  const c = data.competition;
  if (!isPlainObject(c)) throw new RangeError('competition: Objekt erwartet');
  let rebuilt;
  try {
    if (c.kind === 'league') {
      rebuilt = createLeague({ name: c.name, players: c.players, teams: c.teams, legsToWin: c.config?.legsToWin, pointsWin: c.config?.pointsWin, pointsDraw: c.config?.pointsDraw, handicap: c.config?.handicap });
      for (const r of c.results ?? []) rebuilt = recordLeagueResult(rebuilt, r);
    } else if (c.kind === 'knockout') {
      rebuilt = createCup({ name: c.name, players: c.players, legsToWin: c.config?.legsToWin });
      for (const r of c.results ?? []) rebuilt = recordCupResult(rebuilt, r.matchId, r.winner);
    } else if (c.kind === 'groups') {
      rebuilt = createGroupCup({ name: c.name, players: c.players, groupCount: c.config?.groupCount, perGroup: c.config?.perGroup, legsToWin: c.config?.legsToWin });
      for (const r of c.groupResults ?? []) rebuilt = recordGroupResult(rebuilt, r.group, r);
      if (c.ko) {
        rebuilt = startGroupKnockout(rebuilt);
        for (const r of c.ko.results ?? []) rebuilt = recordGroupKoResult(rebuilt, r.matchId, r.winner);
      }
    } else if (c.kind === 'doubleElim') {
      rebuilt = createDoubleCup({ name: c.name, players: c.state?.config?.players, order: c.state?.config?.seed === null ? c.state?.config?.order : undefined, seed: c.state?.config?.seed ?? undefined, gfReset: c.config?.gfReset, legsToWin: c.config?.legsToWin, bots: c.config?.botMap });
      for (const r of c.results ?? []) rebuilt = recordDoubleCupResult(rebuilt, r.matchId, r.winner);
    } else {
      throw new RangeError(`Turnierart unbekannt: ${c.kind}`);
    }
  } catch (e) {
    throw new RangeError(`Turnier-Speicherstand nicht verifiziert: ${e.message}`);
  }
  if (JSON.stringify(rebuilt) !== JSON.stringify(c)) throw new RangeError('Turnier-Speicherstand nicht verifiziert: abgeleitete Daten weichen ab');
  return rebuilt;
}

export { replayKo };
