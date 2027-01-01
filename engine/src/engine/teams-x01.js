// Echte Team- und Doppelspiele (C03). Ein Team spielt als eine Partei im X01-Match (Engine unverändert).
// Die Wurfreihenfolge innerhalb des Teams wechselt je Aufnahme: Aufnahme 1 Spieler 1, Aufnahme 2 Spieler 2, ...
// Die Zuordnung wird aus dem Protokoll abgeleitet, es gibt keinen zusätzlichen Zustand, der manipuliert werden könnte.
// Einzelstatistiken (Darts, Punkte, Aufnahmen, Average) je Spieler folgen aus den Aufnahmen des Teams.
//
// Gemischte Teams (AP 03, 0.11.1): Mitglieder können Computerspieler sein. Ein Mitglied ist Computer, wenn es als
// Objekt { name, bot: 1–10, type: Persönlichkeit } angegeben wird. Die Aufnahme gehört dem Mitglied laut Rotation;
// Computer-Mitglieder werfen mit Bot-Version 3 und eigener Stufe/Persönlichkeit/Form. Der Import ermittelt den
// Akteur aus derselben Rotation und prüft jeden Computerwurf. Reine Textnamen bleiben wie bisher.
// Ein Team ist entweder ein Computerteam (team.bot) oder ein gemischtes Team (Mitglieder-Objekte), nie beides.
import { createMatch, throwDart, endVisit, exportMatch, currentIndex, currentPlayer } from './x01.js';
import { importMatch } from './import.js';
import { playBotVisit } from './bot.js';
import { playBotVisitV3 as playV3Visit, PERSONA_IDS, hash01 } from './bot3.js';
import { dart } from './board.js';
import { isInt, isPlainObject, assertKeys } from './validate.js';
import { createTeams, teamThrowOrder } from './competition.js';

export const TEAM_X01_FORMAT = 'team-x01';

const FORM_MIN = 0.8, FORM_MAX = 1.2;

// Teams normalisieren. seed: nur für die Form neuer Computer-Mitglieder ohne Angabe.
// requireForm: beim Import müssen Formwerte vorhanden sein (sie sind Teil des Speicherstands).
function normalizeTeams(teams, { seed = 0, requireForm = false } = {}) {
  if (!Array.isArray(teams) || teams.length < 2 || teams.length > 8) throw new RangeError('2 bis 8 Teams');
  const names = new Set();
  const members = new Set();
  return teams.map((t, ti) => {
    if (!isPlainObject(t)) throw new TypeError('Team: Objekt erwartet');
    const name = typeof t.name === 'string' && t.name.trim() ? t.name.trim().slice(0, 40) : `Team ${ti + 1}`;
    if (names.has(name)) throw new RangeError('Teamnamen müssen eindeutig sein');
    names.add(name);
    if (!Array.isArray(t.players) || t.players.length < 1 || t.players.length > 4) throw new RangeError(`${name}: 1 bis 4 Spieler`);
    const bot = t.bot ?? null;
    if (bot !== null && !isInt(bot, 1, 10)) throw new RangeError('Computer-Stufe 1–10');
    const mixed = t.players.some((p) => typeof p !== 'string');
    if (mixed && bot !== null) throw new RangeError(`${name}: Computerteam und gemischtes Team zugleich nicht erlaubt`);
    const mem = t.players.map((p, mi) => {
      const raw = typeof p === 'string' ? { name: p } : p;
      if (!isPlainObject(raw)) throw new TypeError(`${name}: Spieler ungültig`);
      const pname = typeof raw.name === 'string' ? raw.name.trim() : '';
      if (!pname || pname.length > 40) throw new RangeError(`${name}: Spielername ungültig`);
      if (members.has(pname)) throw new RangeError(`Spieler ${pname} ist in mehreren Teams`);
      members.add(pname);
      const index = ti * 10 + mi;
      if (raw.bot === undefined || raw.bot === null) {
        if (raw.type !== undefined && raw.type !== null) throw new RangeError(`${pname}: Persönlichkeit ohne Computerstufe`);
        return { name: pname, bot: null, type: null, form: 1, index };
      }
      if (!isInt(raw.bot, 1, 10)) throw new RangeError(`${pname}: Computer-Stufe 1–10`);
      const type = raw.type ?? 'balanced';
      if (!PERSONA_IDS.includes(type)) throw new RangeError(`${pname}: Persönlichkeit unbekannt`);
      let form = raw.form;
      if (form === undefined) {
        if (requireForm) throw new RangeError(`${pname}: Form fehlt`);
        form = 1 + 0.1 * (2 * hash01('team-form', seed, ti, mi) - 1);
      }
      if (typeof form !== 'number' || !Number.isFinite(form) || form < FORM_MIN || form > FORM_MAX) throw new RangeError(`${pname}: Form 0,8–1,2`);
      return { name: pname, bot: raw.bot, type, form, index };
    });
    return { name, players: mem.map((x) => x.name), bot, members: mem, mixed };
  });
}

