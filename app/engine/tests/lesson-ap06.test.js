import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LEVELS, bogeyNumbers, questionPool, checkAnswer, createSession, answer, progress, examPool, gradeExam, recommendLevel,
} from '../src/engine/lesson.js';
import { outs } from '../src/engine/checkout.js';

test('AP06: Bogey-Zahlen stimmen mit der Engine überein (Double-Out, drei Darts)', () => {
  assert.deepEqual(bogeyNumbers(), [159, 162, 163, 165, 166, 168, 169]);
  for (const r of bogeyNumbers()) assert.equal(outs(r, 'double', 3).length, 0);
});

test('AP06: Niveaus haben passende Fragenbereiche, Bogeys sind als solche markiert', () => {
  const ex = questionPool('anfaenger');
  assert.ok(ex.every((q) => q.rem >= 2 && q.rem <= 40));
  const exp = questionPool('experte');
  const bogeys = exp.filter((q) => q.type === 'bogey');
  assert.deepEqual(bogeys.map((q) => q.rem), [159, 162, 163, 165, 166, 168, 169]);
  assert.equal(bogeys[0].answer, false);
  assert.throws(() => questionPool('profi'), RangeError);
  assert.deepEqual(LEVELS, ['anfaenger', 'fortgeschritten', 'experte']);
});

test('AP06: Checkout-Antwort wird unabhängig von Leerzeichen und Komma gewertet', () => {
  const item = { type: 'checkout', answer: 'T20 D20' };
  assert.equal(checkAnswer(item, 't20 d20'), true);
  assert.equal(checkAnswer(item, 'T20, D20'), true);
  assert.equal(checkAnswer(item, 'T19 D20'), false);
  assert.equal(checkAnswer({ type: 'bogey', answer: false }, false), true);
  assert.equal(checkAnswer({ type: 'bogey', answer: false }, 'nein'), false);
});

test('AP06: Falsche Antworten kommen wieder, zwei richtige in Folge meistern eine Frage', () => {
  let s = createSession('anfaenger', { seed: 3, size: 3 });
  const first = s.queue[0].it;
  s = answer(s, 'falsch');
  assert.equal(s.lastCorrect, false);
  assert.ok(s.queue.some((q) => q.it.id === first.id), 'falsche Frage wieder in der Schlange');
  assert.deepEqual(progress(s).wrongIds, [first.id]);
  // zwei richtige Antworten in Folge auf dieselbe Frage
  s = { ...s, queue: [{ it: first, tries: 0 }, ...s.queue.filter((q) => q.it.id !== first.id)] };
  s = answer(s, first.answer);
  s = { ...s, queue: [{ it: first, tries: 0 }, ...s.queue.filter((q) => q.it.id !== first.id)] };
  s = answer(s, first.answer);
  assert.equal(s.mastery[first.id], 2);
  assert.equal(s.queue.some((q) => q.it.id === first.id), false, 'gemeistert, nicht mehr in der Schlange');
});

test('AP06: Sitzung ist deterministisch für denselben Seed', () => {
  const a = createSession('fortgeschritten', { seed: 42, size: 5 }).queue.map((q) => q.it.id);
  const b = createSession('fortgeschritten', { seed: 42, size: 5 }).queue.map((q) => q.it.id);
  assert.deepEqual(a, b);
});

test('AP06: Prüfung ist fest, besteht ab 80 %, ohne Wiederholung', () => {
  const items = examPool('anfaenger', 10, 7);
  assert.equal(new Set(items.map((i) => i.id)).size, 10);
  const perfect = gradeExam(items, items.map((i) => i.answer));
  assert.equal(perfect.passed, true);
  assert.equal(perfect.score, 1);
  const wrongEight = items.map((i, n) => (n < 2 ? 'x' : i.answer));
  const r = gradeExam(items, wrongEight);
  assert.equal(r.score, 0.8);
  assert.equal(r.passed, true);
  const bad = gradeExam(items, items.map(() => 'x'));
  assert.equal(bad.passed, false);
  assert.throws(() => gradeExam(items, ['x']), RangeError);
});

test('AP06: Niveau steigt erst nach 20 Fragen mit mindestens 80 % Genauigkeit', () => {
  assert.equal(recommendLevel('anfaenger', Array(10).fill(true)).level, 'anfaenger');
  assert.equal(recommendLevel('anfaenger', Array(20).fill(true)).level, 'fortgeschritten');
  const mixed = [...Array(15).fill(true), ...Array(5).fill(false)];
  assert.equal(recommendLevel('anfaenger', mixed).level, 'anfaenger', '75 % reicht nicht');
  assert.equal(recommendLevel('anfaenger', [...Array(16).fill(true), ...Array(4).fill(false)]).level, 'fortgeschritten');
  const low = [...Array(10).fill(true), ...Array(10).fill(false)];
  assert.equal(recommendLevel('anfaenger', low).level, 'anfaenger');
  assert.equal(recommendLevel('experte', Array(20).fill(true)).level, 'experte');
});
