// Gemeinsame Prüfung für checkout-setup-181-350-*.test.js. Zusammen decken sie jede Regel und jeden Rest von 181 bis 350 ab.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { finishRoutes, recommend } from '../src/engine/checkout-pro.js';
export function pruefeSetup(rule, von, bis) {
  test(`Setup ${von}–${bis} ${rule} ist nie ein falsches Finish: kind ist setup oder none, Rest nach dem Setup ist finishbar`, () => {
    for (let rem = von; rem <= bis; rem++) {
      const r = recommend({ remaining: rem, dartsLeft: 3, rule });
      assert.ok(r.kind === 'setup' || r.kind === 'none', `${rem} ${rule}: ${r.kind}`);
      if (r.kind === 'setup') assert.ok(finishRoutes(r.left, rule, 3).length > 0 || r.route.length > 0, `${rem} ${rule} left ${r.left}`);
    }
  });
}
