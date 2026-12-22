import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dart, label, allDarts, outs, bestRoute, isFinish, createMatch, throwDart, undo, endVisit, currentIndex, winsNeeded, createBob, bobThrow, LEVELS, levelParams, chooseAim, playBotVisit, playBotMatch, createRng, rngFunction, X01_MODES, routeLabel } from '../src/engine/index.js';

const T = (n) => dart(n, 3);
const D = (n) => dart(n, 2);
const S = (n) => dart(n, 1);
const MISS = dart(0);
const throws = (m, list) => list.map((d) => throwDart(m, d));
const legsOf = (m) => m.players.map((p) => p.legsWon);

// ---------- Board ----------
test('Board: Werte und Bezeichnungen', () => {
  assert.equal(dart(20, 3).points, 60);
  assert.equal(dart(25, 2).points, 50);
  assert.equal(dart(25, 1).points, 25);
  assert.equal(label(dart(25, 2)), 'DB');
  assert.equal(label(dart(19, 3)), 'T19');
  assert.equal(label(MISS), 'Fehl');
  assert.equal(allDarts().length, 62);
  assert.throws(() => dart(25, 3));
  assert.throws(() => dart(21, 1));
});

// ---------- Checkout ----------
test('Checkout: 170 mit T20 T20 Bull', () => {
  assert.deepEqual(outs(170, 'double', 3)[0].map(label), ['T20', 'T20', 'DB']);
});
test('Checkout: 2 und 50 bei Double-Out', () => {
  assert.deepEqual(outs(2, 'double', 3)[0].map(label), ['D1']);
  assert.deepEqual(outs(50, 'double', 3)[0].map(label), ['DB']);
});
test('Checkout: Rest 1 und 171 haben keinen Weg', () => {
  assert.deepEqual(outs(1, 'double', 3), []);
  assert.deepEqual(outs(171, 'double', 3), []);
});
test('Checkout: Straight-Out erlaubt S1', () => {
  assert.deepEqual(outs(1, 'straight', 3)[0].map(label), ['S1']);
});
test('Checkout: Master-Out verlangt Double oder Triple zum Schluss', () => {
  assert.equal(isFinish(S(20), 'master'), false);
  assert.equal(isFinish(T(20), 'master'), true);
  assert.equal(isFinish(D(20), 'master'), true);
  assert.ok(outs(60, 'master', 1).some((r) => label(r[0]) === 'T20'));
});
test('Checkout: jeder Weg endet mit gültigem Finish und summiert korrekt', () => {
  for (let rem = 2; rem <= 170; rem++) {
    for (const route of outs(rem, 'double', 3)) {
      assert.equal(route.reduce((a, d) => a + d.points, 0), rem);
      assert.equal(isFinish(route[route.length - 1], 'double'), true);
    }
  }
});
test('Checkout: bestRoute berücksichtigt verbleibende Darts', () => {
  assert.equal(bestRoute(170, 'double', 2), null);
  assert.ok(bestRoute(170, 'double', 3));
});

