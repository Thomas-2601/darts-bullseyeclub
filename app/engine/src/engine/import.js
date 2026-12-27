// Import von Speicherständen (X01). Prüft Schema, spielt den Verlauf aus dem Startzustand neu ab
// und vergleicht jeden Schritt: Spielstand, Protokoll, Aufnahmen, Zufallszustand und jeden Undo-Snapshot.
// Erst bei vollständiger Übereinstimmung wird der Stand übernommen.
import { label } from './board.js';
import { RULES } from './checkout.js';
import { validateRng, rngFunction } from './rng.js';
import { assertKeys, isInt, isPlainObject, canon, firstDiff } from './validate.js';
import {
  X01_MODES, FORMAT_VERSION, MAX_DARTS, MAX_NAME, winsNeeded, createMatch, throwDart, endVisit, bullOff,
  currentPlayer, currentIndex, exportMatch,
} from './x01.js';
import { levelParams, chooseAim, throwAt, paramsForVisit } from './bot.js';
import { validStrengthConfig, levelFromConfig } from './strength.js';
import { chooseAimV2, throwV2 } from './bot2.js';
import { dart4 } from './bot4.js';
import { chooseAimV3, throwV3, botContextV3, checkPersona, actorPlayer } from './bot3.js';
import { checkType } from './modes/bot-profile.js';

const TOP_KEYS = ['version', 'config', 'players', 'setNo', 'legNo', 'starter', 'order', 'turn', 'visitNo', 'visitDarts',
  'visitPoints', 'visitStart', 'log', 'visits', 'legResults', 'finished', 'winner', 'rng', 'initRng', 'history'];
const PLAYER_KEYS = ['index', 'name', 'bot', 'legsInSet', 'legsWon', 'setsWon', 'remaining', 'opened', 'legDarts'];
const PLAYER_OPTIONAL = ['strength'];
const LOG_KEYS = ['seq', 'set', 'leg', 'visit', 'player', 'dartNo', 'legDart', 'aim', 'hit', 'attemptedPoints', 'creditedPoints',
  'points', 'counted', 'remainingBefore', 'remainingAfter', 'aimHit', 'bust', 'checkout', 'voided', 'rngBefore'];
const HIT_KEYS = ['num', 'mult', 'label', 'points'];
const AIM_KEYS = ['num', 'mult', 'label'];
const VISIT_KEYS = ['set', 'leg', 'visit', 'player', 'darts', 'points', 'bust', 'reason'];
const LEGRES_KEYS = ['set', 'leg', 'winner', 'bullOff', 'afterVisit'];
const HIST_KEYS = ['players', 'setNo', 'legNo', 'starter', 'order', 'turn', 'visitNo', 'visitDarts', 'visitPoints', 'visitStart',
  'finished', 'winner', 'logLen', 'visitsLen', 'legResultsLen', 'visitRecs', 'rng'];
const REC_KEYS = ['index', 'rec'];
const COMPARE_KEYS = ['config', 'players', 'setNo', 'legNo', 'starter', 'order', 'turn', 'visitNo', 'visitDarts', 'visitPoints',
  'visitStart', 'log', 'visits', 'legResults', 'finished', 'winner', 'rng', 'initRng'];

function checkLogRec(r, where) {
  assertKeys(r, LOG_KEYS, where);
  assertKeys(r.hit, HIT_KEYS, `${where}.hit`);
  if (r.aim !== null) assertKeys(r.aim, AIM_KEYS, `${where}.aim`);
  if (typeof r.counted !== 'boolean' || typeof r.bust !== 'boolean' || typeof r.checkout !== 'boolean' || typeof r.voided !== 'boolean') {
    throw new TypeError(`${where}: Wahrheitswerte erwartet`);
  }
  if (!isInt(r.player, 0, 7)) throw new RangeError(`${where}.player`);
  if (!isInt(r.points, 0, 180) || !isInt(r.creditedPoints, 0, 180)) throw new RangeError(`${where}: Punkte außerhalb 0–180`);
  if (r.rngBefore !== null && !isInt(r.rngBefore, 0, 0xffffffff)) throw new RangeError(`${where}.rngBefore`);
}

