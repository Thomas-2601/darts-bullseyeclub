// Checkout PRO (0.12.0 / RC5-Auftrag AP03). Engine-Modul, unabhängig von DOM, Profil und Datenbank.
// Ausgabe ist eine Empfehlung mit Begründung. Trefferquoten sind HEURISTISCH, nicht gemessen.
//
// Entscheidungen (docs/CHECKOUT-PRO.md):
//   K1  Felder: S1–S20, D1–D20, T1–T20, SB (25), DB (50), Fehlwurf (0).
//   K2  Regeln: 'double' (Finish nur Double), 'straight' (jeder Treffer), 'master' (Double oder Triple).
//   K3  Maximaler Finishrest: double 170, master 180, straight 180 (T20×3 = 180 ist ein Finish, kein Setup).
//   K4  Bust: Rest < 0, oder Rest 0 mit Nicht-Finishwurf, oder Rest 1 bei double/master.
//       Straight: Rest 1 ist kein Bust, weil S1 dann ein legales Finish ist.
//   K5  Wege mit 1–3 Darts. maxDarts 0 liefert eine leere Liste; alles außerhalb 0–3 wird abgelehnt.
//   K6  Setup (Reste über dem Finishmaximum): Mehrdart-Präfix, das den Rest in eine finishbare Zone
//       bringt. Ist der Weg im selben Visit möglich, wird er bevorzugt; sonst ist es ein Plan für den nächsten Visit.
//   K7  Bewertung (heuristisch): wenige Darts zuerst, dann bevorzugtes Doppel, dann Doppel vor Triple vor Single.
import { isInt } from './validate.js';

export const RULES = Object.freeze(['double', 'straight', 'master']);
export const PROFILES = Object.freeze(['beginner', 'pro']);
export const MAX_FINISH = Object.freeze({ double: 170, master: 180, straight: 180 });
export const SETUP_MAX = 350;

function fields() {
  const f = [{ label: 'Fehlwurf', num: 0, mult: 0, points: 0 }];
  for (let n = 1; n <= 20; n++) {
    f.push({ label: `S${n}`, num: n, mult: 1, points: n });
    f.push({ label: `D${n}`, num: n, mult: 2, points: 2 * n });
    f.push({ label: `T${n}`, num: n, mult: 3, points: 3 * n });
  }
  f.push({ label: 'SB', num: 25, mult: 1, points: 25 });
  f.push({ label: 'DB', num: 25, mult: 2, points: 50 });
  return f;
}
const ALL = fields();
const BY_LABEL = new Map(ALL.map((d) => [d.label, d]));
const SCORING = ALL.filter((d) => d.points > 0);

function checkRule(rule) {
  if (!RULES.includes(rule)) throw new RangeError(`Regel unbekannt: ${rule}`);
}

export function isFinisher(d, rule) {
  checkRule(rule);
  if (!d || d.points === 0) return false;
  if (rule === 'straight') return true;
  if (rule === 'double') return d.mult === 2;
  return d.mult === 2 || d.mult === 3;
}

// Neuer Rest nach einem Dart, oder null bei Bust. Siehe K4.
export function afterDart(rem, d, rule) {
  checkRule(rule);
  if (!isInt(rem, 0, 10000)) throw new RangeError('Rest: ganze Zahl ≥ 0');
  if (!d || typeof d.points !== 'number') throw new TypeError('Dart ungültig');
  const next = rem - d.points;
  if (next < 0) return null;
  if (next === 0) return isFinisher(d, rule) ? 0 : null;
  if (next === 1) return rule === 'straight' ? 1 : null;
  return next;
}

// Finishwege mit 1–3 Darts, die exakt auf 0 enden. Jeder Weg ist gegen afterDart geprüft.
const ROUTE_CACHE = new Map();
export function finishRoutes(rem, rule, maxDarts = 3) {
  checkRule(rule);
  if (!isInt(rem, 1, 180)) return [];
  if (!isInt(maxDarts, 0, 3)) throw new RangeError('maxDarts: ganze Zahl 0–3');
  if (maxDarts === 0) return [];
  if (rem > MAX_FINISH[rule]) return [];
  const ck = `${rule}|${rem}|${maxDarts}`;
  if (!ROUTE_CACHE.has(ck)) ROUTE_CACHE.set(ck, computeRoutes(rem, rule, maxDarts));
  return ROUTE_CACHE.get(ck).map((r) => ({ darts: r.darts.slice(), last: r.last }));
}

function computeRoutes(rem, rule, maxDarts) {
  const out = [];
  const path = [];
  const dfs = (r, left) => {
    for (const d of SCORING) {
      const n = afterDart(r, d, rule);
      if (n === null) continue;
      path.push(d.label);
      if (n === 0) out.push({ darts: path.slice(), last: d.label });
      else if (left > 1) dfs(n, left - 1);
      path.pop();
    }
  };
  dfs(rem, maxDarts);
  return out;
}

