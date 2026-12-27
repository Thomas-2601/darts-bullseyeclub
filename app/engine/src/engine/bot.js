// Computergegner für X01: zehn Stufen, Zielwahl vor jedem einzelnen Dart, Wurfmodell mit Streuung.
// Der Zufall kommt aus dem gespeicherten Zustand des Matches (m.rng), damit Speichern und Undo passen.
import { BOARD, allDarts, dart } from './board.js';
import { outs, bestRoute, routeCost, isFinish } from './checkout.js';
import { throwDart, currentPlayer } from './x01.js';
import { rngFunction } from './rng.js';
import { playBotVisitV2 } from './bot2.js';
import { playBotVisitV3 } from './bot3.js';
import { playBotVisitV4 } from './bot4.js';
import { levelFromConfig, formValue, STRENGTH_VERSION_V3 } from './strength.js';
import { applyStyle, validStyle } from './styles.js';

export const LEVELS = Object.freeze([
  { id: 1, name: 'Rookie', strength: 0 },
  { id: 2, name: 'Anfänger', strength: 11 },
  { id: 3, name: 'Gelegenheitsspieler', strength: 22 },
  { id: 4, name: 'Hobbyspieler', strength: 33 },
  { id: 5, name: 'Fortgeschrittener', strength: 44 },
  { id: 6, name: 'Vereinsspieler', strength: 56 },
  { id: 7, name: 'Ligaspieler', strength: 67 },
  { id: 8, name: 'Experte', strength: 78 },
  { id: 9, name: 'Profi', strength: 89 },
  { id: 10, name: 'Weltklasse', strength: 100 },
]);

// Ziel-Bereich Ø 3 Darts je Stufe (Kalibrierung).
export const LEVEL_TARGETS = Object.freeze([
  [15, 25], [25, 35], [35, 45], [45, 55], [55, 65], [65, 75], [75, 85], [85, 95], [95, 105], [105, 115],
]);

const ALL = allDarts();

// Kalibrierfaktoren je Stufe für die Trefferquote (1 = unverändert). Mit tools/calibrate-021.mjs
// ermittelt: Die Checkout- und Setup-Logik (0.2.1) trifft mehr Finishes, daher werden die oberen
// Stufen über die Trefferquote auf ihren Zielbereich gebracht. Die Streuung bleibt unverändert.
export const CALIBRATION = { acc: [1, 1, 1, 1, 1, 1, 0.9383, 0.9336, 0.9523, 0.9492] };

export function levelParams(id) {
  if (!Number.isInteger(id)) throw new TypeError('Stufe muss eine ganze Zahl sein');
  const L = LEVELS.find((l) => l.id === id);
  if (!L) throw new RangeError(`unbekannte Computer-Stufe: ${id} (gültig 1–10)`);
  const x = L.strength / 100;
  return {
    id: L.id,
    name: L.name,
    strength: L.strength,
    acc: clamp((0.05 + 0.62 * x) * CALIBRATION.acc[id - 1], 0, 0.95), // Trefferwahrscheinlichkeit auf das Ziel
    miss: clamp(0.66 - 0.48 * x, 0, 1),     // Fehlwurf-Anteil bei Nicht-Treffer
    spread: 4 - 3 * x,                        // seitliche Streuung in Feldern
    tryOut: 0.3 + 0.7 * x,                    // Chance, bei machbarem Finish den Weg zu nehmen
  };
}

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

