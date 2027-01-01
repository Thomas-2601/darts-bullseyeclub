// Dart-Eingabe (AP 02), reine Logik ohne Oberfläche.
// - Einzelne Darts: throwDart (unverändert).
// - Gesamte Aufnahme: enterVisitTotal liefert nur die Wurfkombinationen, die zur Summe passen.
//   Es wird nichts erfunden: der Spieler wählt eine Kombination oder bestätigt sie. Ohne Wahl wird nichts gespeichert.
// - Schnellwahl: feste Summen 26, 41, 45, 60, 85, 100, 140, 180 (führen über enterVisitTotal).
// - Korrektur vergangener Aufnahmen: correctVisit baut den Stand aus dem Protokoll neu auf und prüft ihn.
//   Nur für Spiele ohne Computer-Gegner. Bei Computer-Spielen wird die Korrektur abgelehnt.
// - Checkout-Versuche: separate Liste, beeinflusst den X01-Spielstand nicht.
import { dart, MISS, allDarts, label } from './board.js';
import { createMatch, throwDart, endVisit, exportMatch, currentPlayer, currentIndex } from './x01.js';
import { isInt, isPlainObject } from './validate.js';
import { playBotVisit } from './bot.js';

export const QUICK_TOTALS = Object.freeze([26, 41, 45, 60, 85, 100, 140, 180]);

// Alle Darts einer Aufnahme: Fehlwurf oder ein Feld. Summen 0–180 über bis zu drei Darts.
const SINGLE_DARTS = Object.freeze([MISS, ...allDarts()]);

function combos3() {
  const out = [];
  for (let a = 0; a < SINGLE_DARTS.length; a++) {
    for (let b = a; b < SINGLE_DARTS.length; b++) {
      for (let c = b; c < SINGLE_DARTS.length; c++) {
        out.push([SINGLE_DARTS[a], SINGLE_DARTS[b], SINGLE_DARTS[c]]);
      }
    }
  }
  return out;
}

let cache = null;
function table() {
  if (cache) return cache;
  const byTotal = new Map();
  for (const c of combos3()) {
    const t = c[0].points + c[1].points + c[2].points;
    if (!byTotal.has(t)) byTotal.set(t, []);
    byTotal.get(t).push(c);
  }
  cache = byTotal;
  return cache;
}

// Summen, die mit drei Darts möglich sind.
export function achievableTotal(total) {
  return isInt(total, 0, 180) && table().has(total);
}

// Alle Wurfkombinationen (sortiert nach Doppel/Triple-Anteil, dann Feldnummer) für eine Summe.
// Fehlwürfe am Ende. Maximal `limit` Vorschläge.
export function visitCombinations(total, limit = 12) {
  if (!achievableTotal(total)) throw new RangeError(`Summe ${total} ist mit drei Darts nicht möglich`);
  const list = table().get(total).map((c) => {
    const sorted = [...c].sort((x, y) => y.points - x.points || y.mult - x.mult || x.num - y.num);
    const misses = sorted.filter((d) => d.num === 0).length;
    const triples = sorted.filter((d) => d.mult === 3).length;
    return { darts: sorted.map((d) => ({ ...d, label: label(d) })), misses, triples };
  });
  list.sort((a, b) => a.misses - b.misses || b.triples - a.triples
    || b.darts.map((d) => d.points).join(',').localeCompare(a.darts.map((d) => d.points).join(',')));
  return list.slice(0, limit).map((e) => e.darts);
}

// Gesamte Aufnahme: prüft Summe und Restzahl, liefert Vorschläge. Speichert nichts.
export function enterVisitTotal(m, total) {
  if (m.finished) throw new Error('Das Spiel ist bereits beendet.');
  if (!achievableTotal(total)) throw new RangeError(`Summe ${total} ist mit drei Darts nicht möglich`);
  const rem = currentPlayer(m).remaining;
  return { total, remaining: rem, options: visitCombinations(total) };
}

// Gewählte Kombination übernehmen. Jeder Dart läuft durch throwDart, Bust und Finish wie bei Einzelwürfen.
export function commitVisit(m, darts, { end = false } = {}) {
  if (!Array.isArray(darts) || darts.length < 1 || darts.length > 3) throw new RangeError('1 bis 3 Darts je Aufnahme');
  const parsed = darts.map((d) => dart(d.num, d.mult));
  for (const d of parsed) {
    if (m.finished) break;
    throwDart(m, d);
    if (m.visitDarts === 0) break; // Aufnahme durch Bust oder Finish geschlossen
  }
  if (end && !m.finished && m.visitDarts > 0) endVisit(m);
  return exportMatch(m).log.length;
}

