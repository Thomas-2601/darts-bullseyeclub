// Warnung, wenn viele Würfe außerhalb der Scheibe liegen. Kalibriert wird nur in Autodarts,
// diese Warnung zeigt nur an, dass dort etwas geprüft werden sollte.
// throws: Liste der Würfe, neueste zuletzt, je {hit, pos?, doppel?}.
// doppel: Der Dart ging auf ein Doppel. Dort gehört ein Fehlwurf außen zum Spiel und sagt nichts über die Kalibrierung.
// Auffällig ist dann nur ein gemeldetes Feld, dessen Stelle deutlich neben der Scheibe liegt.

export const OUTSIDE_RADIUS_MM = 170;

export function isOutside(t, radiusMm = OUTSIDE_RADIUS_MM) {
  if (!t) return false;
  if (t.doppel) return t.hit !== 'MISS' && Number.isFinite(t.pos?.x) && Number.isFinite(t.pos?.y) && Math.hypot(t.pos.x, t.pos.y) > radiusMm + 10;
  if (t.hit === 'MISS') return true;
  if (t.pos && Number.isFinite(t.pos.x) && Number.isFinite(t.pos.y)) {
    return Math.hypot(t.pos.x, t.pos.y) > radiusMm;
  }
  return false;
}

// Warnung: mindestens `limit` Würfe außerhalb unter den letzten `window` Würfen.
export function outsideBoardWarning(throws, {window = 10, limit = 3, radiusMm = OUTSIDE_RADIUS_MM} = {}) {
  const recent = (throws ?? []).slice(-window);
  const count = recent.filter(t => isOutside(t, radiusMm)).length;
  return {warn: count >= limit, count, of: recent.length, window, limit};
}
