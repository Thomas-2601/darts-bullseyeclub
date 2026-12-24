// Taktische Empfehlung für Computergegner (C08). Der Gegner wählt den ersten Dart nach dem Plan aus checkout-plan.js:
// direkter Finish-Weg, sonst eine Vorlage, die auf ein bevorzugtes Doppel führt, sonst Triple 20 (oder 19 bei Rest unter 60).
// Keine Zufallszahlen. Die Entscheidung ist nachvollziehbar, aber die Trefferwahrscheinlichkeit kommt aus bot-profile.js.
import { recommend } from './checkout-plan.js';
import { isInt } from './validate.js';

export function tacticalAim(rem, { dartsLeft = 3, preferredDoubles = [], end = 'double' } = {}) {
  if (!isInt(rem, 2, 170)) throw new RangeError('Restzahl 2–170');
  if (!isInt(dartsLeft, 1, 3)) throw new RangeError('dartsLeft 1–3');
  if (rem > 60) return { num: 20, mult: 3, why: 'Triple 20 für Punkte' };
  const plan = recommend(rem, { end, dartsLeft, preferredDoubles });
  if (plan.best) {
    const first = plan.mode === 'finish' ? plan.best.route[0] : plan.best.first;
    return { num: first.num, mult: first.mult, why: plan.mode === 'finish' ? 'Finish-Weg' : 'Vorlage auf Doppel' };
  }
  return { num: 19, mult: 3, why: 'kein Plan in der verbleibenden Dartzahl' };
}
