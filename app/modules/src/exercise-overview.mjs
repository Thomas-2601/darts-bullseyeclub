import {field} from './darts.mjs';

// Zielfeld einer Übung, sofern sie ein festes Ziel hat (sonst null: Scoring mit Punkten).
export const exerciseTarget = s =>
  s.mode === 'segment' || s.mode === 'bull-practice' ? (s.config?.target ?? null)
  : s.mode === 'd16-marathon' ? 'D16'
  : s.mode === 'd20-marathon' ? 'D20'
  : null;

const pointsOf = hit => {
  try { return field(hit).points; } catch { return 0; }
};

// Je Einheit: Darts und Wertung (Treffer auf das Ziel, oder Punkte bei Scoring).
const measure = (s, target) => {
  const events = s.events ?? [];
  if (target) return {n: events.length, v: events.filter(e => e.hit === target).length};
  return {n: events.length, v: events.reduce((x, e) => x + pointsOf(e.hit), 0)};
};

// Quote in Prozent (Ziel) bzw. Punkte je 3 Darts (Scoring). null ohne Darts.
const rateOf = (list, target) => {
  const n = list.reduce((x, s) => x + measure(s, target).n, 0);
  const v = list.reduce((x, s) => x + measure(s, target).v, 0);
  if (!n) return null;
  return target ? 100 * v / n : 3 * v / n;
};

// Trend: letzte 3 Einheiten gegen die 3 davor. Erst ab 6 Einheiten sinnvoll.
const trendOf = (list, target) => {
  if (list.length < 6) return null;
  const last = rateOf(list.slice(-3), target), prev = rateOf(list.slice(-6, -3), target);
  if (last == null || prev == null) return null;
  const delta = last - prev;
  return {delta, direction: delta >= 1 ? 'up' : delta <= -1 ? 'down' : 'flat'};
};

// Übersicht je Übung für einen Spieler. Nur abgeschlossene Einheiten mit Würfen zählen.
export function exerciseOverview(records, {playerId} = {}) {
  if (typeof playerId !== 'string' || !playerId) throw new TypeError('playerId erforderlich');
  const done = (records ?? [])
    .filter(r => r.playerId === playerId && r.endedAt != null && (r.events?.length ?? 0) > 0)
    .sort((a, b) => Date.parse(a.endedAt) - Date.parse(b.endedAt) || String(a.id).localeCompare(String(b.id)));
  const groups = new Map();
  for (const s of done) {
    const target = exerciseTarget(s);
    const key = s.mode + '|' + (target ?? '');
    if (!groups.has(key)) groups.set(key, {mode: s.mode, target, list: []});
    groups.get(key).list.push(s);
  }
  return [...groups.values()].map(g => {
    const darts = g.list.reduce((x, s) => x + (s.events?.length ?? 0), 0);
    const hits = g.target ? g.list.reduce((x, s) => x + measure(s, g.target).v, 0) : null;
    return {
      mode: g.mode,
      target: g.target,
      sessions: g.list.length,
      darts,
      hits,
      rate: rateOf(g.list, g.target),
      trend: trendOf(g.list, g.target),
    };
  });
}
