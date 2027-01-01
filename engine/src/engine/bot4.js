// Computergegner 4 (V2). Versioniert: nur Matches mit config.botVersion === 4 und Spiele mit botModell === 4.
// Die Versionen 1 bis 3 bleiben unverändert und spielen alte Speicherstände weiter exakt nach.
//
// Drei getrennte Schritte je Dart:
//   1. Ziel   : waehle… entscheidet aus dem Spielstand, ohne Zufall und ohne Wissen über kommende Würfe.
//   2. Wurf   : wirf4 legt den Einschlag in Millimetern fest (radiale und seitliche Streuung, Tendenz, Ausreißer).
//   3. Treffer: coordsToDart bestimmt das Feld aus der Boardgeometrie. Gewertet wird allein in der Spiel-Engine.
//
// MODELLANNAHMEN, keine Messdaten echter Spieler:
//   - Streuung je Stil und Stufe (bot4-kalibrierung.js) ist auf die vorhandenen Zielbereiche LEVEL_TARGETS abgestimmt, nicht auf Menschen.
//   - Tagesform einmal je Partie, dazu eine Formkurve, die von Aufnahme zu Aufnahme zusammenhängt. Beide hängen nur
//     vom Startwert der Partie ab, nie vom Spielstand. Keine Aufholhilfe, kein Druckeffekt.
import { BOARD, dart } from './board.js';
import { isFinish } from './checkout.js';
import { coordsToDart } from './dart-input.js';
import { nextRandom, validateRng } from './rng.js';
import { isInt } from './validate.js';
import { KALIBRIERUNG } from './bot4-kalibrierung.js';
import { feineStufe } from './bot4-ziel.js';

export const BOT_VERSION_4 = 4;

// Stile verschieben Stärken, nicht die Spielstärke: Die Streuung je Stil ist auf gleiche Darts je Leg wie „balanced“ abgestimmt.
//   punkte/doppel/bull: Faktor auf die Streuung je Zielart (kleiner = genauer; auf ein Doppel wirft jeder konzentrierter) · form: Tagesform ± · serie: Formkurve ±
//   ausreisser: Anteil weit verzogener Darts · doppelziele: bevorzugte Doppel
export const STILE_4 = Object.freeze({
  balanced:   { punkte: 1,    doppel: 0.88, bull: 1,    form: 0.06, serie: 0.05, ausreisser: 0.015, doppelziele: [20, 16, 8] },
  scorer:     { punkte: 0.92, doppel: 1.06, bull: 1,    form: 0.06, serie: 0.05, ausreisser: 0.015, doppelziele: [20, 10] },
  doubles:    { punkte: 1.07, doppel: 0.72, bull: 0.95, form: 0.06, serie: 0.05, ausreisser: 0.015, doppelziele: [16, 8, 4] },
  consistent: { punkte: 1,    doppel: 0.88, bull: 1,    form: 0.02, serie: 0.015, ausreisser: 0.004, doppelziele: [20, 16, 8] },
  streaky:    { punkte: 1,    doppel: 0.88, bull: 1,    form: 0.15, serie: 0.13, ausreisser: 0.03, doppelziele: [20, 18] },
});
export const RADIAL = 1.12, TENDENZ = 0.18, WEIT = 2.2, KETTE = 0.7, KETTENLAENGE = 6;

function pruefe(stufe, stil) {
  if (!isInt(stufe, 1, 10) && !(Number.isFinite(stufe) && stufe > 1 && stufe < 10)) throw new RangeError('Stufe 1–10'); // Zwischenstufen nur aus bot4-ziel.js
  if (!Object.hasOwn(STILE_4, stil)) throw new RangeError(`unbekannter Spielstil: ${stil}`);
}