// Schema prüfen, bevor irgendetwas nachgespielt wird.
export function checkSchema(data) {
  if (!isPlainObject(data)) throw new TypeError('Speicherstand: Objekt erwartet');
  if (data.version !== FORMAT_VERSION) {
    throw new RangeError(`Speicherformat ${data.version} wird nicht unterstützt. Format 2 (Engine 0.2.1) enthält keinen Startzustand und kann nicht überprüft werden.`);
  }
  assertKeys(data, TOP_KEYS, 'Speicherstand');
  assertKeys(data.config, ['mode', 'start', 'end', 'legs', 'sets', 'starter', 'botVersion', 'strength', 'bullOffAfter'], 'config', ['mode', 'start', 'end', 'legs', 'sets', 'starter']);
  if (data.config.strength !== undefined) {
    validStrengthConfig(data.config.strength);
    const v = data.config.botVersion;
    if (data.config.strength.version === 4 ? v !== 4 : v !== undefined && v !== 1) throw new RangeError('config.strength nur mit botVersion 1 oder fehlend, Version 4 nur mit botVersion 4');
  }
  if (data.config.botVersion !== undefined && ![2, 3, 4].includes(data.config.botVersion)) throw new RangeError('config.botVersion nur 2, 3, 4 oder fehlend');
  const v2 = [2, 3, 4].includes(data.config.botVersion);
  if (!X01_MODES.includes(data.config.mode)) throw new RangeError('config.mode');
  if (!RULES.includes(data.config.start) || !RULES.includes(data.config.end)) throw new RangeError('config: In-/Out-Regel');
  winsNeeded(data.config.legs);
  winsNeeded(data.config.sets);
  assertKeys(data.config.starter, ['policy', 'first'], 'config.starter');
  if (!['fixed', 'random', 'alternate', 'loser', 'winner'].includes(data.config.starter.policy)) throw new RangeError('config.starter.policy');
  if (!Array.isArray(data.players) || data.players.length < 1 || data.players.length > 8) throw new RangeError('players: 1–8 Einträge');
  const n = data.players.length;
  if (!isInt(data.config.starter.first, 0, n - 1)) throw new RangeError('config.starter.first');
  data.players.forEach((p, i) => {
    assertKeys(p, [...(v2 ? [...PLAYER_KEYS, 'type', 'form'] : PLAYER_KEYS), ...PLAYER_OPTIONAL], `players[${i}]`, PLAYER_KEYS);
    if (p.strength !== undefined) {
      if (p.bot === null) throw new RangeError(`players[${i}].strength nur für Computer`);
      if (data.config.botVersion !== undefined && data.config.botVersion !== 1) throw new RangeError(`players[${i}].strength nur mit botVersion 1`);
      validStrengthConfig(p.strength);
    }
    if (v2) {
      if (p.bot === null) {
        if (p.type !== null || p.form !== 1) throw new RangeError(`players[${i}]: Mensch ohne Typ und Form 1`);
      } else {
        if (data.config.botVersion === 3) checkPersona(p.type); else checkType(p.type);
        if (typeof p.form !== 'number' || p.form < 0.8 || p.form > 1.2) throw new RangeError(`players[${i}].form außerhalb 0,8–1,2`);
      }
    }
    if (p.index !== i) throw new RangeError(`players[${i}].index muss ${i} sein`);
    if (typeof p.name !== 'string' || p.name.length > MAX_NAME) throw new RangeError(`players[${i}].name`);
    if (p.bot !== null && !isInt(p.bot, 1, 10)) throw new RangeError(`players[${i}].bot muss null oder 1–10 sein`);
    if (!isInt(p.legsInSet, 0, 99) || !isInt(p.legsWon, 0, MAX_DARTS) || !isInt(p.setsWon, 0, 99)) throw new RangeError(`players[${i}]: Legs/Sets`);
    if (!isInt(p.remaining, 0, data.config.mode)) throw new RangeError(`players[${i}].remaining außerhalb 0–Modus`);
    if (typeof p.opened !== 'boolean') throw new TypeError(`players[${i}].opened`);
    if (!isInt(p.legDarts, 0, MAX_DARTS)) throw new RangeError(`players[${i}].legDarts`);
  });
  if (!isInt(data.setNo, 1, 99) || !isInt(data.legNo, 1, MAX_DARTS)) throw new RangeError('setNo/legNo');
  if (!isInt(data.starter, 0, n - 1)) throw new RangeError('starter');
  if (!Array.isArray(data.order) || data.order.length !== n || new Set(data.order).size !== n || !data.order.every((x) => isInt(x, 0, n - 1))) {
    throw new RangeError('order muss eine Permutation der Spielerindizes sein');
  }
  if (!isInt(data.turn, 0, n - 1)) throw new RangeError('turn');
  if (!isInt(data.visitNo, 1, MAX_DARTS + 1) || !isInt(data.visitDarts, 0, 2)) throw new RangeError('visitNo/visitDarts');
  if (!isInt(data.visitPoints, 0, 540)) throw new RangeError('visitPoints');
  assertKeys(data.visitStart, ['remaining', 'opened'], 'visitStart');
  if (!isInt(data.visitStart.remaining, 0, data.config.mode) || typeof data.visitStart.opened !== 'boolean') throw new RangeError('visitStart');
  if (typeof data.finished !== 'boolean') throw new TypeError('finished');
  if (data.finished) {
    if (!isInt(data.winner, 0, n - 1)) throw new RangeError('winner fehlt bei beendetem Spiel');
  } else if (data.winner !== null) {
    throw new RangeError('winner gesetzt, obwohl das Spiel läuft');
  }
  if (!Array.isArray(data.log) || data.log.length > MAX_DARTS) throw new RangeError('log');
  data.log.forEach((r, i) => checkLogRec(r, `log[${i}]`));
  if (!Array.isArray(data.visits) || data.visits.length > MAX_DARTS) throw new RangeError('visits');
  data.visits.forEach((v, i) => {
    assertKeys(v, VISIT_KEYS, `visits[${i}]`);
    if (!['three', 'bust', 'checkout', 'early'].includes(v.reason)) throw new RangeError(`visits[${i}].reason`);
    if (!isInt(v.points, 0, 540) || !isInt(v.darts, 1, 3) || typeof v.bust !== 'boolean') throw new RangeError(`visits[${i}]`);
  });
  if (!Array.isArray(data.legResults) || data.legResults.length > MAX_DARTS) throw new RangeError('legResults');
  data.legResults.forEach((r, i) => {
    assertKeys(r, LEGRES_KEYS, `legResults[${i}]`, ['set', 'leg', 'winner']);
    if (!isInt(r.winner, 0, n - 1)) throw new RangeError(`legResults[${i}].winner`);
  });
  assertKeys(data.rng, ['algo', 'state'], 'rng');
  validateRng(data.rng);
  assertKeys(data.initRng, ['algo', 'state'], 'initRng');
  validateRng(data.initRng);
  if (data.history !== null) {
    if (!Array.isArray(data.history) || data.history.length > MAX_DARTS) throw new RangeError('history');
    data.history.forEach((h, i) => {
      assertKeys(h, HIST_KEYS, `history[${i}]`);
      assertKeys(h.rng, ['algo', 'state'], `history[${i}].rng`);
      assertKeys(h.visitStart, ['remaining', 'opened'], `history[${i}].visitStart`);
      if (!Array.isArray(h.visitRecs)) throw new RangeError(`history[${i}].visitRecs`);
      h.visitRecs.forEach((vr, k) => {
        assertKeys(vr, REC_KEYS, `history[${i}].visitRecs[${k}]`);
        checkLogRec(vr.rec, `history[${i}].visitRecs[${k}].rec`);
      });
    });
  }
}

