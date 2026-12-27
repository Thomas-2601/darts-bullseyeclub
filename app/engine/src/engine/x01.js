// X01-Engine 0.2.2: Legs, Sets, Start- und Out-Regeln, Anwurf, Bust, Dart-Protokoll.
// Undo über schlanke Snapshots (O(1) je Schritt). Import prüft Schema und spielt den Verlauf neu ab.
// Keine DOM-, Speicher- oder Zeitabhängigkeit.
import { dart, label, MISS } from './board.js';
import { isFinish, RULES, outs } from './checkout.js';
import { createRng, validateRng, nextRandom, rngFunction } from './rng.js';
import { assertKeys, isInt, isPlainObject, canon, firstDiff } from './validate.js';
import { assignFormsV2 } from './bot2.js';
import { assignFormsV3 } from './bot3.js';
import { assignForms4 } from './bot4.js';
import { maxTargetFor, maxTargetForStyle, allowsUncalibratedV3 } from './strength-calibration.js';
import { validStrengthConfig } from './strength.js';

export const X01_MODES = Object.freeze([101, 170, 201, 301, 501, 701, 901]);
export const FORMAT_VERSION = 3;
export const MAX_DARTS = 20000;
export const MAX_NAME = 40;

// Anzahl Gewinne für den Sieg. firstTo n: n Gewinne. bestOf n: n ungerade, (n+1)/2 Gewinne.
export function winsNeeded(fmt) {
  if (!isPlainObject(fmt)) throw new RangeError('Format fehlt');
  const n = fmt.n;
  if (!isInt(n, 1, 99)) throw new RangeError('Format braucht eine ganze Zahl n zwischen 1 und 99');
  if (fmt.type === 'firstTo') return n;
  if (fmt.type === 'bestOf') {
    if (n % 2 === 0) throw new RangeError('bestOf braucht eine ungerade Zahl');
    return (n + 1) / 2;
  }
  throw new RangeError(`unbekanntes Format: ${fmt.type}`);
}

// Ein Dart öffnet das Scoring nach der In-Regel?
export function opensWith(d, start) {
  if (start === 'straight') return true;
  if (start === 'double') return d.mult === 2;
  if (start === 'master') return d.mult >= 2;
  throw new RangeError(`unbekannte In-Regel: ${start}`);
}

// Eingabe prüfen, bevor irgendetwas verändert wird. Fehlwurf ist erlaubt.
export function parseDart(input) {
  if (input === undefined || input === null) return { ...MISS };
  if (!isPlainObject(input)) throw new TypeError('Dart muss ein Objekt {num, mult} sein');
  if (!isInt(input.num)) throw new TypeError('Dart.num muss eine ganze Zahl sein');
  if (input.num === 0) return { ...MISS };
  if (!isInt(input.mult)) throw new TypeError('Dart.mult muss eine ganze Zahl sein');
  return dart(input.num, input.mult);
}

// Ziel: null oder ein Treffer-Feld (kein Fehlwurf).
export function parseAim(aim) {
  if (aim === null || aim === undefined) return null;
  const d = parseDart(aim);
  if (d.num === 0) throw new RangeError('Ziel darf kein Fehlwurf sein');
  return d;
}

// Schlanker Snapshot vor einer Aktion. Enthält nur, was sich durch die Aktion ändern kann:
// Spieler, Zustand der laufenden Aufnahme und die Darts dieser Aufnahme (wegen Bust-Verfall).
function leanSnapshot(m, rngOverride = null) {
  const visitRecs = [];
  for (let i = m.log.length - 1; i >= 0 && m.log[i].visit === m.visitNo; i--) {
    visitRecs.push({ index: i, rec: structuredClone(m.log[i]) });
  }
  const r = rngOverride ?? m.rng;
  return {
    players: structuredClone(m.players),
    setNo: m.setNo,
    legNo: m.legNo,
    starter: m.starter,
    order: [...m.order],
    turn: m.turn,
    visitNo: m.visitNo,
    visitDarts: m.visitDarts,
    visitPoints: m.visitPoints,
    visitStart: { ...m.visitStart },
    finished: m.finished,
    winner: m.winner,
    logLen: m.log.length,
    visitsLen: m.visits.length,
    legResultsLen: m.legResults.length,
    visitRecs,
    rng: { algo: r.algo, state: r.state },
  };
}

