import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAtc, playBotAtcVisit, importAtc, exportAtc } from '../src/engine/modes/around-the-clock.js';

test('C07: ATC-Import mit ungleichen Bottypen wird akzeptiert (vorher abgelehnt)', () => {
  const s = playBotAtcVisit(createAtc({ variant: 'double', players: [{ name: 'a', bot: 5, type: 'scorer' }, { name: 'b', bot: 3, type: 'doubles' }], seed: 123 }));
  const back = importAtc(JSON.parse(JSON.stringify(exportAtc(s))));
  assert.deepEqual(back.players.map((p) => p.type), ['scorer', 'doubles']);
});

test('C07: ATC-Import über alle Varianten und mehrere Seeds', () => {
  for (const variant of ['standard', 'double', 'triple']) {
    for (const seed of [1, 2, 3, 123, 999]) {
      let st = createAtc({ variant, players: [{ name: 'a', bot: 5, type: 'scorer' }, { name: 'b', bot: 3, type: 'doubles' }], seed });
      for (let i = 0; i < 40 && !st.finished; i++) st = playBotAtcVisit(st);
      assert.doesNotThrow(() => importAtc(JSON.parse(JSON.stringify(exportAtc(st)))), `${variant} ${seed}`);
    }
  }
});

test('C07: ATC-Import mit menschlichen Spielern und manipuliertem Typ wird abgelehnt', () => {
  const s = createAtc({ variant: 'standard', players: [{ name: 'a' }, { name: 'b', bot: 4, type: 'streaky' }], seed: 5 });
  const d = JSON.parse(JSON.stringify(exportAtc(s)));
  d.players[1].type = 'consistent';
  assert.throws(() => importAtc(d), /nicht verifiziert/);
});