// Fester Zufallswert in [0,1) aus ganzen Zahlen. Verbraucht den Generator der Partie nicht.
function streuwert(...teile) {
  let h = 2166136261;
  for (const v of teile) { h = Math.imul(h ^ (v >>> 0), 16777619) >>> 0; h ^= h >>> 13; }
  h = Math.imul(h ^ (h >>> 16), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Tagesform je Computer aus dem Generator der Partie, ein Zug je Computer. Menschen: Typ null, Form 1. */
export function assignForms4(spieler, rng, typen = []) {
  const r = validateRng(rng);
  spieler.forEach((p, i) => {
    if (p.bot == null) { p.type = null; p.form = 1; return; }
    p.type = typen[i] ?? p.type ?? 'balanced'; pruefe(p.bot, p.type);
    p.form = Math.round((1 + STILE_4[p.type].form * (2 * nextRandom(r) - 1)) * 10000) / 10000;
  });
  return { algo: r.algo, state: r.state };
}

/** Formkurve: gewichtetes Mittel über die letzten eigenen Aufnahmen, dadurch hängen gute und schwache Phasen zusammen. */
export function serienform(p, start, index, aufnahme) {
  let s = 0, g = 0;
  for (let k = 0; k < KETTENLAENGE; k++) { const w = KETTE ** k; s += w * (2 * streuwert(start, index, aufnahme - k + 64, 41) - 1); g += w * w; }
  return 1 + STILE_4[p.type].serie * s / Math.sqrt(g);
}

const WINKEL = new Map(BOARD.map((n, i) => [n, i * Math.PI / 10]));
/** Zielpunkt in mm. Single: Mitte des großen Feldes zwischen Triple und Doppel. */
export function zielpunkt(ziel) {
  if (ziel.num === 25) return { x: 0, y: 0, a: 0 };
  const a = WINKEL.get(ziel.num), r = ziel.mult === 3 ? 103 : ziel.mult === 2 ? 166 : 134.5;
  return { x: r * Math.sin(a), y: r * Math.cos(a), a };
}
const stufenstreuung = (stufe, stil) => { const l = KALIBRIERUNG.streuung[stil], i = Math.floor(stufe); return i === stufe ? l[i - 1] : Math.round(1000 * l[i - 1] * (l[i] / l[i - 1]) ** (stufe - i)) / 1000; };
const grundstreuung = (stufe, stil, ziel) => { const s = STILE_4[stil]; return stufenstreuung(stufe, stil) * (ziel.num === 25 ? s.bull : ziel.mult === 2 ? s.doppel : s.punkte); };
// Abweichung (radial, seitlich) in Boardkoordinaten
const einschlag = (z, dr, dt) => { const rund = v => Math.round(v * 10) / 10; return { x: rund(z.x + dr * Math.sin(z.a) + dt * Math.cos(z.a)), y: rund(z.y + dr * Math.cos(z.a) - dt * Math.sin(z.a)) }; };

/** Ein Wurf: genau drei Zufallszahlen. p = {bot,type,form}, lage = {start,index,aufnahme}. Position ist simuliert, nie Messwert. */
export function wirf4(rng, p, ziel, lage) {
  pruefe(p.bot, p.type);
  const r = validateRng(rng), u1 = nextRandom(r), u2 = nextRandom(r), u3 = nextRandom(r), stil = STILE_4[p.type];
  const s = grundstreuung(p.bot, p.type, ziel) / (p.form * serienform(p, lage.start, lage.index, lage.aufnahme)) * (u3 < stil.ausreisser ? WEIT : 1);
  const laenge = Math.sqrt(-2 * Math.log(1 - u1)), w = 2 * Math.PI * u2, neigung = 2 * Math.PI * streuwert(lage.start, lage.index, 97);
  const pos = einschlag(zielpunkt(ziel), s * (RADIAL * laenge * Math.cos(w) + TENDENZ * Math.cos(neigung)), s * (laenge * Math.sin(w) + TENDENZ * Math.sin(neigung)));
  return { dart: coordsToDart(Math.max(-300, Math.min(300, pos.x)), Math.max(-300, Math.min(300, pos.y))), pos, rng: { algo: r.algo, state: r.state } };
}

// ---- Was der Computer über sich selbst weiß: Trefferverteilung je Ziel bei Normalform ----
const STUETZEN = 24;
const quantile = (() => { // Normalverteilung, Mitten gleich wahrscheinlicher Streifen (Bisektion der Verteilungsfunktion)
  const phi = x => { const t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989422804 * Math.exp(-x * x / 2), q = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return x > 0 ? 1 - q : q; };
  return Array.from({ length: STUETZEN }, (_, i) => { let a = -5, b = 5; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (phi(m) < (i + 0.5) / STUETZEN) a = m; else b = m; } return Math.round((a + b) * 5e5) / 1e6; });
})();
const verteilungen = new Map();
/** Liste [{num,mult,points,p}] für ein Ziel. Grundlage aller Entscheidungen. */
export function verteilung(stufe, stil, ziel) {
  const key = stufe + stil + ziel.num + '/' + ziel.mult; let v = verteilungen.get(key); if (v) return v;
  pruefe(stufe, stil);
  const s = grundstreuung(stufe, stil, ziel), z = zielpunkt(ziel), m = new Map();
  for (const a of quantile) for (const b of quantile) { const e = einschlag(z, s * RADIAL * a, s * b), d = Math.abs(e.x) > 300 || Math.abs(e.y) > 300 ? dart(0) : coordsToDart(e.x, e.y), k = d.num * 4 + d.mult, x = m.get(k) ?? { ...d, p: 0 }; x.p += 1 / (STUETZEN * STUETZEN); m.set(k, x); }
  v = [...m.values()]; verteilungen.set(key, v); return v;
}
const erwartung = (stufe, stil, ziel, wert) => verteilung(stufe, stil, ziel).reduce((n, d) => n + d.p * wert(d), 0);
const bestes = (liste, wert) => { let b = null, w = -Infinity; for (const z of liste) { const x = Math.round(wert(z) * 1e6) / 1e6; if (x > w) { w = x; b = z; } } return b; };

// ---- X01 ----
const GRENZE = 190; // darüber zählen nur Punkte
// malus = Gewohnheit in Aufnahmen: Ungewöhnliche Ziele brauchen einen spürbaren Vorteil. Rein rechnerisch würde Stufe 1 fast nur aufs Bull werfen.
const PUNKTZIELE = [[20, 0], [19, 0.03], [18, 0.05], [17, 0.05]].map(([n, malus]) => ({ ...dart(n, 3), malus }));
const ZIELE = [...PUNKTZIELE.map(z => ({ ...z, malus: z.malus / 3 })), { ...dart(25, 2), malus: 0.05 },
  ...[16, 15, 14, 13, 12, 11, 10, 9, 8, 7].map(n => ({ ...dart(n, 3), malus: 0.04 })),
  ...BOARD.map(n => ({ ...dart(n, 1), malus: 0 })), ...BOARD.map(n => ({ ...dart(n, 2), malus: 0.002 }))];
const mal = (z, r) => z.malus + (z.mult === 1 && r > 60 ? 0.04 : 0); // über 60 wirft man aufs Triple
const tabellen = new Map();
/** Nur für die Kalibrierung: verwirft alles, was aus der Streuung berechnet wurde. */
export function leereTabellen() { tabellen.clear(); verteilungen.clear(); }
// V[r]: erwartete weitere Aufnahmen bei Rest r. F[k][r]: Chance, mit k Darts zu checken. Bust wird mit dem Rest vor dem Dart bewertet.
function tabelle(stufe, stil, end) {
  const key = stufe + stil + end; let t = tabellen.get(key); if (t) return t;
  const vert = ZIELE.map(z => verteilung(stufe, stil, z)), lieb = STILE_4[stil].doppelziele, unten = end === 'straight' ? 1 : 2;
  const V = new Float64Array(GRENZE + 1), W = [null, new Float64Array(GRENZE + 1), new Float64Array(GRENZE + 1), new Float64Array(GRENZE + 1)], F = [0, 1, 2, 3].map(() => new Float64Array(GRENZE + 1));
  const bust = (r, d) => { const n = r - d.points; return n < 0 || n === 0 && !isFinish(d, end) || n === 1 && end !== 'straight'; };
  const rest = r => end === 'double' && r % 2 === 0 && lieb.includes(r / 2) ? 0.03 : 0;
  for (let r = unten; r <= GRENZE; r++) {
    for (let k = 1; k <= 3; k++) { let b = 0; for (const v of vert) { let q = 0; for (const d of v) if (!bust(r, d)) q += d.p * (r === d.points ? 1 : F[k - 1][r - d.points]); if (q > b) b = q; } F[k][r] = b; }
    V[r] = r > unten ? V[r - 1] : 20;
    const g = Math.max(1, V[r] / 3), malus = ZIELE.map(z => mal(z, r) * g + (bust(r, z) ? 5 : 0)); // nie absichtlich überwerfen
    for (let lauf = 0; lauf < 60; lauf++) {
      const alt = V[r];
      for (let k = 1; k <= 3; k++) {
        let b = Infinity;
        for (let i = 0; i < ZIELE.length; i++) { let q = malus[i]; for (const d of vert[i]) { if (bust(r, d)) q += d.p * (1 + alt); else { const n = r - d.points; if (n) q += d.p * (k > 1 ? (n === r ? W[k - 1][r] : W[k - 1][n]) : 1 + V[n] - rest(n)); } } if (q < b) b = q; }
        W[k][r] = b;
      }
      V[r] = W[3][r]; if (Math.abs(V[r] - alt) < 1e-5) break;
    }
  }
  t = { wahl: new Map(), V, W, F, vert, bust, rest, jeAufnahme: 3 * erwartung(stufe, stil, ZIELE[0], d => d.points) }; tabellen.set(key, t); return t;
}

/** Ziel im X01. stand = {remaining,opened,start,end}, p = {bot,type}, gegner = kleinster gegnerischer Rest. */
export function waehleX01(stand, darts, p, gegner = null) {
  if (!isInt(darts, 1, 3)) throw new RangeError('darts 1–3');
  pruefe(p.bot, p.type);
  if (!stand.opened) return stand.start === 'double' ? dart(STILE_4[p.type].doppelziele[0], 2) : dart(20, 3);
  const r = stand.remaining, eile = gegner != null && gegner <= 60 ? 1.5 : 0, t = tabelle(p.bot, p.type, stand.end), key = r * 8 + darts * 2 + (eile ? 1 : 0);
  let z = t.wahl.get(key); if (!z) { z = rechneX01(r, darts, p, t, stand.end, eile); t.wahl.set(key, z); }
  return dart(z.num, z.mult);
}
function rechneX01(r, darts, p, t, end, eile) {
  const wert = n => n <= GRENZE ? t.V[n] : t.V[GRENZE] + (n - GRENZE) / t.jeAufnahme;
  if (r > GRENZE) {
    const g = Math.max(1, t.V[GRENZE] / 3), z = bestes(PUNKTZIELE, z => -z.malus * g - erwartung(p.bot, p.type, z, d => darts > 1 ? (r - d.points <= GRENZE ? t.W[darts - 1][r - d.points] : wert(r - d.points)) : 1 + wert(r - d.points)));
    return dart(z.num, z.mult);
  }
  // Steht der Gegner selbst vor dem Finish, zählt die Chance in dieser Aufnahme mehr als die Vorbereitung der nächsten.
  const g = Math.max(1, t.V[r - 1] / 3);
  let b = null, w = Infinity;
  ZIELE.forEach((z, i) => {
    let q = mal(z, r) * g + (t.bust(r, z) ? 5 : 0);
    for (const d of t.vert[i]) { if (t.bust(r, d)) { q += d.p * (1 + t.V[r]); continue; } const n = r - d.points; if (n) q += d.p * ((darts > 1 ? t.W[darts - 1][n] : 1 + t.V[n] - t.rest(n)) - eile * t.F[darts - 1][n]); else q -= d.p * eile; }
    q = Math.round(q * 1e6) / 1e6; if (q < w) { w = q; b = z; }
  });
  return b.num === 25 && (r < 50 || r === 51 && end !== 'straight') ? dart(25, 1) : dart(b.num, b.mult);
}
/** Ziel, wenn nur noch `darts` Darts bleiben und allein das Finish zählt (letzte Aufnahme eines Versuchs). */
export function waehleFinish(rest, darts, p, end = 'double') {
  const t = tabelle(p.bot, p.type, end);
  if (rest <= GRENZE && t.F[darts][rest] > 0) { let b = null, w = -1; ZIELE.forEach((z, i) => { let q = 0; for (const d of t.vert[i]) if (!t.bust(rest, d)) q += d.p * (rest === d.points ? 1 : t.F[darts - 1][rest - d.points]); q = Math.round(q * 1e6) / 1e6; if (q > w) { w = q; b = z; } }); return dart(b.num, b.mult); }
  return waehleX01({ remaining: rest, opened: true, start: 'straight', end }, darts, p);
}

const eigeneAufnahme = (m, i) => m.visits.reduce((n, v) => n + (v.player === i ? 1 : 0), 0);
const kleinsterRest = (m, i) => { const l = m.players.filter(q => q.index !== i).map(q => q.remaining); return l.length ? Math.min(...l) : null; };
/** Ziel und Wurf eines Computerdarts im X01. Gemeinsame Stelle für Spiel und Prüfung beim Import. */
export function dart4(m, spieler) {
  // Feine Zielstärke: gleiche Taktik und gleicher Wurf, nur mit einer Zwischenstufe.
  const p = m.config.strength ? { ...spieler, bot: feineStufe(m.config.strength.target, spieler.type) } : spieler;
  const aim = waehleX01({ remaining: p.remaining, opened: p.opened, start: m.config.start, end: m.config.end }, 3 - m.visitDarts, p, kleinsterRest(m, p.index));
  return { aim, ...wirf4(m.rng, p, aim, { start: m.initRng.state, index: p.index, aufnahme: eigeneAufnahme(m, p.index) }) };
}
export function playBotVisitV4(m, api, limit = null) {
  if (!api.currentPlayer(m).bot) throw new Error('Am Zug ist kein Computer.');
  const visit = m.visitNo, out = [];
  while (!m.finished && m.visitNo === visit && (limit === null || m.log.length < limit)) {
    const rngBefore = m.rng.state, w = dart4(m, api.currentPlayer(m)); m.rng = w.rng;
    out.push(api.throwDart(m, w.dart, w.aim, { rngBefore }));
  }
  return out;
}

// ---- Alle anderen Spiele: jeweils eine eigene Zielwahl nach den Regeln der Variante ----
const doppel = n => dart(n, 2), triple = n => n === 25 ? dart(25, 2) : dart(n, 3), einfach = n => dart(n, 1);
const chance = (p, ziel, trifft) => erwartung(p.bot, p.type, ziel, d => trifft(d) ? 1 : 0);
/** Around the Clock: das aktive Feld. Standard zählt jeder Ring, also dorthin, wo das Feld am sichersten ist. */
export function waehleAtc(s, p, ziel) {
  if (ziel === 25) return dart(25, 2);
  return s.variant === 'double' ? doppel(ziel) : s.variant === 'triple' ? triple(ziel) : bestes([einfach(ziel), triple(ziel)], z => chance(p, z, d => d.num === ziel));
}
const FELDER = [20, 19, 18, 17, 16, 15, 25];
/** Cricket: schließen oder punkten, je Variante. No Score punktet nie, Cut-Throat schützt offene Felder und trifft die Führenden. */
export function waehleCricket(s, i) {
  const p = s.players[i], gegner = s.players.filter((_, j) => j !== i), offen = FELDER.filter(f => p.marks[f] < 3), marke = f => bestes([triple(f), ...(f === 25 ? [] : [einfach(f)])], z => erwartung(p.bot, p.type, z, d => d.num === f ? Math.min(d.mult, p.marks[f] < 3 && s.variant === 'noscore' ? 3 - p.marks[f] : 3) : 0));
  if (s.variant === 'noscore') return marke(offen[0] ?? 25);
  const punktbar = FELDER.filter(f => p.marks[f] >= 3 && gegner.some(g => g.marks[f] < 3)), cut = s.variant === 'cutthroat';
  // Vorsprung: positiv heißt vorn (bei Cut-Throat sind wenige Punkte gut)
  const vorsprung = !gegner.length ? 1 : cut ? Math.min(...gegner.map(g => g.score)) - p.score : p.score - Math.max(...gegner.map(g => g.score));
  if (punktbar.length && (vorsprung < 0 || !offen.length || vorsprung === 0 && offen.length <= 1)) {
    // Bei Cut-Throat zählen Punkte vor allem bei dem, der gerade führt
    const fuehrt = Math.min(...gegner.map(g => g.score)), nutzen = f => cut ? gegner.filter(g => g.marks[f] < 3).reduce((n, g) => n + (g.score === fuehrt ? 3 : 1), 0) * f : f;
    return marke(bestes(punktbar, nutzen));
  }
  if (!offen.length) return marke(25);
  // Bedrohung: Gegner hat das Feld geschlossen und punktet dort gegen mich. Sonst von oben nach unten.
  return marke(bestes(offen, f => (f === 25 ? 12 : f) + (gegner.some(g => g.marks[f] >= 3) ? (vorsprung < 0 || cut ? 6 : 3) : 0) + p.marks[f] * 0.5));
}
/** Killer: erst das eigene Doppel, dann andere Killer mit den meisten Leben, bei Gleichstand reihum. */
export function waehleKiller(s, i) {
  const p = s.players[i]; if (!p.killer) return doppel(p.number);
  const n = s.players.length, l = s.players.map((g, j) => ({ g, j })).filter(x => x.j !== i && x.g.lives > 0);
  const z = bestes(l, x => (x.g.killer ? 100 : 0) + x.g.lives * 10 - ((x.j - i + n) % n) / n);
  return doppel(z ? z.g.number : p.number);
}
/** Punkterunden: Halve It sichert zuerst den Pflichttreffer, Shanghai jagt fehlende Ringe nur, solange es noch reicht. */
export function waehleRunden(s, i, ziel) {
  const p = s.players[i], uebrig = 3 - s.visitDarts;
  if (ziel == null) { const z = bestes(PUNKTZIELE, z => erwartung(p.bot, p.type, z, d => d.points) - z.malus * 30); return dart(z.num, z.mult); }
  if (ziel === 25) return dart(25, 2);
  const wege = [triple(ziel), einfach(ziel), doppel(ziel)];
  if (s.game === 'shanghai') {
    const fehlt = [3, 2, 1].filter(m => !p.visit.flags[m - 1]);
    if (fehlt.length === uebrig && uebrig < 3) return dart(ziel, fehlt[0]);
    return bestes(wege, z => erwartung(p.bot, p.type, z, d => d.num === ziel ? d.points : 0));
  }
  // Ohne Treffer kostet die Aufnahme die halbe Punktzahl: Je weniger Darts bleiben, desto mehr zählt das sichere Feld.
  const strafe = p.visit.hit ? 0 : p.score / 2;
  return bestes(wege, z => { const q = chance(p, z, d => d.num === ziel), sicher = Math.max(...wege.map(w => chance(p, w, d => d.num === ziel))); return erwartung(p.bot, p.type, z, d => d.num === ziel ? d.points : 0) - strafe * (1 - q) * (1 - sicher) ** (uebrig - 1); });
}
/** 170 Shootout: normale X01-Taktik, in der letzten Aufnahme eines Versuchs zählt nur noch das Finish. */
export function waehleShootout(p, imVersuch, inAufnahme) {
  return imVersuch <= 3 ? waehleFinish(p.rem, Math.min(imVersuch, inAufnahme), p) : waehleX01({ remaining: p.rem, opened: true, start: 'straight', end: 'double' }, inAufnahme, p);
}
/** Wurf für die Spielmodi. Eigene Aufnahmen werden aus dem Protokoll gezählt. */
export function wirfModus4(s, p, ziel) {
  const i = s.players.indexOf(p), aufnahme = s.log.reduce((n, d) => n + (d.player === i && d.visitDart === 1 ? 1 : 0), 0) - (s.visitDarts ? 1 : 0);
  return wirf4(s.rng, p, ziel, { start: s.initRng.state, index: i, aufnahme });
}