function restoreLean(m, h) {
  m.log.length = h.logLen;
  for (const { index, rec } of h.visitRecs) m.log[index] = structuredClone(rec);
  m.visits.length = h.visitsLen;
  m.legResults.length = h.legResultsLen;
  m.players = structuredClone(h.players);
  m.setNo = h.setNo;
  m.legNo = h.legNo;
  m.starter = h.starter;
  m.order = [...h.order];
  m.turn = h.turn;
  m.visitNo = h.visitNo;
  m.visitDarts = h.visitDarts;
  m.visitPoints = h.visitPoints;
  m.visitStart = { ...h.visitStart };
  m.finished = h.finished;
  m.winner = h.winner;
  m.rng = { algo: h.rng.algo, state: h.rng.state };
}

// Neues Match. Optionen siehe docs/engine-api.md.
export function createMatch(o = {}) {
  if (!isPlainObject(o)) throw new TypeError('Optionen müssen ein Objekt sein');
  const mode = o.mode ?? 501;
  if (!X01_MODES.includes(mode)) throw new RangeError(`ungültiger X01-Modus: ${mode}`);
  const start = o.start ?? 'straight';
  const end = o.end ?? 'double';
  if (!RULES.includes(start)) throw new RangeError(`ungültige In-Regel: ${start}`);
  if (!RULES.includes(end)) throw new RangeError(`ungültige Out-Regel: ${end}`);
  const botVersion = o.botVersion ?? 1;
  if (![1, 2, 3, 4].includes(botVersion)) throw new RangeError('botVersion muss 1, 2, 3 oder 4 sein');
  // Opt-in kontinuierliche Zielstärke (strength.js). Nur mit Version 1; sonst keine stille Änderung.
  const strength = o.strength === undefined || o.strength === null ? null : validStrengthConfig(o.strength);
  if (strength && (strength.version === 4) !== (botVersion === 4) || strength && ![1, 4].includes(botVersion)) throw new RangeError('strength ist nur mit botVersion 1 erlaubt, Version 4 nur mit botVersion 4');
  if (strength && strength.version === 2 && strength.target > maxTargetFor(mode)) throw new RangeError(`Ziel ${strength.target} im Modus ${mode} nicht erreichbar (höchstes kalibriertes Ziel ${maxTargetFor(mode)})`);
  if (strength && strength.version === 3) {
    const mx = maxTargetForStyle(mode, strength.style);
    if (mx === null && !allowsUncalibratedV3()) throw new RangeError(`Stil ${strength.style} im Modus ${mode} ist nicht kalibriert`);
    if (mx !== null && strength.target > mx) throw new RangeError(`Ziel ${strength.target} im Modus ${mode} und Stil ${strength.style} nicht erreichbar (höchstes kalibriertes Ziel ${mx})`);
  }
  const players = o.players ?? [{ name: 'Spieler 1' }, { name: 'Spieler 2' }];
  if (!Array.isArray(players) || players.length < 1 || players.length > 8) throw new RangeError('1 bis 8 Spieler');
  players.forEach((p, i) => {
    if (!isPlainObject(p)) throw new TypeError(`Spieler ${i + 1}: Objekt erwartet`);
    if (p.bot !== undefined && p.bot !== null && !isInt(p.bot, 1, 10)) throw new RangeError('Computer-Stufe muss 1–10 sein');
    if (p.name !== undefined && (typeof p.name !== 'string' || p.name.length > MAX_NAME)) throw new RangeError('Name: Text bis 40 Zeichen');
    if (p.strength !== undefined && p.strength !== null) {
      // Eigene Zielstärke je Computer (überschreibt das Match-Ziel für diesen Spieler). Nur Computer, nur botVersion 1.
      if (p.bot === undefined || p.bot === null) throw new RangeError(`Spieler ${i + 1}: strength nur für Computer`);
      if (botVersion !== 1) throw new RangeError('strength je Spieler ist nur mit botVersion 1 erlaubt');
      const pc = validStrengthConfig(p.strength);
      if (pc.version === 4) throw new RangeError(`Spieler ${i + 1}: strength Version 4 gilt nur für das ganze Match`);
      if (pc.version === 2 && pc.target > maxTargetFor(mode)) throw new RangeError(`Spieler ${i + 1}: Ziel ${pc.target} im Modus ${mode} nicht erreichbar (höchstes kalibriertes Ziel ${maxTargetFor(mode)})`);
      if (pc.version === 3) {
        const mx = maxTargetForStyle(mode, pc.style);
        if (mx === null && !allowsUncalibratedV3()) throw new RangeError(`Spieler ${i + 1}: Stil ${pc.style} im Modus ${mode} ist nicht kalibriert`);
        if (mx !== null && pc.target > mx) throw new RangeError(`Spieler ${i + 1}: Ziel ${pc.target} im Modus ${mode} und Stil ${pc.style} nicht erreichbar (höchstes ${mx})`);
      }
    }
  });
  // Ausbullen: nach so vielen Darts je Spieler im Leg entscheidet ein Bull-Wurf (0/fehlend = aus).
  if (o.bullOffAfter !== undefined && o.bullOffAfter !== null && !isInt(o.bullOffAfter, 0, 90)) throw new RangeError('bullOffAfter: 0–90 Darts je Spieler');
  const bullOffAfter = o.bullOffAfter ?? 0;
  const legs = o.legs ?? { type: 'firstTo', n: 1 };
  const sets = o.sets ?? { type: 'firstTo', n: 1 };
  winsNeeded(legs);
  winsNeeded(sets);
  if (o.starter !== undefined && (o.starter === null || typeof o.starter !== 'object' || Array.isArray(o.starter))) throw new TypeError('starter: Objekt {policy, first} erwartet, Zahlen sind nicht zulässig');
  const starter = { policy: 'alternate', first: 0, ...(o.starter ?? {}) };
  if (!['fixed', 'random', 'alternate', 'loser', 'winner'].includes(starter.policy)) throw new RangeError(`unbekannte Anwurf-Regel: ${starter.policy}`);
  if (!isInt(starter.first, 0, players.length - 1)) throw new RangeError('Startspieler außerhalb der Liste');
  if (o.seed !== undefined && o.rngState !== undefined) throw new RangeError('seed und rngState nicht zusammen angeben');
  const rng = o.rngState !== undefined
    ? validateRng(o.rngState)
    : createRng(o.seed ?? Math.floor(Math.random() * 0x100000000));
  const initRng = { algo: rng.algo, state: rng.state };

  let first = starter.first;
  if (starter.policy === 'random') first = Math.floor(nextRandom(rng) * players.length);

  const m = {
    version: FORMAT_VERSION,
    config: { mode, start, end, legs: { ...legs }, sets: { ...sets }, starter: { ...starter }, ...(bullOffAfter > 0 ? { bullOffAfter } : {}) },
    players: players.map((p, i) => ({
      index: i,
      name: typeof p.name === 'string' ? p.name : `Spieler ${i + 1}`,
      bot: p.bot ?? null,
      ...(p.strength !== undefined && p.strength !== null ? { strength: validStrengthConfig(p.strength) } : {}),
      legsInSet: 0,
      legsWon: 0,
      setsWon: 0,
      remaining: mode,
      opened: false,
      legDarts: 0,
    })),
    setNo: 1,
    legNo: 1,
    starter: first,
    order: [],
    turn: 0,
    visitNo: 1,
    visitDarts: 0,
    visitPoints: 0,
    visitStart: { remaining: mode, opened: false },
    log: [],
    visits: [],
    legResults: [],
    finished: false,
    winner: null,
    rng,
    initRng,
    history: o.keepHistory === false ? null : [],
  };
  if (strength) m.config.strength = strength;
  if (botVersion === 4) {
    // Version 4: räumliches Wurfmodell, Stil je Computer, Tagesform aus dem Zufallszustand des Matches.
    m.config.botVersion = 4;
    rng.state = assignForms4(m.players, rng, players.map((q) => q.type)).state;
  }
  if (botVersion === 3) {
    // Version 3: Persönlichkeit je Computer (Feld type), Tagesform aus dem Zufallszustand des Matches.
    m.config.botVersion = 3;
    m.players.forEach((p, i) => { p.type = p.bot == null ? null : (players[i]?.type ?? 'balanced'); });
    const cur = assignFormsV3(m.players, rng);
    rng.state = cur.state;
  }
  if (botVersion === 2) {
    // Version 2: Typ und Tagesform je Computer aus dem Zufallszustand des Matches (vor dem ersten Dart).
    m.config.botVersion = 2;
    const cur = assignFormsV2(m.players, rng, players.map((q) => q.type));
    rng.state = cur.state;
  }
  startLeg(m);
  return m;
}