// Normalverteilte Zufallszahl. Begrenzt: liefert der Generator dauerhaft 0, wird ein fester Wert genommen.
function gauss(rng) {
  let u = rng();
  for (let k = 0; u === 0 && k < 20; k++) u = rng();
  if (u === 0) u = Number.MIN_VALUE;
  const v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

// Eröffnungsziel, solange das Scoring noch nicht offen ist.
export function openingAim(start) {
  return start === 'double' ? dart(20, 2) : dart(20, 3);
}

// Ziel für den nächsten Dart. Wird vor jedem Dart neu berechnet (also nach Fehlwürfen neu).
// state: { remaining, opened, start, end }; dartsLeft: 1–3.
export function chooseAim(state, dartsLeft, params, rng = Math.random) {
  if (!Number.isInteger(dartsLeft) || dartsLeft < 1 || dartsLeft > 3) throw new RangeError('dartsLeft muss 1–3 sein');
  if (!state.opened) return openingAim(state.start);
  const rem = state.remaining;
  const end = state.end;
  // Stil 'scorer': solange kein Finish möglich ist, auf T20 zielen (Rest > 170 ist mit 3 Darts nie abschließbar).
  if (params.scorerAim && rem > 170) return dart(20, 3);

  // 1) Finish mit den verbleibenden Darts: bester Weg, mit Wahrscheinlichkeit tryOut.
  const route = bestRoute(rem, end, dartsLeft);
  if (route && rng() < params.tryOut) return route[0];

  // 2) Setup: Feld, das einen Rest mit machbarem Finish (und bevorzugtem Doppel) hinterlässt.
  let best = null;
  let bestKey = -Infinity;
  for (const d of ALL) {
    const r = rem - d.points;
    if (r < 0) continue;
    if (r === 0) {
      if (!isFinish(d, end)) continue;
      const key = 4e6 + d.points;
      if (key > bestKey) { bestKey = key; best = d; }
      continue;
    }
    if (r === 1 && end !== 'straight') continue;
    let key;
    const later = dartsLeft > 1 ? bestRoute(r, end, dartsLeft - 1) : null;
    if (later) {
      key = 3e6 - routeCost(later) * 10 + d.points / 100;
    } else {
      key = 1e6 + d.points;
    }
    if (key > bestKey) { bestKey = key; best = d; }
  }
  return best ?? dart(20, 3);
}

// Ein Wurf auf das Ziel: Treffer, Fehlwurf oder Streuung auf ein Nachbarfeld.
export function throwAt(aim, params, rng = Math.random) {
  // Ablauf: Treffer-Prüfung, Fehlwurf-Prüfung, dann Streuung. Jede Stufe nutzt eine feste Zahl Zufallszüge.
  if (rng() < params.acc) return { num: aim.num, mult: aim.mult };
  if (rng() < params.miss) return dart(0);
  if (aim.num === 25) return dart(BOARD[Math.floor(rng() * 20)], 1);
  const idx = BOARD.indexOf(aim.num);
  let off = Math.round(Math.abs(gauss(rng) * params.spread)) || 1;
  if (rng() < 0.5) off = -off;
  const seg = BOARD[((idx + off) % 20 + 20) % 20];
  const r = rng();
  const mult = r < 0.9 ? 1 : r < 0.97 ? 2 : 3;
  return dart(seg, mult);
}

// Wurfparameter eines Computers für die aktuelle Aufnahme. Gemeinsame Stelle für Spiel und Replay.
// sc = Stärke-Konfiguration (v1/v2 ohne Stil, v3 mit Stil) oder null für die feste Stufe p.bot.
export function paramsForVisit(m, p, sc) {
  if (!sc) return levelParams(p.bot);
  const ctx = { initState: m.initRng.state, playerIndex: p.index, mode: m.config.mode };
  const base = levelParams(levelFromConfig(sc, m.visitNo, ctx));
  if (sc.version !== STRENGTH_VERSION_V3) return base;
  validStyle(sc.style);
  return applyStyle(base, sc.style, formForVisit(m, p, sc));
}

// Tagesform je Aufnahme (streaky): eigener Zufallsstrom, unabhängig von Stufe und Wurf.
export function formForVisit(m, p, sc) {
  return formValue(m.initRng.state, sc.seed, p.index, m.visitNo);
}

// Spielt eine Aufnahme des Computers, der am Zug ist. Gibt die Protokollzeilen zurück.
// limit (optional): harte Dartgrenze des Matches. Der Lauf endet genau bei diesem Dart,
// auch mitten in der Aufnahme. Die Aufnahme bleibt dann offen und lässt sich später fortsetzen.
export function playBotVisit(m, rng = rngFunction(m.rng), limit = null) {
  // Version 2 (config.botVersion === 2) nutzt bot2.js; Version 1 ist unverändert unten.
  if (m.config.botVersion === 2) return playBotVisitV2(m, { throwDart, currentPlayer }, limit);
  if (m.config.botVersion === 3) return playBotVisitV3(m, { throwDart, currentPlayer }, limit);
  if (m.config.botVersion === 4) return playBotVisitV4(m, { throwDart, currentPlayer }, limit);
  const p = currentPlayer(m);
  if (!p.bot) throw new Error('Am Zug ist kein Computer.');
  // Opt-in: kontinuierliche Zielstärke leitet die Stufe je Aufnahme aus Ziel, Seed und Aufnahmenummer ab.
  const sc = p.strength ?? m.config.strength;
  const params = paramsForVisit(m, p, sc);
  const visitAt = m.visitNo;
  const out = [];
  let guard = 0;
  while (!m.finished && m.visitNo === visitAt) {
    if (limit !== null && m.log.length >= limit) break;
    if (guard++ > 3) throw new Error('Aufnahme ohne Ende (interner Fehler)');
    const rngBefore = m.rng.state;
    const aim = chooseAim(
      { remaining: p.remaining, opened: p.opened, start: m.config.start, end: m.config.end },
      3 - m.visitDarts,
      params,
      rng,
    );
    const thrown = throwAt(aim, params, rng);
    out.push(throwDart(m, thrown, aim, { rngBefore }));
  }
  return out;
}

// Spielt ein Match zu Ende, in dem alle Spieler Computer sind. maxDarts begrenzt die Darts insgesamt.
// Rückgabe: true bei Ende, false bei Abbruch durch die Dartgrenze.
export function playBotMatch(m, maxDarts = 5000) {
  if (!Number.isInteger(maxDarts) || maxDarts < 1) throw new RangeError('maxDarts muss eine positive ganze Zahl sein');
  while (!m.finished) {
    if (m.log.length >= maxDarts) return false;
    playBotVisit(m, undefined, maxDarts);
  }
  return true;
}
