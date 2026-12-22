// 0.19.0 P0: Schutz vor doppelt verarbeiteten Eingabeereignissen.
// Blockiert nur, wenn dieselbe Wurfaktion an derselben Stelle innerhalb weniger Millisekunden erneut ankommt
// (typisch: Touch-Ereignis und daraus erzeugter Klick für denselben Tipp). Drei bewusst schnelle T20 in
// 120–300 ms Abstand bleiben drei eigenständige Würfe.
export const THROW_ACTION = /^(hit:|combo:|confirm-draft$|bot$)/;
export const DUPLICATE_WINDOW_MS = 40;
export function createRepeatGuard(windowMs = DUPLICATE_WINDOW_MS) {
  let last = null;
  return function blocked(action, pos = {}) {
    if (!THROW_ACTION.test(action)) return false;
    const t = Number.isFinite(pos.t) ? pos.t : Date.now();
    const x = pos.x ?? null, y = pos.y ?? null;
    if (last && last.action === action && last.x === x && last.y === y && t >= last.t && t - last.t < windowMs) return true;
    last = { action, x, y, t };
    return false;
  };
}