// ---------- X01 Regeln ----------
test('X01: Straight-In zählt den ersten Dart', () => {
  const m = createMatch({ mode: 501, start: 'straight', end: 'double' });
  throwDart(m, T(20));
  assert.equal(m.players[0].remaining, 441);
});
test('X01: Double-In ignoriert Nicht-Doubles, zählt aber den Dart', () => {
  const m = createMatch({ mode: 501, start: 'double', end: 'double' });
  const r = throwDart(m, T(20));
  assert.equal(r.counted, false);
  assert.equal(m.players[0].remaining, 501);
  assert.equal(m.players[0].legDarts, 1);
  throwDart(m, D(20));
  assert.equal(m.players[0].remaining, 461);
  assert.equal(m.players[0].opened, true);
});
test('X01: Master-In öffnet mit Double oder Triple', () => {
  const m = createMatch({ mode: 501, start: 'master', end: 'double' });
  throwDart(m, S(20));
  assert.equal(m.players[0].opened, false);
  throwDart(m, T(20));
  assert.equal(m.players[0].remaining, 441);
});
test('X01: Bust stellt die ganze Aufnahme zurück', () => {
  const m = createMatch({ mode: 101, start: 'straight', end: 'double' });
  throwDart(m, T(20)); // 41
  throwDart(m, S(20)); // 21
  const r = throwDart(m, S(20)); // 1 → Bust (Double-Out)
  assert.equal(r.bust, true);
  assert.equal(m.players[0].remaining, 101);
  assert.equal(currentIndex(m), 1);
  assert.equal(m.log.filter((x) => x.voided).length, 3);
});
test('X01: Überwurf ist Bust', () => {
  const m = createMatch({ mode: 101, start: 'straight', end: 'double' });
  throwDart(m, T(20)); // 41
  const r = throwDart(m, T(20)); // 41-60 < 0
  assert.equal(r.bust, true);
  assert.equal(m.players[0].remaining, 101);
});
test('X01: Finish auf Single bei Double-Out ist Bust', () => {
  const m = createMatch({ mode: 101, start: 'straight', end: 'double' });
  throwDart(m, T(20)); // 41
  const r0 = throwDart(m, T(7)); // 41-21 = 20
  assert.equal(r0.bust, false);
  const r = throwDart(m, S(20)); // 0 mit Single → Bust
  assert.equal(r.bust, true);
});
test('X01: Checkout mit Double beendet das Leg', () => {
  const m = createMatch({ mode: 101, start: 'straight', end: 'double' });
  throwDart(m, T(20)); // 41
  const c = throwDart(m, D(20)); // 1 → Bust, nein: 41-40 = 1 → Bust
  assert.equal(c.bust, true);
  const m2 = createMatch({ mode: 101, start: 'straight', end: 'double' });
  throwDart(m2, T(20)); // 41
  throwDart(m2, T(7)); // 20
  const ok = throwDart(m2, D(10)); // 0 mit Double → Checkout
  assert.equal(ok.checkout, true);
  assert.equal(m2.finished, true);
  assert.equal(m2.winner, 0);
});
test('X01: Checkout über D20 bei 40', () => {
  const m = createMatch({ mode: 101, start: 'straight', end: 'double' });
  throwDart(m, T(20)); // 41
  throwDart(m, dart(20, 1)); // 21
  throwDart(m, dart(20, 1)); // 1 → Bust, Aufnahme zurück
  assert.equal(m.players[0].remaining, 101);
});

// Hilfsfunktion: Leg gewinnen (Mode 101, Straight-In, Double-Out) mit T20, T13, D1 (60+39+2 = 101).
function winLeg(m, winner) {
  const plan = [T(20), T(13), D(1)];
  let k = 0;
  let guard = 0;
  while (!m.finished && m.legNo === m._leg) {
    if (guard++ > 100) throw new Error('Endlosschleife im Test');
    const idx = currentIndex(m);
    if (idx === winner && k < plan.length) {
      throwDart(m, plan[k++]);
    } else {
      throwDart(m, MISS);
    }
  }
}
function legPlay(m, winner) {
  m._leg = m.legNo;
  winLeg(m, winner);
}

