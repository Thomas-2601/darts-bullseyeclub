// Doppel-K.o.-Turnier (AP 02): Gewinnerbaum, Verliererbaum, Grand Final mit optionalem Reset.
// 4 bis 64 Teilnehmer. Freilose über Setzliste. Auslosung deterministisch über Seed (oder feste Reihenfolge).
// Ein Spieler scheidet mit der zweiten Niederlage aus. Platzierungen werden aus dem Verlauf berechnet.
// Der Speicherstand enthält Eingaben und den berechneten Stand; der Import rechnet alles neu und vergleicht.
import { createRng, nextRandom } from './rng.js';
import { bracketSize, seedOrder } from './competition.js';
import { isInt, isPlainObject } from './validate.js';

export const DOUBLE_ELIM_FORMAT = 'darts-double-elim';
export const DOUBLE_ELIM_VERSION = 1;

function checkPlayers(players) {
  if (!Array.isArray(players) || players.length < 4 || players.length > 64) throw new RangeError('4 bis 64 Teilnehmer');
  const names = players.map((p) => {
    if (typeof p !== 'string' || p.trim() === '' || p.length > 40) throw new RangeError('Name: 1–40 Zeichen');
    return p.trim();
  });
  if (new Set(names).size !== names.length) throw new RangeError('Namen müssen eindeutig sein');
  return names;
}