function startLeg(m) {
  const n = m.players.length;
  for (const p of m.players) {
    p.remaining = m.config.mode;
    p.opened = false;
    p.legDarts = 0;
  }
  m.order = Array.from({ length: n }, (_, k) => (m.starter + k) % n);
  m.turn = 0;
  m.visitDarts = 0;
  m.visitPoints = 0;
  const p0 = m.players[m.order[0]];
  m.visitStart = { remaining: p0.remaining, opened: p0.opened };
}

export function currentPlayer(m) {
  return m.players[m.order[m.turn]];
}

export function currentIndex(m) {
  return m.order[m.turn];
}

function nextStarter(m, winnerIdx) {
  const n = m.players.length;
  const pol = m.config.starter.policy;
  if (pol === 'fixed') return m.config.starter.first;
  if (pol === 'winner') return winnerIdx;
  if (pol === 'loser') return (winnerIdx + 1) % n;
  if (pol === 'random') return Math.floor(nextRandom(m.rng) * n);
  return (m.starter + 1) % n; // alternate
}

function closeVisit(m, reason, pi, creditedPoints) {
  m.visits.push({
    set: m.setNo,
    leg: m.legNo,
    visit: m.visitNo,
    player: pi,
    darts: m.visitDarts,
    points: creditedPoints,
    bust: reason === 'bust',
    reason,
  });
  m.visitNo++;
  m.visitDarts = 0;
  m.visitPoints = 0;
  m.turn = (m.turn + 1) % m.players.length;
  const np = currentPlayer(m);
  m.visitStart = { remaining: np.remaining, opened: np.opened };
}