export function scoreRoute(route, rule, profile = 'pro', preferred = null) {
  const last = BY_LABEL.get(route.last);
  let s = route.darts.length * 10;
  if (last.mult === 2) s += profile === 'beginner' ? 0 : 1;
  if (last.mult === 3) s += 5;
  if (last.num === 25) s += last.mult === 2 ? 2 : 4;
  if (preferred && route.last === preferred) s -= 3;
  if (profile === 'beginner' && last.num > 10 && last.mult === 2) s += 2;
  if (profile === 'beginner' && route.darts.some((l) => BY_LABEL.get(l).mult === 3)) s += 2;
  if (last.mult === 1 && last.num !== 25) s += 1;
  return s;
}

// Bester Finishweg mit 3 Darts für den nächsten Visit; Ergebnis wird gemerkt (Setup-Suche ruft das sehr oft auf).
const NEXT_CACHE = new Map();
function bestNextVisit(rest, rule, profile) {
  const key = `${rule}|${profile}|${rest}`;
  if (!NEXT_CACHE.has(key)) {
    const routes = finishRoutes(rest, rule, 3);
    let best = null;
    for (const r of routes) {
      const sc = scoreRoute(r, rule, profile);
      if (!best || sc < best.score || (sc === best.score && r.darts.join() < best.darts.join())) best = { darts: r.darts, score: sc };
    }
    NEXT_CACHE.set(key, best);
  }
  return NEXT_CACHE.get(key);
}

function validateCommon(remaining, dartsLeft, rule, profile) {
  if (!isInt(remaining, 0, SETUP_MAX)) throw new RangeError(`Rest 0–${SETUP_MAX}`);
  if (!isInt(dartsLeft, 1, 3)) throw new RangeError('Darts 1–3');
  checkRule(rule);
  if (!PROFILES.includes(profile)) throw new RangeError(`Profil unbekannt: ${profile}`);
}

// Empfehlung für den aktuellen Rest mit verbleibenden Darts.
export function recommend({ remaining, dartsLeft, rule = 'double', profile = 'pro', preferred = null } = {}) {
  validateCommon(remaining, dartsLeft, rule, profile);
  if (remaining === 0) return { kind: 'done', reason: 'Leg bereits beendet' };
  if (remaining > MAX_FINISH[rule]) return setup(remaining, dartsLeft, rule, profile);
  const routes = finishRoutes(remaining, rule, dartsLeft);
  if (!routes.length) {
    // Bogey: kein Finish möglich. Mit mehr als einem Dart wird ein Stellweg angeboten, der als Bogey gekennzeichnet bleibt.
    if (dartsLeft >= 2) {
      const st = setup(remaining, dartsLeft, rule, profile);
      if (st.kind === 'setup') return { ...st, bogey: true, reason: `Bogey ${remaining}: ${st.reason}` };
    }
    return { kind: 'none', remaining, rule, reason: `Kein Finish in ${dartsLeft} Darts (${rule})`, bogey: true };
  }
  routes.sort((a, b) => scoreRoute(a, rule, profile, preferred) - scoreRoute(b, rule, profile, preferred) || a.darts.join().localeCompare(b.darts.join()));
  const best = routes[0];
  return { kind: 'finish', remaining, rule, route: best.darts, reason: `${best.darts.join(' ')} beendet das Leg (${rule})`, alternatives: routes.slice(1, 4).map((r) => r.darts) };
}

// Setup: Präfixe mit 1 bis dartsLeft Darts. Präfix mit k < dartsLeft Darts lässt Rest, der im selben Visit fertig wird.
// Präfix mit allen Darts ist ein Plan für den nächsten Visit (dort volle 3 Darts).
const SETUP_CACHE = new Map();
function setup(remaining, dartsLeft, rule, profile) {
  const key = `${rule}|${profile}|${dartsLeft}|${remaining}`;
  if (!SETUP_CACHE.has(key)) SETUP_CACHE.set(key, computeSetup(remaining, dartsLeft, rule, profile));
  const hit = SETUP_CACHE.get(key);
  return Array.isArray(hit.setup) ? { ...hit, setup: [...hit.setup] } : { ...hit };
}

