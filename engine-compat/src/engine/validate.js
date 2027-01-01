// Schema-Hilfen für den Import. Prüfen Form und Typen; die inhaltliche Prüfung erfolgt per Replay (x01.js).
export function isInt(v, lo = -Infinity, hi = Infinity) {
  return Number.isInteger(v) && v >= lo && v <= hi;
}

export function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

// Lehnt unbekannte oder fehlende Schlüssel ab. Verhindert Einschleusen von Zusatzfeldern.
export function assertKeys(obj, allowed, where, required = allowed) {
  if (!isPlainObject(obj)) throw new TypeError(`${where}: Objekt erwartet`);
  const allow = new Set(allowed);
  for (const k of Object.keys(obj)) {
    if (!allow.has(k)) throw new RangeError(`${where}: unbekanntes Feld „${k}“`);
  }
  for (const k of required) {
    if (!(k in obj)) throw new RangeError(`${where}: Feld „${k}“ fehlt`);
  }
}

// Kanonische Darstellung mit sortierten Schlüsseln, für den Vergleich beim Replay.
export function canon(v) {
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
  if (v !== null && typeof v === 'object') {
    return '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
  }
  return JSON.stringify(v === undefined ? null : v);
}

// Erster Unterschied zweier Objekte, als Feldname, für verständliche Fehlermeldungen.
export function firstDiff(a, b, path = '') {
  if (canon(a) === canon(b)) return null;
  if (Array.isArray(a) && Array.isArray(b)) {
    const n = Math.max(a.length, b.length);
    for (let i = 0; i < n; i++) {
      const d = firstDiff(a[i], b[i], `${path}[${i}]`);
      if (d) return d;
    }
    return `${path} (Länge)`;
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    for (const k of keys) {
      const d = firstDiff(a[k], b[k], path ? `${path}.${k}` : k);
      if (d) return d;
    }
  }
  return path || '(Wert)';
}