// Akteur (Computer-Mitglied) der k-ten Aufnahme eines Spielers; null für Menschen und Computerteams.
function actorFor(teams) {
  return (pi, k) => {
    const t = teams[pi];
    if (!t || !t.mixed) return null;
    const mem = t.members[k % t.members.length];
    if (!mem.bot) return null;
    return { bot: mem.bot, type: mem.type, form: mem.form, index: mem.index };
  };
}

export function createTeamMatch({ teams, mode = 501, start = 'straight', end = 'double', legs, sets, seed } = {}) {
  const ts = normalizeTeams(teams, { seed: seed ?? 0 });
  const mixed = ts.some((t) => t.mixed);
  const m = createMatch({
    mode, start, end, legs, sets, seed,
    botVersion: mixed ? 3 : undefined,
    players: ts.map((t) => (t.bot ? { name: t.name, bot: t.bot } : { name: t.name })),
  });
  return { format: TEAM_X01_FORMAT, teams: ts, match: m };
}

// Mitglied, das laut Rotation in der laufenden Aufnahme des Teams wirft.
function currentMember(tm) {
  const pi = currentIndex(tm.match);
  const team = tm.teams[pi];
  const done = exportMatch(tm.match).visits.filter((v) => v.player === pi).length;
  return team.members[done % team.members.length];
}

// Wer wirft in der laufenden Aufnahme des Teams? Ergebnis: Name des Spielers.
export function currentThrower(tm) {
  return currentMember(tm).name;
}

// Ist das Mitglied der laufenden Aufnahme ein Computer?
export function currentIsComputer(tm) {
  return currentMember(tm).bot !== null;
}

// Dart eines Teams (Mensch). Die Aufnahme gehört dem Spieler, der laut Rotation dran ist.
export function throwTeamDart(tm, input) {
  if (tm.match.finished) throw new Error('Spiel ist beendet');
  const mem = currentMember(tm);
  if (mem.bot !== null) throw new Error(`${mem.name} ist ein Computerspieler, der Zug gehört dem Computer.`);
  const thrower = mem.name;
  const d = input.num === 0 ? dart(0, 0) : dart(input.num, input.mult);
  const m = throwDart(tm.match, d);
  return { thrower, visitOpen: m.visitDarts > 0 };
}

export function endTeamVisit(tm) {
  endVisit(tm.match);
  return tm;
}

// Eine Computer-Aufnahme eines Teams: Computerteam (team.bot) oder Computer-Mitglied eines gemischten Teams.
export function playTeamBotVisit(tm) {
  const pi = currentIndex(tm.match);
  const team = tm.teams[pi];
  if (team.mixed) {
    const mem = currentMember(tm);
    if (!mem.bot) throw new Error('Am Zug ist ein Mensch.');
    playV3Visit(tm.match, { throwDart, currentPlayer }, null, actorFor(tm.teams)(pi, exportMatch(tm.match).visits.filter((v) => v.player === pi).length));
    return tm;
  }
  playBotVisit(tm.match);
  return tm;
}

// Einzelstatistik je Spieler aus den Aufnahmen. Die Aufnahmen eines Teams wechseln zwischen den Spielern.
export function playerStats(tm) {
  const snap = exportMatch(tm.match);
  const rows = [];
  tm.teams.forEach((team, ti) => {
    const vs = snap.visits.filter((v) => v.player === ti);
    const per = new Map(team.players.map((n) => [n, { name: n, team: team.name, visits: 0, darts: 0, points: 0 }]));
    vs.forEach((v, j) => {
      const r = per.get(team.players[j % team.players.length]);
      r.visits += 1;
      r.darts += v.darts;
      r.points += v.bust ? 0 : v.points;
    });
    for (const r of per.values()) r.average = r.darts ? Math.round((r.points / r.darts) * 3 * 100) / 100 : null;
    for (const mem of team.members) { const r = per.get(mem.name); if (r) { r.bot = mem.bot; r.type = mem.type; } }
    rows.push(...per.values());
  });
  return rows;
}