function finishLeg(m, winnerIdx, extra = null) {
  const w = m.players[winnerIdx];
  w.legsInSet++;
  w.legsWon++;
  m.legResults.push({ set: m.setNo, leg: m.legNo, winner: winnerIdx, ...(extra ?? {}) });
  if (w.legsInSet >= winsNeeded(m.config.legs)) {
    w.setsWon++;
    if (w.setsWon >= winsNeeded(m.config.sets)) {
      m.finished = true;
      m.winner = winnerIdx;
      return;
    }
    m.setNo++;
    for (const p of m.players) p.legsInSet = 0;
  }
  m.legNo++;
  m.starter = nextStarter(m, winnerIdx);
  startLeg(m);
}

// Ausbullen fällig: Limit gesetzt, Spiel läuft, Runde komplett und alle haben mindestens so viele Darts im Leg geworfen.
export function bullOffDue(m) {
  const lim = m.config.bullOffAfter ?? 0;
  return lim > 0 && !m.finished && m.visitDarts === 0 && m.turn === 0 && m.players.every((p) => p.legDarts >= lim);
}

// Das Leg entscheidet ein Bull-Wurf: winnerIdx war näher am Bull. Undo-fähig, wird im Protokoll als bullOff markiert.
export function bullOff(m, winnerIdx) {
  if (!bullOffDue(m)) throw new Error('Ausbullen ist jetzt nicht möglich.');
  if (!Number.isInteger(winnerIdx) || winnerIdx < 0 || winnerIdx >= m.players.length) throw new RangeError('Gewinner außerhalb der Liste');
  if (m.history) m.history.push(leanSnapshot(m));
  finishLeg(m, winnerIdx, { bullOff: true, afterVisit: m.visitNo - 1 });
  return true;
}

