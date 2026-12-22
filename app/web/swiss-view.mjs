// 0.18.0 P5: Schweizer System in der Oberfläche. Nutzt ausschließlich die bestehende Engine engine/src/engine/swiss.js.
import * as SW from '../engine/src/engine/swiss.js';

export function parseNames(text) {
  return String(text ?? '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
}

// Neues Turnier aus Eingaben. Wirft bei ungültigen Eingaben (Engine-Prüfung).
export function newSwissRecord({ name, namesText, rounds = '', seed, id }) {
  const names = parseNames(namesText);
  if (!String(name ?? '').trim()) throw new RangeError('Turniername fehlt');
  const r = rounds === '' || rounds == null ? undefined : Number(rounds);
  const t = SW.createSwiss({ players: names, rounds: r, seed });
  return { id, name: String(name).trim(), createdRound: 0, t };
}

export function nextRound(rec) {
  return { ...rec, t: SW.startNextRound(rec.t) };
}

export function enterResult(rec, { pair, legsA, legsB }) {
  const [a, b] = String(pair).split('|').map(Number);
  return { ...rec, t: SW.recordResult(rec.t, { a, b, legsA: Number(legsA), legsB: Number(legsB) }) };
}

// Offene Paarungen der aktuellen Runde als Auswahl.
export function openPairs(t) {
  return t.matches.filter((m) => m.round === t.round && !m.done).map((m) => ({
    value: m.a + '|' + m.b,
    label: nameOf(t, m.a) + ' – ' + nameOf(t, m.b),
  }));
}

export function nameOf(t, id) {
  return t.players.find((p) => p.id === id)?.name ?? '?';
}

// Tabelle für die Anzeige. Keine erfundenen Werte: nur Zahlen der Engine.
export function standingRows(t) {
  return SW.standingsOf(t).map((r, i) => ({ place: i + 1, name: r.name, points: r.points, wins: r.wins, losses: r.losses, legsWon: r.legsWon, legsLost: r.legsLost }));
}

export function status(t) {
  if (t.round === 0) return { phase: 'ready', text: 'Noch keine Runde gestartet.' };
  const open = t.matches.filter((m) => m.round === t.round && !m.done).length;
  if (t.round >= t.rounds && open === 0) return { phase: 'finished', text: 'Turnier beendet.' };
  if (open > 0) return { phase: 'running', text: 'Runde ' + t.round + ' von ' + t.rounds + ': ' + open + ' Paarung(en) offen.' };
  return { phase: 'between', text: 'Runde ' + t.round + ' abgeschlossen. Nächste Runde möglich.' };
}