// Gegnerischer Rest wie in bot2.js (kleinster Rest der übrigen Spieler).
function opponentRemainingOf(r, p) {
  const others = r.players.filter((q) => q.index !== p.index);
  return others.length ? Math.min(...others.map((q) => q.remaining)) : undefined;
}

// Spielt die Aktionen aus dem Startzustand nach. Computerdarts werden neu gewürfelt und müssen
// mit dem gespeicherten Ziel und Wurf übereinstimmen.
function replay(data, opts = {}) {
  const r = createMatch({
    mode: data.config.mode,
    start: data.config.start,
    end: data.config.end,
    legs: data.config.legs,
    sets: data.config.sets,
    starter: data.config.starter,
    bullOffAfter: data.config.bullOffAfter,
    players: data.players.map((p) => ({ name: p.name, bot: p.bot, type: p.type, ...(p.strength !== undefined ? { strength: p.strength } : {}) })),
    botVersion: data.config.botVersion,
    strength: data.config.strength,
    rngState: data.initRng,
    keepHistory: data.history !== null,
  });

  const dartsByVisit = new Map();
  for (const rec of data.log) {
    if (!dartsByVisit.has(rec.visit)) dartsByVisit.set(rec.visit, []);
    dartsByVisit.get(rec.visit).push(rec);
  }
  const visitByNo = new Map();
  for (const v of data.visits) {
    if (visitByNo.has(v.visit)) throw new RangeError(`Aufnahme ${v.visit} doppelt`);
    if (v.visit < 1 || v.visit >= data.visitNo) throw new RangeError(`Aufnahme ${v.visit} außerhalb des Verlaufs`);
    visitByNo.set(v.visit, v);
  }
  if (data.visits.length !== data.visitNo - 1) throw new RangeError('Anzahl der Aufnahmen passt nicht zur Aufnahmenummer');
  for (const k of dartsByVisit.keys()) {
    if (k < 1 || k > data.visitNo) throw new RangeError(`Dart in Aufnahme ${k} außerhalb des Verlaufs`);
  }

  const actions = [];
  for (let v = 1; v < data.visitNo; v++) {
    const vr = visitByNo.get(v);
    if (!vr) throw new RangeError(`Aufnahme ${v} fehlt`);
    const ds = dartsByVisit.get(v) ?? [];
    if (ds.length !== vr.darts) throw new RangeError(`Aufnahme ${v}: Anzahl der Darts stimmt nicht`);
    for (const rec of ds) actions.push({ type: 'dart', rec });
    if (vr.reason === 'early') actions.push({ type: 'early' });
    for (const lr of data.legResults) if (lr.bullOff === true && lr.afterVisit === v) actions.push({ type: 'bulloff', winner: lr.winner });
  }
  const current = dartsByVisit.get(data.visitNo) ?? [];
  if (current.length !== data.visitDarts) throw new RangeError('laufende Aufnahme: Anzahl der Darts stimmt nicht');
  for (const rec of current) actions.push({ type: 'dart', rec });

  // Für gemischte Teams: Anzahl bisheriger Aufnahmen je Spieler, damit der Akteur (Teammitglied) bestimmt werden kann.
  const seenVisits = new Map();
  const visitCountOf = new Map();
  for (const v of [...data.visits].sort((x, y) => x.visit - y.visit)) {
    const k = visitCountOf.get(v.player) ?? 0;
    seenVisits.set(v.visit, k);
    visitCountOf.set(v.player, k + 1);
  }
  for (const a of actions) {
    if (a.type === 'early') {
      endVisit(r);
      continue;
    }
    if (a.type === 'bulloff') {
      bullOff(r, a.winner);
      continue;
    }
    const rec = a.rec;
    if (currentIndex(r) !== rec.player) throw new RangeError(`Dart ${rec.seq}: falscher Spieler am Zug`);
    const p = currentPlayer(r);
    // Akteur: nur für Spieler ohne Computerstufe (gemischte Teams), nur bei Version 3.
    const actor = p.bot === null && opts.actorFor && r.config.botVersion === 3
      ? opts.actorFor(rec.player, seenVisits.get(rec.visit) ?? visitCountOf.get(rec.player) ?? 0)
      : null;
    if (actor) {
      if (rec.rngBefore === null || !rec.aim) throw new RangeError(`Dart ${rec.seq}: Computerdart ohne Zufallszustand oder Ziel`);
      r.rng.state = rec.rngBefore;
      const ctx = botContextV3(r, actorPlayer(p, actor));
      const aim = chooseAimV3({ remaining: p.remaining, opened: p.opened, start: r.config.start, end: r.config.end }, 3 - r.visitDarts, ctx);
      const res = throwV3(r.rng, ctx, aim);
      if (aim.num !== rec.aim.num || aim.mult !== rec.aim.mult) throw new RangeError(`Dart ${rec.seq}: Ziel nicht reproduzierbar`);
      if (res.dart.num !== rec.hit.num || res.dart.mult !== rec.hit.mult) throw new RangeError(`Dart ${rec.seq}: Wurf nicht reproduzierbar`);
      r.rng = res.rng;
      throwDart(r, res.dart, aim, { rngBefore: rec.rngBefore });
    } else if (p.bot !== null && r.config.botVersion === 4) {
      if (rec.rngBefore === null || !rec.aim) throw new RangeError(`Dart ${rec.seq}: Computerdart ohne Zufallszustand oder Ziel`);
      r.rng.state = rec.rngBefore;
      const w = dart4(r, p);
      if (w.aim.num !== rec.aim.num || w.aim.mult !== rec.aim.mult) throw new RangeError(`Dart ${rec.seq}: Ziel nicht reproduzierbar`);
      if (w.dart.num !== rec.hit.num || w.dart.mult !== rec.hit.mult) throw new RangeError(`Dart ${rec.seq}: Wurf nicht reproduzierbar`);
      r.rng = w.rng;
      throwDart(r, w.dart, w.aim, { rngBefore: rec.rngBefore });
    } else if (p.bot !== null && r.config.botVersion === 3) {
      if (rec.rngBefore === null || !rec.aim) throw new RangeError(`Dart ${rec.seq}: Computerdart ohne Zufallszustand oder Ziel`);
      r.rng.state = rec.rngBefore;
      const ctx = botContextV3(r, p);
      const aim = chooseAimV3({ remaining: p.remaining, opened: p.opened, start: r.config.start, end: r.config.end }, 3 - r.visitDarts, ctx);
      const res = throwV3(r.rng, ctx, aim);
      if (aim.num !== rec.aim.num || aim.mult !== rec.aim.mult) throw new RangeError(`Dart ${rec.seq}: Ziel nicht reproduzierbar`);
      if (res.dart.num !== rec.hit.num || res.dart.mult !== rec.hit.mult) throw new RangeError(`Dart ${rec.seq}: Wurf nicht reproduzierbar`);
      r.rng = res.rng;
      throwDart(r, res.dart, aim, { rngBefore: rec.rngBefore });
    } else if (p.bot !== null && r.config.botVersion === 2) {
      if (rec.rngBefore === null || !rec.aim) throw new RangeError(`Dart ${rec.seq}: Computerdart ohne Zufallszustand oder Ziel`);
      r.rng.state = rec.rngBefore;
      const meta = { bot: p.bot, type: p.type, form: p.form, opponentRemaining: opponentRemainingOf(r, p) };
      const aim = chooseAimV2({ remaining: p.remaining, opened: p.opened, start: r.config.start, end: r.config.end }, 3 - r.visitDarts, meta);
      const res = throwV2(r.rng, meta, aim);
      if (aim.num !== rec.aim.num || aim.mult !== rec.aim.mult) throw new RangeError(`Dart ${rec.seq}: Ziel nicht reproduzierbar`);
      if (res.dart.num !== rec.hit.num || res.dart.mult !== rec.hit.mult) throw new RangeError(`Dart ${rec.seq}: Wurf nicht reproduzierbar`);
      r.rng = res.rng;
      throwDart(r, res.dart, aim, { rngBefore: rec.rngBefore });
    } else if (p.bot !== null) {
      if (rec.rngBefore === null || !rec.aim) throw new RangeError(`Dart ${rec.seq}: Computerdart ohne Zufallszustand oder Ziel`);
      r.rng.state = rec.rngBefore;
      const sc = p.strength ?? r.config.strength;
      const params = paramsForVisit(r, p, sc);
      const rng = rngFunction(r.rng);
      const aim = chooseAim({ remaining: p.remaining, opened: p.opened, start: r.config.start, end: r.config.end }, 3 - r.visitDarts, params, rng);
      const thrown = throwAt(aim, params, rng);
      if (aim.num !== rec.aim.num || aim.mult !== rec.aim.mult) throw new RangeError(`Dart ${rec.seq}: Ziel nicht reproduzierbar`);
      if (thrown.num !== rec.hit.num || thrown.mult !== rec.hit.mult) throw new RangeError(`Dart ${rec.seq}: Wurf nicht reproduzierbar`);
      throwDart(r, thrown, aim, { rngBefore: rec.rngBefore });
    } else {
      if (rec.rngBefore !== null) throw new RangeError(`Dart ${rec.seq}: Zufallszustand bei menschlichem Dart`);
      throwDart(r, rec.hit, rec.aim ? { num: rec.aim.num, mult: rec.aim.mult } : null);
    }
  }
  return r;
}