// Ein Dart des aktuellen Spielers. Alle Eingaben werden zuerst geprüft.
// aim: optional, das angezielte Feld. opts.rngBefore: Zufallszustand vor den Zügen des Aufrufers
// (Computerzug), damit Undo die Zufallsfolge exakt zurücksetzt.
export function throwDart(m, input, aim = null, opts = {}) {
  if (m.finished) throw new Error('Das Spiel ist bereits beendet.');
  if (m.log.length >= MAX_DARTS) throw new RangeError('Maximale Dartanzahl erreicht');
  const d = parseDart(input);
  const aimD = parseAim(aim);
  let rngBefore = null;
  if (isPlainObject(opts) && opts.rngBefore !== undefined && opts.rngBefore !== null) {
    rngBefore = validateRng({ algo: m.rng.algo, state: opts.rngBefore });
  }

  if (m.history) m.history.push(leanSnapshot(m, rngBefore));
  const pi = currentIndex(m);
  const p = m.players[pi];
  const before = p.remaining;

  m.visitDarts++;
  p.legDarts++;
  if (!p.opened && opensWith(d, m.config.start)) p.opened = true;

  let bust = false;
  let checkout = false;
  let counts = false;
  let remainingNow = before;

  if (p.opened) {
    counts = true;
    const r = before - d.points;
    if (r < 0 || (r === 0 && !isFinish(d, m.config.end)) || (r === 1 && m.config.end !== 'straight')) {
      bust = true;
    } else {
      remainingNow = r;
      if (r === 0) checkout = true;
    }
  }

  p.remaining = remainingNow;
  const credited = bust || !counts ? 0 : d.points;

  const rec = {
    seq: m.log.length + 1,
    set: m.setNo,
    leg: m.legNo,
    visit: m.visitNo,
    player: pi,
    dartNo: m.visitDarts,
    legDart: p.legDarts,
    aim: aimD ? { num: aimD.num, mult: aimD.mult, label: label(aimD) } : null,
    hit: { num: d.num, mult: d.mult, label: label(d), points: d.points },
    attemptedPoints: d.points,
    creditedPoints: credited,
    points: credited,
    counted: counts,
    remainingBefore: before,
    remainingAfter: p.remaining,
    aimHit: aimD ? aimD.num === d.num && aimD.mult === d.mult : null,
    bust,
    checkout,
    voided: false,
    rngBefore: rngBefore ? rngBefore.state : null,
  };
  m.log.push(rec);

  if (bust) {
    // Bust: die ganze Aufnahme zählt nicht. Stand und Öffnung zurück, alle Darts der Aufnahme verfallen.
    p.remaining = m.visitStart.remaining;
    p.opened = m.visitStart.opened;
    for (let i = m.log.length - 1; i >= 0 && m.log[i].visit === m.visitNo; i--) {
      m.log[i].voided = true;
      m.log[i].creditedPoints = 0;
      m.log[i].points = 0;
    }
    closeVisit(m, 'bust', pi, 0);
    return m.log[m.log.length - 1];
  }

  m.visitPoints += credited;

  if (checkout) {
    closeVisit(m, 'checkout', pi, m.visitPoints);
    finishLeg(m, pi);
    return m.log[m.log.length - 1];
  }
  if (m.visitDarts >= 3) closeVisit(m, 'three', pi, m.visitPoints);
  return m.log[m.log.length - 1];
}

// Aufnahme vorzeitig beenden. Mindestens ein Dart nötig.
export function endVisit(m) {
  if (m.finished) throw new Error('Das Spiel ist bereits beendet.');
  if (m.visitDarts < 1) throw new Error('Keine Darts in dieser Aufnahme.');
  if (m.history) m.history.push(leanSnapshot(m));
  closeVisit(m, 'early', currentIndex(m), m.visitPoints);
  return true;
}

// Letzten Dart bzw. letzte Aktion zurücknehmen (Spielstand, Zufallszustand, Protokoll).
export function undo(m) {
  if (!m.history || !m.history.length) return false;
  restoreLean(m, m.history.pop());
  return true;
}

// Vollständige Aufnahme zurücknehmen. Ist eine Aufnahme begonnen, werden deren Darts zurückgenommen.
// Sonst wird die letzte abgeschlossene Aufnahme (auch die eines Computers) komplett zurückgesetzt.
export function undoVisit(m) {
  if (!m.history || !m.history.length) return false;
  if (m.visitDarts > 0) {
    while (m.history.length && m.visitDarts > 0) undo(m);
    return true;
  }
  const prev = m.visitNo - 1;
  if (prev < 1) return false;
  while (m.history.length && m.visitNo > prev) undo(m);
  while (m.history.length && m.visitDarts > 0) undo(m);
  return true;
}

// Vollständiger Zustand als reine Daten (JSON-fähig): Zufallszustand, Startzustand und Undo-Verlauf.
export function exportMatch(m) {
  const { history, rng, initRng, ...rest } = m;
  return structuredClone({
    ...rest,
    version: FORMAT_VERSION,
    rng: { algo: rng.algo, state: rng.state },
    initRng,
    history: history ? history : null,
  });
}

export function exportJSON(m) {
  return JSON.stringify(exportMatch(m));
}

// Protokoll-Record für Adapter und Statistik. Reine Daten, ohne Undo-Verlauf.
// Das Protokollformat (RECORD_VERSION 2) ist unverändert zu Engine 0.2.1; der Adapter prüft
// Punkte nur für Version 2. Das Speicherformat (FORMAT_VERSION 3) wird nur von exportMatch genutzt.
export const RECORD_VERSION = 2;

export function toRecord(m) {
  const { history, rng, initRng, ...rest } = m;
  const copy = structuredClone({ ...rest, rng: { algo: rng.algo, state: rng.state } });
  copy.version = RECORD_VERSION;
  copy.log = copy.log.map(({ rngBefore, ...d }) => d);
  return copy;
}

