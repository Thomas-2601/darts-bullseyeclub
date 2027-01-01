// Turniere, Ligen, Teams (AP 07), reine Logik.
// Turniere: K.o. (Einfach), Jeder gegen jeden, Gruppenphase mit K.o.-Runde. 4–64 Spieler für K.o., 2–8 für Ligen.
// Ligen: Ergebnisse werden mit first-to-Regel geprüft, Tabelle mit Punkten, Legdifferenz, Direktvergleich, Handicap.
// Keine Zufallszahlen: Auslosung über Setzliste oder eine übergebene Reihenfolge. Damit ist jeder Plan nachvollziehbar.
import { isInt } from './validate.js';

// ---------- Hilfen ----------
function assertNames(players, min, max) {
  if (!Array.isArray(players) || players.length < min || players.length > max) {
    throw new RangeError(`${min} bis ${max} Teilnehmer`);
  }
  const names = players.map((p) => (typeof p === 'string' ? p : p?.name));
  if (names.some((n) => typeof n !== 'string' || n.trim() === '' || n.length > 40)) throw new RangeError('Name: Text 1–40 Zeichen');
  if (new Set(names).size !== names.length) throw new RangeError('Namen müssen eindeutig sein');
  return names;
}

// ---------- K.o.-Baum ----------
export function bracketSize(n) {
  let s = 1;
  while (s < n) s *= 2;
  return s;
}

// Standard-Setzreihenfolge: 1 gegen letzten, 2 gegen vorletzten usw. Liefert Startplätze 1..size.
export function seedOrder(size) {
  if (!isInt(size, 2, 128) || (size & (size - 1)) !== 0) throw new RangeError('Größe muss eine Zweierpotenz sein');
  let order = [1];
  while (order.length < size) {
    const n = order.length * 2;
    order = order.flatMap((s) => [s, n + 1 - s]);
  }
  return order;
}

// K.o.-Baum für 4–64 Teilnehmer. Setzliste = Reihenfolge der Namen (1. ist gesetzt).
// Freilose gehen an die besten Setzplätze. Ein Freilos gilt sofort als Sieg.
export function createKnockout(players) {
  const names = assertNames(players, 4, 64);
  const size = bracketSize(names.length);
  const slots = seedOrder(size).map((s) => (s <= names.length ? names[s - 1] : null));
  const rounds = [];
  let current = slots;
  let roundNo = 1;
  const matchesFirst = [];
  for (let i = 0; i < size; i += 2) {
    const a = current[i], b = current[i + 1];
    const m = { id: `R${roundNo}-M${i / 2 + 1}`, a, b, winner: null, bye: a === null || b === null };
    if (m.bye) m.winner = a ?? b;
    matchesFirst.push(m);
  }
  rounds.push(matchesFirst);
  let count = matchesFirst.length;
  while (count > 1) {
    roundNo++;
    const r = [];
    for (let i = 0; i < count; i += 2) r.push({ id: `R${roundNo}-M${i / 2 + 1}`, a: null, b: null, winner: null, bye: false });
    rounds.push(r);
    count = r.length;
  }
  // Freilos-Sieger in die nächste Runde tragen
  return advanceByes({ type: 'knockout', rounds, size });
}

function advanceByes(t) {
  for (let r = 0; r < t.rounds.length - 1; r++) {
    t.rounds[r].forEach((m, i) => {
      if (m.winner !== null) {
        const next = t.rounds[r + 1][Math.floor(i / 2)];
        if (i % 2 === 0) next.a = m.winner; else next.b = m.winner;
      }
    });
  }
  return t;
}

