// Dart lernen (AP 06), reine Logik. Eigene Datei, ChatGPTs Akademie-Modul bleibt unberührt.
// Fragenpools werden aus der Engine (checkout.js) abgeleitet, nicht von Hand gepflegt.
// Wiederholung: falsch beantwortete Fragen kommen später erneut. Gemeistert ist eine Frage nach zwei richtigen Antworten in Folge.
import { outs, bestRoute, routeLabel } from './checkout.js';
import { createRng, nextRandom } from './rng.js';
import { isInt } from './validate.js';

export const LEVELS = Object.freeze(['anfaenger', 'fortgeschritten', 'experte']);
const REMAINDER_RANGE = { anfaenger: [2, 40], fortgeschritten: [41, 100], experte: [101, 170] };
const EXAM_PASS = 0.8;

// Bogey-Zahlen: Restzahlen, die sich mit drei Darts nicht auschecken lassen (Double-Out). Aus der Engine abgeleitet.
export function bogeyNumbers() {
  const out = [];
  for (let r = 2; r <= 170; r++) if (outs(r, 'double', 3).length === 0) out.push(r);
  return out;
}

// Fragen eines Niveaus. Typen: 'checkout' (bester Weg zu einem Rest), 'bogey' (ja/nein).
export function questionPool(level) {
  if (!LEVELS.includes(level)) throw new RangeError(`Niveau: ${LEVELS.join(', ')}`);
  const [lo, hi] = REMAINDER_RANGE[level];
  const bogey = new Set(bogeyNumbers());
  const items = [];
  for (let r = lo; r <= hi; r++) {
    if (bogey.has(r)) {
      items.push({ id: `bogey-${r}`, type: 'bogey', rem: r, answer: false });
    } else {
      const route = bestRoute(r, 'double', 3);
      items.push({ id: `checkout-${r}`, type: 'checkout', rem: r, answer: routeLabel(route) });
    }
  }
  return items;
}

// Antwort prüfen. Checkout-Antworten werden auf die Dart-Reihenfolge normalisiert, damit "T20 D20" und "T20, D20" gleich zählen.
export function checkAnswer(item, given) {
  if (item.type === 'bogey') return given === true || given === false ? given === item.answer : false;
  const norm = (s) => String(s).toUpperCase().replace(/[\s,]+/g, ' ').trim();
  return norm(given) === norm(item.answer);
}

// Lernsitzung: Warteschlange, falsche Antworten werden wieder eingereiht, Meisterschaft nach zwei richtigen in Folge.
export function createSession(level, { seed = 1, size = 20 } = {}) {
  const pool = questionPool(level);
  const rng = createRng(seed);
  const order = pool.map((it) => ({ it, k: nextRandom(rng) })).sort((a, b) => a.k - b.k).map((x) => x.it);
  const queue = order.slice(0, size).map((it) => ({ it, tries: 0 }));
  return { level, rng: { algo: rng.algo, state: rng.state }, queue, mastery: {}, asked: 0, correct: 0, wrong: [] };
}

// Eine Antwort verarbeiten. Liefert die neue Sitzung und ob die Antwort richtig war.
export function answer(session, given) {
  if (!session.queue.length) throw new Error('Keine Frage mehr in dieser Sitzung.');
  const [head, ...rest] = session.queue;
  const ok = checkAnswer(head.it, given);
  const mastery = { ...session.mastery };
  const prev = mastery[head.it.id] ?? 0;
  mastery[head.it.id] = ok ? prev + 1 : 0;
  const wrong = ok ? session.wrong : [...session.wrong, head.it.id];
  const requeue = !ok || mastery[head.it.id] < 2;
  const queue = requeue ? [...rest, { it: head.it, tries: head.tries + 1 }] : rest;
  return {
    ...session, queue, mastery, wrong,
    asked: session.asked + 1,
    correct: session.correct + (ok ? 1 : 0),
    lastCorrect: ok,
    lastAnswer: head.it.answer,
  };
}

// Fortschritt: Anteil richtiger Antworten und Anzahl gemeisterter Fragen.
export function progress(session) {
  const mastered = Object.values(session.mastery).filter((v) => v >= 2).length;
  return {
    asked: session.asked,
    accuracy: session.asked ? session.correct / session.asked : null,
    mastered,
    open: session.queue.length,
    wrongIds: [...new Set(session.wrong)],
  };
}

// Prüfung: festes Set, bestanden ab 80 %. Keine Wiederholung innerhalb der Prüfung.
export function examPool(level, count = 20, seed = 1) {
  const pool = questionPool(level);
  if (!isInt(count, 1, pool.length)) throw new RangeError(`Anzahl 1–${pool.length}`);
  const rng = createRng(seed);
  return pool.map((it) => ({ it, k: nextRandom(rng) })).sort((a, b) => a.k - b.k).slice(0, count).map((x) => x.it);
}

export function gradeExam(items, givenList) {
  if (givenList.length !== items.length) throw new RangeError('Antwortenzahl stimmt nicht');
  const results = items.map((it, i) => ({ id: it.id, ok: checkAnswer(it, givenList[i]) }));
  const score = results.filter((r) => r.ok).length / items.length;
  return { score, passed: score >= EXAM_PASS, results };
}

// Empfehlung für das nächste Niveau: ab 80 % Genauigkeit über mindestens 20 Fragen.
export function recommendLevel(level, history) {
  const idx = LEVELS.indexOf(level);
  if (idx < 0) throw new RangeError('Niveau unbekannt');
  const recent = history.slice(-20);
  if (recent.length < 20) return { level, reason: 'zu wenige Fragen (mindestens 20)' };
  const acc = recent.filter(Boolean).length / recent.length;
  if (acc >= EXAM_PASS && idx < LEVELS.length - 1) return { level: LEVELS[idx + 1], reason: 'aufsteigen' };
  return { level, reason: 'bleiben' };
}