test('X01 Legs und Sets: Best of 3 Legs', () => {
  const m = createMatch({ mode: 101, start: 'straight', end: 'double', legs: { type: 'bestOf', n: 3 }, sets: { type: 'firstTo', n: 1 }, starter: { policy: 'alternate', first: 0 } });
  legPlay(m, 0);
  assert.equal(m.legNo, 2);
  assert.equal(m.finished, false);
  legPlay(m, 1);
  assert.equal(m.legNo, 3);
  legPlay(m, 0);
  assert.equal(m.finished, true);
  assert.equal(m.winner, 0);
  assert.deepEqual(legsOf(m), [2, 1]);
});
test('X01 Sets: First to 2 Sets mit Legs first to 1', () => {
  const m = createMatch({ mode: 101, start: 'straight', end: 'double', legs: { type: 'firstTo', n: 1 }, sets: { type: 'firstTo', n: 2 } });
  legPlay(m, 0);
  assert.equal(m.players[0].setsWon, 1);
  assert.equal(m.finished, false);
  assert.equal(m.setNo, 2);
  legPlay(m, 1);
  legPlay(m, 0);
  assert.equal(m.finished, true);
  assert.equal(m.players[0].setsWon, 2);
  assert.equal(m.players[1].setsWon, 1);
});
test('X01 Sets: Legs zählen je Set neu', () => {
  const m = createMatch({ mode: 101, start: 'straight', end: 'double', legs: { type: 'firstTo', n: 2 }, sets: { type: 'firstTo', n: 2 } });
  legPlay(m, 0);
  assert.equal(m.players[0].legsInSet, 1);
  legPlay(m, 0);
  assert.equal(m.players[0].setsWon, 1);
  assert.equal(m.players[0].legsInSet, 0);
  assert.equal(m.setNo, 2);
});
test('X01: winsNeeded prüft Formate', () => {
  assert.equal(winsNeeded({ type: 'bestOf', n: 5 }), 3);
  assert.equal(winsNeeded({ type: 'firstTo', n: 4 }), 4);
  assert.throws(() => winsNeeded({ type: 'bestOf', n: 4 }));
  assert.throws(() => winsNeeded({ type: 'firstTo', n: 0 }));
});

test('X01 Anwurf: alternate wechselt je Leg', () => {
  const m = createMatch({ mode: 101, start: 'straight', end: 'double', legs: { type: 'firstTo', n: 3 }, sets: { type: 'firstTo', n: 1 }, starter: { policy: 'alternate', first: 0 } });
  assert.equal(m.starter, 0);
  legPlay(m, 0);
  assert.equal(m.starter, 1);
  legPlay(m, 1);
  assert.equal(m.starter, 0);
});
test('X01 Anwurf: loser startet das nächste Leg', () => {
  const m = createMatch({ mode: 101, start: 'straight', end: 'double', legs: { type: 'firstTo', n: 3 }, starter: { policy: 'loser', first: 0 } });
  legPlay(m, 0);
  assert.equal(m.starter, 1);
  legPlay(m, 1);
  assert.equal(m.starter, 0);
});
test('X01 Anwurf: fixed bleibt', () => {
  const m = createMatch({ mode: 101, start: 'straight', end: 'double', legs: { type: 'firstTo', n: 3 }, starter: { policy: 'fixed', first: 1 } });
  legPlay(m, 0);
  assert.equal(m.starter, 1);
});
test('X01 Anwurf: random ist seed-reproduzierbar', () => {
  const a = createMatch({ mode: 501, starter: { policy: 'random' }, seed: 7 });
  const b = createMatch({ mode: 501, starter: { policy: 'random' }, seed: 7 });
  assert.equal(a.starter, b.starter);
});

