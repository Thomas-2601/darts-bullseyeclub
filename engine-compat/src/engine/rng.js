// Reproduzierbarer Zufallsgenerator mit speicherbarem Zustand (mulberry32).
// Der Zustand ist eine einzige ganze Zahl (uint32). Er wird mit dem Spiel gespeichert
// und bei Undo zurückgesetzt, damit Wiederholungen identisch verlaufen.

const MAX_U32 = 0xffffffff;

export function createRng(seed) {
  if (!Number.isInteger(seed) || seed < 0 || seed > MAX_U32) {
    throw new RangeError('Seed muss eine ganze Zahl zwischen 0 und 2^32−1 sein');
  }
  return { algo: 'mulberry32', state: seed >>> 0 };
}

// Prüft einen gespeicherten Zufallszustand.
export function validateRng(r) {
  if (!r || typeof r !== 'object') throw new RangeError('Zufallszustand fehlt');
  if (r.algo !== 'mulberry32') throw new RangeError(`unbekannter Generator: ${r.algo}`);
  if (!Number.isInteger(r.state) || r.state < 0 || r.state > MAX_U32) {
    throw new RangeError('ungültiger Zufallszustand');
  }
  return { algo: r.algo, state: r.state };
}

// Liefert die nächste Zahl in [0,1) und schreibt den neuen Zustand in r.
export function nextRandom(r) {
  r.state = (r.state + 0x6d2b79f5) >>> 0;
  let t = r.state;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// Funktionsform für die Computer-Module: verändert den Zustand von r.
export function rngFunction(r) {
  return () => nextRandom(r);
}
