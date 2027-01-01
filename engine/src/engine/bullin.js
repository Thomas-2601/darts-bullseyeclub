// Ausbullen und Anwurf (C04). Jeder Spieler wirft einen Bull. Wer am nächsten am Zentrum liegt, beginnt.
// Bei Gleichstand wird unter den Gleichstehenden neu geworfen. Deterministisch über den Seed.
// Das Wurfmodell verteilt die Entfernung zum Zentrum in mm; die Werte sind Annahmen, keine Messung.
import { createRng, nextRandom } from './rng.js';
import { isInt } from './validate.js';

// Entfernung zum Zentrum in ganzen mm: 0–60, quadratische Verteilung macht Nähe wahrscheinlicher, aber nicht sicher.
function throwDistance(rng) {
  const u = nextRandom(rng);
  return Math.round(u * u * 60);
}

export function bullOff({ players, seed = 1, maxRounds = 20 } = {}) {
  if (!Array.isArray(players) || players.length < 2 || players.length > 8) throw new RangeError('2 bis 8 Spieler');
  if (new Set(players).size !== players.length) throw new RangeError('Namen müssen eindeutig sein');
  if (!isInt(seed, 0, 2 ** 32 - 1)) throw new RangeError('seed: 0–2^32-1');
  const rng = createRng(seed);
  let contenders = players.map((_, i) => i);
  const rounds = [];
  for (let r = 0; r < maxRounds; r++) {
    const throws = contenders.map((i) => ({ player: i, distance: throwDistance(rng) }));
    const best = Math.min(...throws.map((t) => t.distance));
    const winners = throws.filter((t) => t.distance === best).map((t) => t.player);
    rounds.push({ throws, nearest: winners });
    if (winners.length === 1) {
      return { starter: winners[0], starterName: players[winners[0]], rounds, tie: r > 0 };
    }
    contenders = winners;
  }
  throw new Error('Ausbullen ohne Entscheidung nach maxRounds');
}

// Anwurfoption für createMatch: der Ausbull-Gewinner beginnt.
export function starterOptionFromBullOff(result) {
  if (!result || !Number.isInteger(result.starter)) throw new TypeError('Ausbullen-Ergebnis erwartet');
  return { policy: 'fixed', first: result.starter };
}
