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

// Trifft zwischen Drücken und Loslassen ein Wurf ein, zeichnet die App neu und der gedrückte Knopf ist weg. Der Browser meldet dann gar keinen Klick, nur das Loslassen.
// Gibt den neu gezeichneten Knopf mit gleicher Aufgabe und gleicher Aufschrift zurück. Rückgängig und Würfe von Hand sind ausgenommen: Sie könnten nach dem neuen Wurf einen anderen Dart treffen.
const NICHT_NACHHOLEN = /undo|^hit:/, WEG_PX = 12;
export function createPressMemory(root = () => document) {
  let gemerkt = null;
  return {
    druecken(e) {
      const b = e.target.closest?.('button[data-action],button[data-nav]');
      gemerkt = b && e.isTrusted && !b.dataset.hold && !NICHT_NACHHOLEN.test(b.dataset.action ?? '') && b.closest('#app') ? {b, x: e.clientX, y: e.clientY} : null;
    },
    ersatz(e) {
      const g = gemerkt; gemerkt = null;
      if (!g || !e.isTrusted || g.b.isConnected || Math.hypot(e.clientX - g.x, e.clientY - g.y) > WEG_PX) return null;
      const gleich = [...root().querySelectorAll('#app button')].filter(n => n.dataset.action === g.b.dataset.action && n.dataset.nav === g.b.dataset.nav && n.textContent === g.b.textContent);
      return gleich.length === 1 && !gleich[0].disabled && !gleich[0].dataset.hold ? gleich[0] : null;
    }
  };
}