// Importiert einen Speicherstand. Erst bei vollständiger Übereinstimmung wird er übernommen.
export function importMatch(data, opts = {}) {
  checkSchema(data);
  let r;
  try {
    r = replay(data, opts);
  } catch (e) {
    throw new RangeError(`Speicherstand nicht verifiziert: ${e.message}`);
  }
  const cur = exportMatch(r);
  for (const k of COMPARE_KEYS) {
    if (canon(data[k]) !== canon(cur[k])) {
      throw new RangeError(`Speicherstand nicht verifiziert: ${firstDiff(data[k], cur[k], k) ?? k}`);
    }
  }
  if (data.history !== null) {
    if (data.history.length !== cur.history.length) throw new RangeError('Speicherstand nicht verifiziert: Undo-Verlauf hat die falsche Länge');
    for (let i = 0; i < data.history.length; i++) {
      if (canon(data.history[i]) !== canon(cur.history[i])) {
        throw new RangeError(`Speicherstand nicht verifiziert: Undo-Snapshot ${i} stimmt nicht`);
      }
    }
  }
  return cur;
}

export function importJSON(text) {
  if (typeof text !== 'string') throw new TypeError('JSON-Text erwartet');
  let data;
  try {
    data = JSON.parse(text);
  } catch (e) {
    throw new SyntaxError(`Speicherstand ist kein gültiges JSON: ${e.message}`);
  }
  return importMatch(data);
}

export { label, isPlainObject };
