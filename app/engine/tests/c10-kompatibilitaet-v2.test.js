// AP 10: Kompatibilität der Version 2. Hashes stammen aus der Engine 0.10.0 (tests/golden/x01-v2-from-0.10.0.json).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createMatch, exportMatch } from '../src/engine/x01.js';
import { playBotMatch } from '../src/engine/bot.js';

const golden = JSON.parse(readFileSync(new URL('./golden/x01-v2-from-0.10.0.json', import.meta.url), 'utf8'));
for (const g of golden) {
  test(`AP10: v2-Match Stufe ${g.level} Seed ${g.seed} ist byte-identisch zu 0.10.0`, () => {
    const m = createMatch({ mode: 501, players: [{ name: 'A', bot: g.level, type: 'scorer' }, { name: 'B', bot: 11 - g.level, type: 'doubles' }], seed: g.seed, botVersion: 2 });
    playBotMatch(m, 5000);
    assert.equal(m.log.length, g.darts);
    assert.equal(m.winner, g.winner);
    assert.equal(createHash('sha256').update(JSON.stringify(exportMatch(m))).digest('hex'), g.sha256);
  });
}

// Version 3: Referenz dieser Version (0.11.0). Eine spätere Änderung der Logik muss die Hashes bewusst ersetzen.
const golden3 = JSON.parse(readFileSync(new URL('./golden/x01-v3-baseline-0.11.0.json', import.meta.url), 'utf8'));
for (const g of golden3) {
  test(`AP10: v3-Match Stufe ${g.level} ${g.persona} Seed ${g.seed} reproduziert Referenz 0.11.0`, () => {
    const m = createMatch({ mode: 501, players: [{ name: 'A', bot: g.level, type: g.persona }, { name: 'B', bot: 11 - g.level, type: 'streaky' }], seed: g.seed, botVersion: 3 });
    playBotMatch(m, 5000);
    assert.equal(m.log.length, g.darts);
    assert.equal(m.winner, g.winner);
    assert.equal(createHash('sha256').update(JSON.stringify(exportMatch(m))).digest('hex'), g.sha256);
  });
}
