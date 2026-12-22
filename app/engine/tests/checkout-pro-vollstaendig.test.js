// Checkout PRO: Vollständigkeit gegen einen unabhängigen Enumerator (AP03 CP-01…CP-05).
// Der Enumerator zählt alle Dartfolgen mit 1–3 Darts auf (ohne die Suche des Moduls) und prüft jede Folge
// über den Restverlauf. Verglichen werden die Mengen pro Rest, Regel und Dartlimit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { finishRoutes, recommend, afterDart, MAX_FINISH, RULES } from '../src/engine/checkout-pro.js';

// Alle Dartfelder mit Punkten (ohne Fehlwurf). Eigene Liste, nicht aus dem Modul.
const FIELDS = [];
for (let n = 1; n <= 20; n++) FIELDS.push({ label: `S${n}`, pts: n, mult: 1 }, { label: `D${n}`, pts: 2 * n, mult: 2 }, { label: `T${n}`, pts: 3 * n, mult: 3 });
FIELDS.push({ label: 'SB', pts: 25, mult: 1 }, { label: 'DB', pts: 50, mult: 2 });

function legalFinish(seq, rule) {
  // Start-Rest = Summe der Folge. Jeder Zwischenrest muss ≥ 2 sein (≥1 bei straight), sonst Bust oder Fehl-Ende.
  let total = 0;
  for (const f of seq) total += f.pts;
  let rest = total;
  for (let i = 0; i < seq.length; i++) {
    const f = seq[i];
    rest -= f.pts;
    const last = i === seq.length - 1;
    if (rest < 0) return false;
    if (last) {
      if (rest !== 0) return false;
      if (rule === 'double' && f.mult !== 2) return false;
      if (rule === 'master' && f.mult === 1) return false;
      return true;
    }
    if (rest === 0) return false;             // vorzeitiges Finish: Darts enden früher
    if (rest === 1 && rule !== 'straight') return false;
  }
  return false;
}

// Unabhängige Menge: Schlüssel "rest|folge" für alle legalen Folgen, Länge ≤ 3.
function enumerate() {
  const out = { double: new Map(), straight: new Map(), master: new Map() };
  const add = (rule, total, seq) => {
    if (total < 1 || total > MAX_FINISH[rule]) return;
    if (!out[rule].has(total)) out[rule].set(total, []);
    out[rule].get(total).push(seq.map((f) => f.label).join(' '));
  };
  for (const a of FIELDS) {
    for (const rule of RULES) if (legalFinish([a], rule)) add(rule, a.pts, [a]);
    for (const b of FIELDS) {
      for (const rule of RULES) if (legalFinish([a, b], rule)) add(rule, a.pts + b.pts, [a, b]);
      for (const c of FIELDS) for (const rule of RULES) if (legalFinish([a, b, c], rule)) add(rule, a.pts + b.pts + c.pts, [a, b, c]);
    }
  }
  return out;
}

const ENUM = enumerate();

test('Vollständigkeit: Mengen je Rest 1–180, Regel und 1–3 Darts stimmen mit dem Enumerator überein', () => {
  for (const rule of RULES) {
    for (let rem = 1; rem <= MAX_FINISH[rule]; rem++) {
      for (let k = 1; k <= 3; k++) {
        const want = (ENUM[rule].get(rem) ?? []).filter((s) => s.split(' ').length <= k).sort();
        const got = finishRoutes(rem, rule, k).map((r) => r.darts.join(' ')).sort();
        assert.deepEqual(got, want, `Rest ${rem}, ${rule}, ${k} Darts`);
      }
    }
  }
});

test('Keine Bust-Wege: jeder Modul-Weg ist im Enumerator legal', () => {
  for (const rule of RULES) for (let rem = 1; rem <= MAX_FINISH[rule]; rem++) {
    for (const r of finishRoutes(rem, rule, 3)) {
      const seq = r.darts.map((l) => FIELDS.find((f) => f.label === l));
      assert.ok(legalFinish(seq, rule), `${rem} ${rule} ${r.darts}`);
    }
  }
});

