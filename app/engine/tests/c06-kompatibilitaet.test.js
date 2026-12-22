// C06: Kompatibilität. Die Hashes stammen aus der Engine 0.9.0 (tests/golden/x01-v1-from-0.9.0.json) und
// wurden mit dem Skript erzeugt, das in CHANGELOG-0.10.0.md beschrieben ist. Eine Abweichung ist ein Fehler.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createMatch, exportMatch } from '../src/engine/x01.js';
import { playBotMatch } from '../src/engine/bot.js';

const golden = JSON.parse(readFileSync(fileURLToPath(new URL('./golden/x01-v1-from-0.9.0.json', import.meta.url)), 'utf8'));

for (const g of golden) {
  test(`C06: v1-Match Stufe ${g.level}/${Math.max(1, 11 - g.level)} Seed ${g.seed} ist byte-identisch zu 0.9.0`, () => {
    const m = createMatch({ mode: 501, players: [{ name: 'A', bot: g.level }, { name: 'B', bot: Math.max(1, 11 - g.level) }], seed: g.seed, keepHistory: false });
    playBotMatch(m, 5000);
    assert.equal(m.log.length, g.darts);
    assert.equal(m.winner, g.winner);
    assert.equal(createHash('sha256').update(JSON.stringify(exportMatch(m))).digest('hex'), g.sha256);
  });
}