// Ergebnis eintragen. Nur ein offenes Spiel mit zwei Teilnehmern, Sieger ist einer davon.
export function recordKnockoutResult(t, matchId, winner) {
  for (let r = 0; r < t.rounds.length; r++) {
    const i = t.rounds[r].findIndex((m) => m.id === matchId);
    if (i < 0) continue;
    const m = t.rounds[r][i];
    if (m.bye) throw new Error('Freilos hat kein Ergebnis');
    if (m.winner !== null) throw new Error('Spiel ist bereits entschieden');
    if (m.a === null || m.b === null) throw new Error('Spiel noch nicht besetzt');
    if (winner !== m.a && winner !== m.b) throw new Error('Sieger ist nicht Teilnehmer dieses Spiels');
    m.winner = winner;
    if (r < t.rounds.length - 1) {
      const next = t.rounds[r + 1][Math.floor(i / 2)];
      if (i % 2 === 0) next.a = winner; else next.b = winner;
      advanceByes(t);
    } else {
      t.champion = winner;
    }
    return t;
  }
  throw new Error(`Spiel ${matchId} nicht gefunden`);
}

// ---------- Jeder gegen jeden (Kreisverfahren) ----------
// n Teilnehmer, n gerade gemacht mit Freilos. Liefert Spieltage mit Paarungen [a, b] (Freilos = null).
export function roundRobinFixtures(players) {
  const names = assertNames(players, 2, 8);
  const list = names.length % 2 === 0 ? [...names] : [...names, null];
  const n = list.length;
  const days = [];
  const arr = [...list];
  for (let day = 0; day < n - 1; day++) {
    const pairs = [];
    for (let i = 0; i < n / 2; i++) {
      const a = arr[i], b = arr[n - 1 - i];
      if (a !== null && b !== null) pairs.push([a, b]);
    }
    days.push(pairs);
    const last = arr.pop();
    arr.splice(1, 0, last);
  }
  return days;
}

// ---------- Gruppenphase mit anschließender K.o.-Runde ----------
// Verteilung im Schlangenverfahren, damit Gruppen gleich stark sind (nach Setzliste).
export function createGroups(players, groupCount) {
  const names = assertNames(players, 4, 64);
  if (!isInt(groupCount, 2, 16)) throw new RangeError('2 bis 16 Gruppen');
  if (names.length < groupCount * 2) throw new RangeError('Jede Gruppe braucht mindestens zwei Teilnehmer');
  const groups = Array.from({ length: groupCount }, (_, i) => ({ name: `Gruppe ${String.fromCharCode(65 + i)}`, players: [] }));
  names.forEach((n, i) => {
    const round = Math.floor(i / groupCount);
    const pos = i % groupCount;
    const g = round % 2 === 0 ? pos : groupCount - 1 - pos;
    groups[g].players.push(n);
  });
  return groups.map((g) => ({ ...g, fixtures: roundRobinFixtures(g.players) }));
}

// Qualifikation: die besten k aus jeder Gruppe (Tabelle nach table()). Ergibt die K.o.-Setzliste:
// Gruppensieger zuerst (nach Gruppen-Reihenfolge), dann die Zweiten usw., damit Gruppensieger nicht früh aufeinandertreffen.
export function qualifiers(groupTables, perGroup) {
  if (!isInt(perGroup, 1, 8)) throw new RangeError('1 bis 8 pro Gruppe');
  const out = [];
  for (let place = 0; place < perGroup; place++) {
    for (const t of groupTables) {
      if (t.length <= place) throw new RangeError('Gruppe hat zu wenige Teilnehmer für diese Qualifikation');
      out.push(t[place].name);
    }
  }
  return out;
}

// ---------- Ligen und Tabellen ----------
// Ergebnis: { a, b, legsA, legsB, legsToWin }. Gewinner erreicht legsToWin, der andere weniger.
export function validateLegResult({ a, b, legsA, legsB, legsToWin }) {
  if (a === b) throw new RangeError('Spieler müssen verschieden sein');
  if (!isInt(legsToWin, 1, 30)) throw new RangeError('legsToWin 1–30');
  for (const v of [legsA, legsB]) if (!isInt(v, 0, 60)) throw new RangeError('Legs 0–60');
  const winA = legsA === legsToWin && legsB < legsToWin;
  const winB = legsB === legsToWin && legsA < legsToWin;
  if (!winA && !winB) throw new RangeError(`Ergebnis ${legsA}:${legsB} ist bei first-to ${legsToWin} nicht gültig`);
  return { a, b, legsA, legsB, winner: winA ? a : b, loser: winA ? b : a };
}