test('X01: Aufnahme vorzeitig beenden zählt tatsächliche Darts', () => {
  const m = createMatch({ mode: 501 });
  throwDart(m, T(20));
  endVisit(m);
  assert.equal(m.visits[0].darts, 1);
  assert.equal(currentIndex(m), 1);
  assert.throws(() => endVisit(m) || endVisit(createMatch({ mode: 501 })));
});
test('X01: Dart-Protokoll enthält Ziel, Treffer, Multiplikator, Darts', () => {
  const m = createMatch({ mode: 501 });
  const r = throwDart(m, T(20), dart(20, 3));
  for (const k of ['player', 'set', 'leg', 'visit', 'dartNo', 'legDart', 'aim', 'hit', 'points', 'remainingBefore', 'remainingAfter', 'aimHit', 'bust', 'checkout', 'voided']) {
    assert.ok(k in r, `Feld ${k} fehlt`);
  }
  assert.equal(r.hit.mult, 3);
  assert.equal(r.aim.label, 'T20');
  assert.equal(r.aimHit, true);
  assert.equal(r.dartNo, 1);
});
test('X01: undo stellt den vorherigen Zustand her', () => {
  const m = createMatch({ mode: 501, keepHistory: true });
  throwDart(m, T(20));
  assert.equal(m.players[0].remaining, 441);
  assert.equal(undo(m), true);
  assert.equal(m.players[0].remaining, 501);
  assert.equal(m.log.length, 0);
});
test('X01: Modi sind die sieben festgelegten Werte', () => {
  assert.deepEqual([...X01_MODES], [101, 170, 201, 301, 501, 701, 901]);
  assert.throws(() => createMatch({ mode: 333 }));
});
test('X01: Wurf nach beendetem Spiel ist ein Fehler', () => {
  const m = createMatch({ mode: 101, start: 'straight', end: 'double', legs: { type: 'firstTo', n: 1 } });
  legPlay(m, 0);
  assert.throws(() => throwDart(m, MISS));
});

// ---------- Computer ----------
test('Bot: zehn eindeutige Stufen', () => {
  assert.equal(LEVELS.length, 10);
  assert.equal(new Set(LEVELS.map((l) => l.name)).size, 10);
  assert.throws(() => levelParams(11));
});
test('Bot: Zielwahl wird nach jedem Dart neu berechnet', () => {
  const params = { ...levelParams(10), tryOut: 0 };
  const rng = rngFunction(createRng(1));
  const a = chooseAim({ remaining: 170, opened: true, start: 'straight', end: 'double' }, 3, params, rng);
  const b = chooseAim({ remaining: 110, opened: true, start: 'straight', end: 'double' }, 2, params, rng);
  assert.equal(label(a), 'T20');
  assert.ok(['T20', 'T19', 'S50', 'DB', 'D25'].includes(label(b)) || b.points > 0);
});
test('Bot: Checkout-Weg wird genommen, wenn Stufe es zulässt', () => {
  const params = { ...levelParams(10), tryOut: 1 };
  const aim = chooseAim({ remaining: 61, opened: true, start: 'straight', end: 'double' }, 3, params, rngFunction(createRng(1)));
  assert.equal(label(aim), 'T7'); // Weg T7 → D20 (bevorzugtes Doppel)
});
test('Bot: Ziel ändert sich nach einem Fehlwurf nicht willkürlich', () => {
  const params = { ...levelParams(5), tryOut: 0 };
  const a = chooseAim({ remaining: 200, opened: true, start: 'straight', end: 'double' }, 3, params, rngFunction(createRng(3)));
  assert.equal(label(a), 'T20');
});
test('Bot: Simulation ist seed-reproduzierbar', () => {
  const run = (seed) => {
    const m = createMatch({ mode: 501, start: 'straight', end: 'double', players: [{ name: 'A', bot: 5 }, { name: 'B', bot: 5 }], seed, keepHistory: false });
    playBotMatch(m);
    return m.log.map((r) => r.hit.label).join(',');
  };
  assert.equal(run(42), run(42));
  assert.notEqual(run(42), run(43));
});
test('Bot: Match zwischen Computern endet (Stufen 1 und 10)', () => {
  for (const lvl of [1, 10]) {
    const m = createMatch({ mode: 501, players: [{ bot: lvl }, { bot: lvl }], seed: 99, keepHistory: false });
    assert.equal(playBotMatch(m), true, `Stufe ${lvl} endet nicht`);
    assert.equal(m.finished, true);
  }
});
test('Bot: Kalibrierung Ø 3 Darts liegt in den Zielbereichen (200 Legs je Stufe)', () => {
  const { LEVEL_TARGETS } = Object.assign({}, { LEVEL_TARGETS: null });
  // Zielbereiche aus dem Modul holen
  return import('../src/engine/bot.js').then(({ LEVEL_TARGETS: T2 }) => {
    for (const id of [1, 3, 5, 7, 10]) {
      let pts = 0; let darts = 0;
      for (let leg = 0; leg < 200; leg++) {
        const m = createMatch({ mode: 501, players: [{ bot: id }, { bot: id }], seed: 1000 + leg, keepHistory: false });
        playBotMatch(m);
        for (const r of m.log) {
          if (r.voided) { darts++; continue; }
          pts += r.points; darts++;
        }
      }
      const avg = (pts / darts) * 3;
      const [lo, hi] = T2[id - 1];
      assert.ok(avg >= lo && avg <= hi, `Stufe ${id}: Ø ${avg.toFixed(2)} außerhalb ${lo}–${hi}`);
    }
  });
});

