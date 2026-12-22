import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createShootout, playBotShootoutVisit } from '../src/engine/modes/shootout170.js';

const load = (f) => {
  const L = readFileSync(new URL(`../out/${f}`, import.meta.url), 'utf8').trim().split('\n');
  const h = L[0].split(',');
  return L.slice(1).map((l) => Object.fromEntries(l.split(',').map((v, i) => [h[i], v])));
};

for (const seed of ['12345', '987654']) {
  test(`C12: Shootout-Simulation ${seed}: 150 Zeilen, alle Spiele beendet, Erfolge steigen mit der Stufe`, () => {
    const rows = load(`shootout170-seed${seed}.csv`);
    assert.equal(rows.length, 150);
    assert.ok(rows.every((r) => Number(r.finished) === Number(r.games)), 'keine Abbrüche');
    const groups = new Map();
    for (const r of rows) {
      const k = `${r.slots}|${r.type}`;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push({ level: Number(r.level), succ: Number(r.mean_successes) });
    }
    assert.equal(groups.size, 15);
    for (const [k, list] of groups) {
      list.sort((a, b) => a.level - b.level);
      for (let i = 1; i < list.length; i++) {
        assert.ok(list[i].succ >= list[i - 1].succ - 0.1, `${k}: Stufe ${list[i].level} schwächer als ${list[i - 1].level}`);
      }
    }
  });
}

test('C12: Kleine Simulation ist reproduzierbar (zweimal gleiche Ausgabe)', () => {
  const run = () => {
    const out = [];
    for (let i = 0; i < 20; i++) {
      let s = createShootout({ players: [{ name: 'Bot', bot: 6, type: 'streaky' }], slots: 6, seed: 12345 + i });
      let g = 0;
      while (!s.finished && g++ < 5000) s = playBotShootoutVisit(s);
      out.push(s.players[0].results.filter((r) => r.ok).length);
    }
    return out.join(',');
  };
  assert.equal(run(), run());
});