// Korrektur einer vergangenen Aufnahme eines Menschen (Version 0.8.0: auch in Spielen mit Computer-Gegnern).
// Der Spielverlauf wird von Anfang an neu aufgebaut: menschliche Aufnahmen aus dem Protokoll (außer der korrigierten),
// Computer-Aufnahmen werden mit demselben Zufallszustand neu berechnet. Dadurch sind die Computerwürfe nach einer Korrektur
// deterministisch und ein Speicherstand mit korrigierter Aufnahme lässt sich über importMatch wieder verifizieren.
// Computer-Aufnahmen selbst lassen sich nicht korrigieren.
export function correctVisit(m, visitNo, newDarts) {
  if (!isPlainObject(m)) throw new TypeError('Spielstand erwartet');
  if (!m.finished && m.visitDarts > 0) throw new Error('Erst die laufende Aufnahme abschließen oder zurücknehmen.');
  if (!isInt(visitNo, 1, Math.max(1, m.visits.length))) throw new RangeError('Aufnahme existiert nicht');
  if (!Array.isArray(newDarts) || newDarts.length < 1 || newDarts.length > 3) throw new RangeError('1 bis 3 Darts');
  const snap = exportMatch(m);
  const target = snap.visits.find((v) => v.visit === visitNo);
  if (!target) throw new RangeError('Aufnahme existiert nicht');
  if (snap.players[target.player].bot) throw new Error('Computer-Aufnahmen können nicht korrigiert werden.');

  const groups = new Map();
  for (const rec of snap.log) {
    if (!groups.has(rec.visit)) groups.set(rec.visit, []);
    groups.get(rec.visit).push(rec);
  }
  const reason = new Map(snap.visits.map((v) => [v.visit, v.reason]));
  const fresh = createMatch({
    mode: snap.config.mode, start: snap.config.start, end: snap.config.end,
    players: snap.players.map((p) => (p.bot ? { name: p.name, bot: p.bot } : { name: p.name })),
    legs: snap.config.legs, sets: snap.config.sets, starter: snap.config.starter,
    rngState: snap.initRng,
  });
  for (const v of [...groups.keys()].sort((a, b) => a - b)) {
    if (fresh.finished) throw new Error(`Korrektur ungültig: Spiel endet bereits vor Aufnahme ${v}`);
    const recs = groups.get(v);
    const isBot = snap.players[recs[0].player].bot;
    if (isBot) {
      playBotVisit(fresh);
      continue;
    }
    const darts = v === visitNo ? newDarts : recs.map((r) => ({ num: r.hit.num, mult: r.hit.mult, aim: r.aim }));
    const early = v === visitNo ? newDarts.length < 3 : reason.get(v) === 'early';
    // Zuordnung prüfen: die Korrektur darf die Reihenfolge der Spieler nicht verschieben.
    if (currentIndex(fresh) !== recs[0].player) {
      throw new Error(`Korrektur verschiebt die Reihenfolge vor Aufnahme ${v}`);
    }
    for (const d of darts) {
      const aim = d.aim ? { num: d.aim.num, mult: d.aim.mult } : null;
      throwDart(fresh, dart(d.num, d.mult), aim);
      if (fresh.visitDarts === 0) break;
    }
    if (!fresh.finished && fresh.visitDarts > 0 && early) endVisit(fresh);
  }
  return fresh;
}

// Checkout-Versuche: eigener Speicher, unabhängig vom X01-Spielstand.
export function newCheckoutLog() {
  return { version: 1, attempts: [] };
}

export function addCheckoutAttempt(log, { remaining, darts, success }) {
  if (!isInt(remaining, 2, 170)) throw new RangeError('Restzahl 2–170');
  if (!isInt(darts, 1, 3)) throw new RangeError('1 bis 3 Darts');
  if (typeof success !== 'boolean') throw new TypeError('success: true/false');
  if (success && remaining > 170) throw new RangeError('Restzahl zu hoch');
  return { ...log, attempts: [...log.attempts, { remaining, darts, success }] };
}

export function checkoutSummary(log) {
  const n = log.attempts.length;
  const ok = log.attempts.filter((a) => a.success).length;
  return { attempts: n, successes: ok, rate: n ? ok / n : null };
}