test('CP-01: Straight-Out Rest 1 ist S1', () => {
  assert.deepEqual(recommend({ remaining: 1, dartsLeft: 1, rule: 'straight' }).route, ['S1']);
});

test('CP-02: Straight-Out Rest 2 mit S1 lässt 1 und ist kein Bust', () => {
  assert.equal(afterDart(2, { points: 1, label: 'S1', mult: 1, num: 1 }, 'straight'), 1);
  assert.equal(afterDart(2, { points: 1, label: 'S1', mult: 1, num: 1 }, 'double'), null);
});

test('CP-03: 0 verbleibende Darts liefert keinen Wurf; ungültige Limits werden abgelehnt', () => {
  assert.deepEqual(finishRoutes(40, 'double', 0), []);
  for (const bad of [-1, 4, 1.5, '3', null]) assert.throws(() => finishRoutes(40, 'double', bad), RangeError, `Limit ${bad}`);
  assert.throws(() => finishRoutes(40, 'unbekannt', 1), RangeError);
});

test('CP-04: 180 ist bei Master und Straight ein echtes Finish T20×3, kein Setup', () => {
  for (const rule of ['master', 'straight']) {
    const r = recommend({ remaining: 180, dartsLeft: 3, rule });
    assert.equal(r.kind, 'finish', rule);
    assert.deepEqual(r.route, ['T20', 'T20', 'T20']);
  }
  assert.equal(recommend({ remaining: 180, dartsLeft: 3, rule: 'double' }).kind, 'setup');
});

test('CP-05: 350 mit 3 Darts stellt auf 170 (T20 T20 T20) und nennt den Finishweg für den nächsten Visit', () => {
  const r = recommend({ remaining: 350, dartsLeft: 3, rule: 'double' });
  assert.equal(r.kind, 'setup');
  assert.deepEqual(r.setup, ['T20', 'T20', 'T20']);
  assert.equal(r.left, 170);
  assert.equal(r.nextVisit, true);
  assert.ok(finishRoutes(170, 'double', 3).length > 0);
});

test('Setup 181–350 ist nie ein falsches Finish: kind ist setup oder none, Rest nach dem Setup ist finishbar', () => {
  for (const rule of RULES) for (let rem = 181; rem <= 350; rem++) {
    const r = recommend({ remaining: rem, dartsLeft: 3, rule });
    assert.ok(r.kind === 'setup' || r.kind === 'none', `${rem} ${rule}: ${r.kind}`);
    if (r.kind === 'setup') assert.ok(finishRoutes(r.left, rule, 3).length > 0 || r.route.length > 0, `${rem} ${rule} left ${r.left}`);
  }
});

test('Bogey: Rest 169 (double) und 172 (master) haben keinen Finishweg mit 3 Darts, aber einen Stellweg', () => {
  const a = recommend({ remaining: 169, dartsLeft: 3, rule: 'double' });
  const b = recommend({ remaining: 172, dartsLeft: 3, rule: 'master' });
  for (const r of [a, b]) { assert.equal(r.bogey, true); assert.equal(r.kind, 'setup'); }
});

test('Beispiele aus dem Auftrag: 82 → DB D16, 57 → S17 D20, 40 → D20/D10, 62 → T10 D16, 70 → T18 D8', () => {
  assert.ok(finishRoutes(82, 'double', 3).some((r) => r.darts.join(' ') === 'DB D16'));
  assert.ok(finishRoutes(57, 'double', 2).some((r) => r.darts.join(' ') === 'S17 D20'));
  assert.ok(finishRoutes(40, 'double', 1).some((r) => r.darts.join(' ') === 'D20'));
  assert.ok(finishRoutes(62, 'double', 2).some((r) => r.darts.join(' ') === 'T10 D16'));
  assert.ok(finishRoutes(70, 'double', 2).some((r) => r.darts.join(' ') === 'T18 D8'));
});