// tabelle: Punkte 2 je Sieg, 1 je Unentschieden (bei first-to nicht möglich, bleibt für Ligen mit Matchtyp Legs), Handicap in Punkten.
export function table(results, { pointsWin = 2, pointsDraw = 1, handicap = {} } = {}) {
  const rows = new Map();
  const row = (n) => {
    if (!rows.has(n)) rows.set(n, { name: n, played: 0, won: 0, drawn: 0, lost: 0, legsFor: 0, legsAgainst: 0, legDiff: 0, points: 0 });
    return rows.get(n);
  };
  for (const r of results) {
    const A = row(r.a), B = row(r.b);
    A.played++; B.played++;
    A.legsFor += r.legsA; A.legsAgainst += r.legsB;
    B.legsFor += r.legsB; B.legsAgainst += r.legsA;
    if (r.legsA > r.legsB) { A.won++; B.lost++; A.points += pointsWin; }
    else if (r.legsB > r.legsA) { B.won++; A.lost++; B.points += pointsWin; }
    else { A.drawn++; B.drawn++; A.points += pointsDraw; B.points += pointsDraw; }
  }
  for (const [n, hc] of Object.entries(handicap)) {
    if (!isInt(hc, -20, 20)) throw new RangeError(`Handicap für ${n}: ganze Zahl −20 bis 20`);
    row(n).points += hc;
  }
  for (const r of rows.values()) r.legDiff = r.legsFor - r.legsAgainst;
  return [...rows.values()].sort((x, y) => y.points - x.points || y.legDiff - x.legDiff || y.legsFor - x.legsFor || x.name.localeCompare(y.name));
}

// Direkter Vergleich zweier Spieler.
export function headToHead(results, a, b) {
  const games = results.filter((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a));
  let winsA = 0, winsB = 0, legsA = 0, legsB = 0;
  for (const r of games) {
    const la = r.a === a ? r.legsA : r.legsB;
    const lb = r.a === a ? r.legsB : r.legsA;
    legsA += la; legsB += lb;
    if (la > lb) winsA++; else if (lb > la) winsB++;
  }
  return { games: games.length, winsA, winsB, legsA, legsB };
}

// Ewige Tabelle: Summe mehrerer Saisons (Punkte und Legs addieren sich).
export function eternalTable(seasonTables) {
  const acc = new Map();
  for (const t of seasonTables) {
    for (const r of t) {
      if (!acc.has(r.name)) acc.set(r.name, { name: r.name, seasons: 0, played: 0, won: 0, legsFor: 0, legsAgainst: 0, legDiff: 0, points: 0 });
      const e = acc.get(r.name);
      e.seasons++; e.played += r.played; e.won += r.won; e.legsFor += r.legsFor; e.legsAgainst += r.legsAgainst;
      e.legDiff += r.legDiff; e.points += r.points;
    }
  }
  return [...acc.values()].sort((x, y) => y.points - x.points || y.legDiff - x.legDiff || x.name.localeCompare(y.name));
}

// ---------- Teams und Doppel ----------
// Teams mit fester Größe (1–4). Der Rest bleibt übrig und wird gemeldet, nichts wird stillschweigend verteilt.
export function createTeams(players, size) {
  const names = assertNames(players, 2, 8);
  if (!isInt(size, 1, 4)) throw new RangeError('Teamgröße 1–4');
  if (names.length % size !== 0) throw new RangeError(`${names.length} Spieler lassen sich nicht in Teams zu ${size} teilen`);
  const teams = [];
  for (let i = 0; i < names.length; i += size) teams.push({ name: `Team ${teams.length + 1}`, players: names.slice(i, i + size) });
  return teams;
}

// Wurfreihenfolge im Doppel/Team: die Spieler wechseln sich je Aufnahme ab (Team-Runde).
export function teamThrowOrder(team, visitNo) {
  if (!Array.isArray(team.players) || team.players.length === 0) throw new RangeError('Team ohne Spieler');
  if (!isInt(visitNo, 1, 100000)) throw new RangeError('Aufnahmenummer ab 1');
  return team.players[(visitNo - 1) % team.players.length];
}