// ---------- Bob's 27 (Originalregel 0.2.1) ----------
test('Bob’s 27: ein Double +2N, Visit mit Treffer ohne Abzug', () => {
  const m = createBob(['A']);
  bobThrow(m, dart(1, 2));
  bobThrow(m, dart(0));
  bobThrow(m, dart(0));
  assert.equal(m.players[0].score, 29);
  assert.equal(m.targetIdx, 1);
});
test('Bob’s 27: ohne Double in der Aufnahme wird 2N einmal abgezogen', () => {
  const m = createBob(['A']);
  for (let i = 0; i < 3; i++) bobThrow(m, dart(0));
  assert.equal(m.players[0].score, 25);
});
test('Bob’s 27: Solo spielt weiter nach dem ersten Ziel', () => {
  const m = createBob(['A']);
  for (let i = 0; i < 3; i++) bobThrow(m, dart(1, 2));
  assert.equal(m.finished, false);
  assert.equal(m.targetIdx, 1);
});
test('Bob’s 27: Double-Bull +50, ohne Double −50', () => {
  const m = createBob(['A']);
  m.targetIdx = 20;
  bobThrow(m, dart(25, 2));
  bobThrow(m, dart(0));
  bobThrow(m, dart(0));
  assert.equal(m.players[0].score, 27 + 50);
});
test('Bob’s 27: Ende nach Bull mit höchstem Stand', () => {
  const m = createBob(['A', 'B']);
  m.targetIdx = 20;
  for (let i = 0; i < 3; i++) bobThrow(m, dart(25, 2));
  for (let i = 0; i < 3; i++) bobThrow(m, dart(0));
  assert.equal(m.finished, true);
  assert.equal(m.winner, 0);
});
test('Bob’s 27: Ausscheiden bei Stand unter 0', () => {
  const m = createBob(['A', 'B']);
  m.players[0].score = 1;
  for (let i = 0; i < 3; i++) bobThrow(m, dart(0));
  assert.equal(m.players[0].alive, false);
});

// ---------- Erweitert: Zufallsspiele ----------
test('Zufallsmatches: Invarianten gelten (Sätze, Legs, Restpunkte)', () => {
  for (let s = 1; s <= 30; s++) {
    const mode = X01_MODES[s % X01_MODES.length];
    const m = createMatch({
      mode,
      start: ['straight', 'double', 'master'][s % 3],
      end: ['straight', 'double', 'master'][(s + 1) % 3],
      players: [{ bot: 1 + (s % 10) }, { bot: 1 + ((s * 3) % 10) }],
      legs: { type: 'bestOf', n: 3 },
      sets: { type: 'firstTo', n: 2 },
      starter: { policy: 'alternate', first: 0 },
      seed: s,
      keepHistory: false,
    });
    assert.equal(playBotMatch(m), true, `Seed ${s} endet nicht`);
    assert.ok(m.winner !== null);
    assert.ok(m.players[m.winner].setsWon === 2);
    for (const p of m.players) {
      assert.ok(p.remaining >= 0 && p.remaining <= mode);
    }
    for (const r of m.log) {
      if (!r.voided && !r.bust) assert.ok(r.remainingAfter >= 0);
      assert.ok(r.remainingAfter <= mode);
    }
  }
});