// Speicherstand: Teams und X01-Match. Prüfung über importMatch und Teamkonsistenz.
// Teams im Speicherstand: Computer-Mitglieder als Objekt (Stufe, Persönlichkeit, Form), Menschen als Name.
// Für reine Textnamen bleibt das Format wie bisher.
export function exportTeamMatch(tm) {
  const teams = tm.teams.map((t) => ({
    name: t.name,
    bot: t.bot,
    players: t.members.map((m) => (m.bot ? { name: m.name, bot: m.bot, type: m.type, form: m.form } : m.name)),
  }));
  return { format: TEAM_X01_FORMAT, teams, match: exportMatch(tm.match) };
}

export function importTeamMatch(data) {
  if (!isPlainObject(data) || data.format !== TEAM_X01_FORMAT) throw new RangeError('Team-Speicherstand erwartet');
  assertKeys(data, ['format', 'teams', 'match'], 'Team-Speicherstand');
  const teams = normalizeTeams(data.teams, { requireForm: true });
  if (teams.some((t) => t.mixed) && data.match?.config?.botVersion !== 3) throw new RangeError('Gemischte Teams brauchen Bot-Version 3');
  const match = importMatch(data.match, { actorFor: actorFor(teams) });
  // importMatch liefert den vollständigen Stand; das Team-Layer prüft zusätzlich die Namen.
  if (match.players.length !== teams.length) throw new RangeError('Teamzahl passt nicht zum Spiel');
  match.players.forEach((p, i) => {
    if (p.name !== teams[i].name) throw new RangeError('Teamname passt nicht zum Spiel');
    if ((p.bot ?? null) !== (teams[i].bot ?? null)) throw new RangeError(`Computer-Stufe von ${teams[i].name} passt nicht zum Spiel`);
  });
  return { format: TEAM_X01_FORMAT, teams, match };
}

// Team-Statistik (AP 04 PRO): je Team Aufnahmen, Darts, Punkte, Team-Average, Checkout-Versuche und Checkouts.
// Versuch: Aufnahme, die mit Restpunkten ≤ 170 beginnt. Erfolg: Aufnahme, die das Leg beendet.
export function teamStats(tm) {
  const m = tm.match;
  const snap = exportMatch(m);
  const per = tm.teams.map((t) => ({ name: t.name, visits: 0, darts: 0, points: 0, attempts: 0, checkouts: 0, bust: 0 }));
  const visitAgg = new Map();
  for (const r of m.log) {
    const k = r.leg + ':' + r.visit + ':' + r.player;
    if (!visitAgg.has(k)) visitAgg.set(k, { player: r.player, first: r.remainingBefore, pts: 0, bust: false, checkout: false });
    const v = visitAgg.get(k);
    v.pts += r.creditedPoints;
    if (r.bust) v.bust = true;
    if (r.checkout) v.checkout = true;
  }
  for (const v of visitAgg.values()) {
    const p = per[v.player];
    p.points += v.bust ? 0 : v.pts;
    if (v.bust) p.bust++;
    if (v.first <= 170) { p.attempts++; if (v.checkout) p.checkouts++; }
  }
  for (const v of snap.visits) { per[v.player].visits++; per[v.player].darts += v.darts; }
  for (const p of per) {
    p.average = p.darts ? Math.round((p.points / p.darts) * 3 * 100) / 100 : null;
    p.checkoutPct = p.attempts ? Math.round((p.checkouts / p.attempts) * 1000) / 10 : null;
  }
  return per;
}

// Rückkampf: gleiche Teams, gleiche Spielregeln, neue Auslosung. Gleiche Teams und Formen, neuer Seed.
export function rematchTeamMatch(tm, { seed } = {}) {
  const cfg = exportMatch(tm.match).config;
  return createTeamMatch({
    teams: tm.teams.map((t) => ({ name: t.name, bot: t.bot, players: t.members.map((mm) => (mm.bot ? { name: mm.name, bot: mm.bot, type: mm.type, form: mm.form } : mm.name)) })),
    mode: cfg.mode, start: cfg.start, end: cfg.end,
    legs: cfg.legs, sets: cfg.sets, seed,
  });
}

export { createTeams, teamThrowOrder };