function computeSetup(remaining, dartsLeft, rule, profile) {
  const candidates = [];
  const walk = (rest, prefix, k) => {
    // Schnitt: Mit den verbleibenden Darts (max. 60 je Dart) ist ein Rest über dem Finishmaximum nicht mehr erreichbar.
    if (rest > MAX_FINISH[rule] + 60 * (dartsLeft - k)) return;
    if (k > 0) {
      const finishLeft = dartsLeft - k;
      if (finishLeft >= 1) {
        for (const r of finishRoutes(rest, rule, finishLeft)) candidates.push({ setup: prefix.slice(), left: rest, route: r.darts, nextVisit: false, score: scoreRoute(r, rule, profile) });
      } else if (rest >= 2 && rest <= MAX_FINISH[rule]) {
        const best = bestNextVisit(rest, rule, profile);
        if (best) candidates.push({ setup: prefix.slice(), left: rest, route: best.darts, nextVisit: true, score: best.score });
      }
    }
    if (k === dartsLeft) return;
    for (const d of SCORING) {
      const n = afterDart(rest, d, rule);
      if (n === null || n === 0) continue;
      if (n > SETUP_MAX) continue;
      prefix.push(d.label);
      walk(n, prefix, k + 1);
      prefix.pop();
    }
  };
  walk(remaining, [], 0);
  if (!candidates.length) return { kind: 'none', remaining, rule, reason: `Kein Setup in ${dartsLeft} Darts (${rule})` };
  // Bevorzugt: Finish im selben Visit, dann wenige Setup-Darts, dann bessere Route, dann Doppel 20 bei Setup.
  candidates.sort((a, b) => Number(a.nextVisit) - Number(b.nextVisit)
    || a.setup.length - b.setup.length
    || (a.score ?? 0) - (b.score ?? 0)
    || a.setup.join().localeCompare(b.setup.join()));
  const best = candidates[0];
  const text = best.nextVisit
    ? `${best.setup.join(' ')} führt auf ${best.left}; im nächsten Visit (3 Darts) ${finishRoutes(best.left, rule, 3)[0].darts.join(' ')}`
    : `${best.setup.join(' ')} führt auf ${best.left}; danach ${best.route.join(' ')}`;
  return { kind: 'setup', remaining, rule, setup: best.setup, left: best.left, route: best.route, nextVisit: best.nextVisit, reason: text };
}

export const BOGEYS_DOUBLE_3 = Object.freeze([159, 162, 163, 165, 166, 168, 169]);

// 0.15.0 AP03: Fehlwurf-Alternativen. Für einen geplanten Dart werden die realistischen Ausgänge durchgerechnet
// (Treffer, Nachbarfeld auf der Scheibe, Single/Double/Triple desselben Feldes, Fehlwurf) und der Restweg je Ausgang neu berechnet.
// Die Wahrscheinlichkeiten sind NICHT gemessen; die Reihenfolge ist heuristisch (Treffer zuerst, dann Nachbarn, dann Fehlwurf).
export const BOARD_ORDER = Object.freeze([20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]);

function neighbourNums(num) {
  const i = BOARD_ORDER.indexOf(num);
  return [BOARD_ORDER[(i + 19) % 20], BOARD_ORDER[(i + 1) % 20]];
}

function labelFor(num, mult) {
  return mult === 1 ? `S${num}` : mult === 2 ? `D${num}` : `T${num}`;
}

export function missOutcomes(planned) {
  if (!planned || typeof planned.label !== 'string' || !BY_LABEL.has(planned.label)) throw new TypeError('Geplanter Dart ungültig');
  const p = BY_LABEL.get(planned.label);
  if (p.points === 0 || p.num === 25) {
    return [{ outcome: 'planned', label: p.label, kind: 'treffer' }, { outcome: 'miss', label: 'Fehlwurf', kind: 'fehlwurf' }];
  }
  const out = [{ outcome: 'planned', label: p.label, kind: 'treffer' }];
  const seen = new Set([p.label]);
  const add = (label, kind) => { if (!seen.has(label)) { seen.add(label); out.push({ outcome: kind, label, kind }); } };
  // Gleiches Feld, andere Ringe
  if (p.mult !== 1) add(labelFor(p.num, 1), 'single');
  if (p.mult !== 2) add(labelFor(p.num, 2), 'double');
  if (p.mult !== 3) add(labelFor(p.num, 3), 'triple');
  // Nachbarfelder auf der Scheibe (gleicher Ring)
  for (const n of neighbourNums(p.num)) add(labelFor(n, p.mult), 'nachbar');
  out.push({ outcome: 'miss', label: 'Fehlwurf', kind: 'fehlwurf' });
  return out;
}

// Für jeden Ausgang den Restweg neu berechnen. Liefert nur Ausgänge mit gültigem Rest (Bust bleibt sichtbar).
export function missAlternatives({ remaining, dartsLeft, planned, rule = 'double', profile = 'pro' }) {
  validateCommon(remaining, dartsLeft, rule, profile);
  if (!isInt(dartsLeft, 1, 3)) throw new RangeError('Darts 1–3');
  const p = BY_LABEL.get(planned?.label);
  if (!p) throw new TypeError('Geplanter Dart ungültig');
  return missOutcomes(planned).map((o) => {
    const d = o.label === 'Fehlwurf' ? { label: 'Fehlwurf', num: 0, mult: 0, points: 0 } : BY_LABEL.get(o.label);
    const next = afterDart(remaining, d, rule);
    if (next === null) return { ...o, bust: true, remaining: null, recommendation: { kind: 'bust', reason: `${o.label}: Bust` } };
    if (next === 0) return { ...o, bust: false, remaining: 0, recommendation: { kind: 'done', reason: `${o.label} beendet das Leg` } };
    const rec = dartsLeft - 1 >= 1 ? recommend({ remaining: next, dartsLeft: dartsLeft - 1, rule, profile }) : { kind: 'none', remaining: next, reason: 'Keine Darts mehr im Visit' };
    return { ...o, bust: false, remaining: next, recommendation: rec };
  });
}