// Auslosung: Fisher-Yates mit dem Seed. Ergebnis ist die Setzreihenfolge (Position 1 = Setzplatz 1).
export function drawOrder(players, seed) {
  const names = checkPlayers(players);
  if (!isInt(seed, 0, 2 ** 32 - 1)) throw new RangeError('seed: 0–2^32-1');
  const rng = createRng(seed);
  const a = [...names];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(nextRandom(rng) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Quellen: {seed: Setzplatz} | {win: matchId} | {lose: matchId} | {same: matchId, side:'a'|'b'} | null (Freilos)
function buildStructure(order) {
  const n = order.length;
  const N = bracketSize(n);
  const R = Math.log2(N);
  const slots = seedOrder(N);
  const matches = new Map();
  const add = (m) => { matches.set(m.id, m); return m; };
  const wb = [];
  // Gewinnerbaum
  for (let r = 1; r <= R; r++) {
    const count = N / 2 ** r;
    const round = [];
    for (let i = 0; i < count; i++) {
      const id = `W${r}-${i + 1}`;
      let a = null, b = null;
      if (r === 1) {
        const sa = slots[2 * i], sb = slots[2 * i + 1];
        a = sa <= n ? { seed: sa } : null;
        b = sb <= n ? { seed: sb } : null;
      } else {
        a = { win: wb[r - 2][2 * i].id };
        b = { win: wb[r - 2][2 * i + 1].id };
      }
      round.push(add({ id, bracket: 'W', round: r, a, b }));
    }
    wb.push(round);
  }
  // Verliererbaum: 2(R-1) Runden
  const lb = [];
  if (R >= 2) {
    // Runde 1: Verlierer der ersten Gewinnerrunde paarweise
    const r1 = [];
    for (let i = 0; i < N / 4; i++) {
      r1.push(add({ id: `L1-${i + 1}`, bracket: 'L', round: 1, a: { lose: wb[0][2 * i].id }, b: { lose: wb[0][2 * i + 1].id } }));
    }
    lb.push(r1);
    for (let t = 1; t <= R - 1; t++) {
      // gerade Runde 2t: Gewinner der vorigen Verliererrunde gegen Verlierer der Gewinnerrunde t+1 (umgekehrte Reihenfolge)
      const prev = lb[lb.length - 1];
      const drop = wb[t];
      const rE = [];
      const cnt = drop.length;
      for (let i = 0; i < cnt; i++) {
        const id = `L${2 * t}-${i + 1}`;
        rE.push(add({ id, bracket: 'L', round: 2 * t, a: { win: prev[i].id }, b: { lose: drop[cnt - 1 - i].id } }));
      }
      lb.push(rE);
      if (t < R - 1) {
        // ungerade Runde 2t+1: Gewinner paarweise
        const prev2 = rE;
        const rO = [];
        for (let i = 0; i < prev2.length / 2; i++) {
          rO.push(add({ id: `L${2 * t + 1}-${i + 1}`, bracket: 'L', round: 2 * t + 1, a: { win: prev2[2 * i].id }, b: { win: prev2[2 * i + 1].id } }));
        }
        lb.push(rO);
      }
    }
  }
  const champW = wb[R - 1][0];
  const champL = lb.length ? lb[lb.length - 1][0] : null;
  const gf1 = add({ id: 'GF1', bracket: 'GF', round: 1, a: { win: champW.id }, b: champL ? { win: champL.id } : null });
  const gf2 = add({ id: 'GF2', bracket: 'GF', round: 2, a: { same: 'GF1', side: 'a' }, b: { same: 'GF1', side: 'b' } });
  return { matches, order: [...order], wb, lb, gf1, gf2, R, N };
}

// Ein Spiel hat fertige Teilnehmer, wenn beide Quellen bekannt sind (Name oder Freilos).
function sourceValue(state, src) {
  if (src === null) return { known: true, name: null };
  if ('seed' in src) return { known: true, name: state.order[src.seed - 1] ?? null };
  if ('win' in src || 'lose' in src) {
    const m = state.matches.get(src.win ?? src.lose);
    if (m.void) return { known: true, name: null }; // leeres Spiel ohne Teilnehmer gibt niemanden weiter
    if (!m.done) return { known: false };
    const name = 'win' in src ? m.winner : m.loser;
    return { known: true, name };
  }
  if ('same' in src) {
    const m = state.matches.get(src.same);
    if (!m.done && !m.void) return { known: false };
    return { known: true, name: m[src.side === 'a' ? 'aName' : 'bName'] ?? null };
  }
  throw new Error('unbekannte Quelle');
}

// Zustand neu berechnen: Teilnehmer, Freilose, leere Spiele und Grand Final (Reset nur, wenn der Verlierer-Champion gewinnt).
function propagate(state) {
  let changed = true;
  while (changed) {
    changed = false;
    for (const m of state.matches.values()) {
      if (m.resolved) continue;
      const a = m.a === null ? { known: true, name: null } : sourceValue(state, m.a);
      const b = m.b === null ? { known: true, name: null } : sourceValue(state, m.b);
      if (!a.known || !b.known) continue;
      if (m.id === 'GF2') {
        const gf1 = state.matches.get('GF1');
        if (!gf1.done) continue;
        const resetNeeded = state.gfReset && gf1.winner === gf1.bName;
        if (!resetNeeded) { m.skipped = true; m.resolved = true; m.void = true; changed = true; continue; }
      }
      m.aName = a.name;
      m.bName = b.name;
      m.resolved = true;
      changed = true;
      if (a.name === null && b.name === null) { m.void = true; m.done = false; continue; }
      if (a.name === null || b.name === null) {
        m.winner = a.name ?? b.name;
        m.loser = null;
        m.bye = true;
        m.done = true;
      }
    }
  }
}

// C091-02: strenge Teilnehmerprüfung. Entweder seed (Auslosung aus players) oder order (feste Setzliste),
// nicht beides. order muss dieselben Teilnehmer wie players enthalten, jeweils eindeutig.
export function createDoubleElim({ players, seed, order, gfReset = true } = {}) {
  if (typeof gfReset !== 'boolean') throw new TypeError('gfReset: true/false');
  if (seed !== undefined && order !== undefined) throw new RangeError('seed und order gleichzeitig nicht erlaubt');
  let roster = null;
  if (players !== undefined) roster = checkPlayers(players);
  let ord;
  if (order !== undefined) {
    ord = checkPlayers(order);
    if (roster !== null && [...roster].sort().join('\u0001') !== [...ord].sort().join('\u0001')) {
      throw new RangeError('order enthält nicht genau die Teilnehmer aus players');
    }
  } else if (seed !== undefined) {
    if (roster === null) throw new RangeError('seed braucht players');
    ord = drawOrder(roster, seed);
  } else {
    if (roster === null) throw new RangeError('players oder order angeben');
    ord = roster;
  }
  const s = buildStructure(ord);
  const state = {
    format: DOUBLE_ELIM_FORMAT, version: DOUBLE_ELIM_VERSION,
    config: { players: roster ?? ord, order: ord, gfReset, seed: seed ?? null },
    order: ord, gfReset,
    matches: s.matches, results: [], eliminated: [], champion: null, runnerUp: null, finished: false,
  };
  propagate(state);
  return state;
}

// Ergebnis eintragen. Nur ein fertiges Spiel mit zwei Teilnehmern, Sieger ist einer davon.
export function recordDoubleElimResult(state, matchId, winner) {
  const next = structuredClone(state);
  next.matches = new Map(next.matches);
  const m = next.matches.get(matchId);
  if (!m) throw new Error(`Spiel ${matchId} unbekannt`);
  if (!m.resolved || m.bye || m.void) throw new Error('Spiel hat kein Ergebnis zu erwarten');
  if (m.done) throw new Error('Spiel ist bereits entschieden');
  if (m.aName === null || m.bName === null) throw new Error('Spiel noch nicht besetzt');
  if (winner !== m.aName && winner !== m.bName) throw new Error('Sieger ist nicht Teilnehmer dieses Spiels');
  m.winner = winner;
  m.loser = winner === m.aName ? m.bName : m.aName;
  m.done = true;
  next.results = [...next.results, { matchId, winner }];
  propagate(next);
  recomputeStanding(next);
  return next;
}

// Ausscheidung: zweite Niederlage (in Reihenfolge der Ergebnisse). Grand-Final-Spiele zählen nicht zur Ausscheidung.
// Champion: Sieger von GF1, wenn der WB-Champion gewinnt oder kein Reset gespielt wird; sonst Sieger von GF2.
function recomputeStanding(state) {
  const count = new Map();
  const seen = new Set();
  const eliminated = [];
  for (const r of state.results) {
    const m = state.matches.get(r.matchId);
    if (m.bracket === 'GF') continue;
    const c = (count.get(m.loser) ?? 0) + 1;
    count.set(m.loser, c);
    if (c === 2 && !seen.has(m.loser)) { eliminated.push(m.loser); seen.add(m.loser); }
  }
  state.eliminated = eliminated;
  const gf1 = state.matches.get('GF1');
  const gf2 = state.matches.get('GF2');
  let final = null;
  if (gf1.done && (gf1.winner === gf1.aName || !state.gfReset)) final = gf1;
  else if (gf2.done) final = gf2;
  state.finished = final !== null;
  state.champion = final ? final.winner : null;
  state.runnerUp = final ? final.loser : null;
}

// Platzierungen: 1 Sieger, 2 Finalverlierer, danach Ausgeschiedene: zuletzt ausgeschieden = besser.
export function placements(state) {
  if (!state.finished) return null;
  const out = [state.champion, state.runnerUp];
  for (const who of [...state.eliminated].reverse()) if (!out.includes(who)) out.push(who);
  return out.map((name, i) => ({ place: i + 1, name }));
}

// Speicherstand: Eingaben plus berechneter Stand. Import rechnet neu und vergleicht.
export function serializeDoubleElim(state) {
  const { matches, ...rest } = state;
  return { format: DOUBLE_ELIM_FORMAT, version: DOUBLE_ELIM_VERSION, state: { ...rest, matches: [...matches.values()] } };
}

export function importDoubleElim(data) {
  if (!isPlainObject(data) || data.format !== DOUBLE_ELIM_FORMAT) throw new RangeError('Doppel-K.o.-Speicherstand: Format fehlt');
  if (data.version !== DOUBLE_ELIM_VERSION) throw new RangeError(`Version ${data.version} wird nicht unterstützt`);
  const st = data.state;
  if (!isPlainObject(st) || !isPlainObject(st.config)) throw new RangeError('state: Objekt erwartet');
  // Bei Auslosung wird nur seed mit players übergeben (sonst bliebe order offen); die Reihenfolge wird neu gezogen und verglichen.
  const opts = st.config.seed !== null && st.config.seed !== undefined
    ? { players: st.config.players, seed: st.config.seed, gfReset: st.config.gfReset }
    : { players: st.config.players, order: st.config.order, gfReset: st.config.gfReset };
  let rebuilt = createDoubleElim(opts);
  for (const r of st.results ?? []) {
    try {
      rebuilt = recordDoubleElimResult(rebuilt, r.matchId, r.winner);
    } catch (e) {
      throw new RangeError(`Doppel-K.o.-Speicherstand nicht verifiziert: ${e.message}`);
    }
  }
  const ser = serializeDoubleElim(rebuilt).state;
  const a = JSON.stringify(ser);
  const b = JSON.stringify(st);
  if (a !== b) throw new RangeError('Doppel-K.o.-Speicherstand nicht verifiziert: abgeleitete Daten weichen ab');
  return rebuilt;
}
