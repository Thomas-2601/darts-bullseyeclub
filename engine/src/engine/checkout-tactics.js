// Taktische Checkout-Engine (AP 02). Bewertet mögliche Finishwege nicht nur mathematisch, sondern mit
// Trefferwahrscheinlichkeit (Persönlichkeit und Stufe aus bot3.js), Anzahl Darts, bevorzugtem Doppel und
// Restgestaltung. Liefert je Weg eine Begründung in Klartext. Rein berechnend, verändert keinen Spielstand.
//
// Modellannahmen: Trefferquoten aus bot3.js (keine Messdaten). Erwartete Dartanzahl = Länge des Weges / Wahrscheinlichkeit
// (Näherung für wiederholtes Anspielen desselben Weges). Bogey-Reste ohne Weg erhalten keinen Vorschlag.
import { outs, isFinish } from './checkout.js';
import { accuracyV3, PERSONAS, checkPersona } from './bot3.js';
import { label } from './board.js';

export function rankCheckoutRoutes(rem, end, dartsLeft, { persona = 'balanced', level = 5, preferred = null, opponentRemaining = null, limit = 3 } = {}) {
  if (!Number.isInteger(rem) || rem < 2 || rem > 170) throw new RangeError('Rest 2–170');
  if (![1, 2, 3].includes(dartsLeft)) throw new RangeError('dartsLeft 1–3');
  checkPersona(persona);
  const P = PERSONAS[persona];
  const prefList = preferred ?? P.prefer;
  const ctx = { bot: level, type: persona, form: 1, visitForm: 1, pressured: false, finishing: true };
  const all = outs(rem, end, dartsLeft);
  const ranked = all.map((route) => {
    let prob = 1;
    for (const d of route) prob *= accuracyV3(ctx, { num: d.num, mult: d.mult });
    const n = route.length;
    const last = route[n - 1];
    const preferredEnd = last.mult === 2 && prefList.includes(last.num);
    const expDarts = n / prob;
    return { route: route.map((d) => label(d)), darts: n, probability: prob, expectedDarts: expDarts, preferredEnd, endsOn: label(last) };
  });
  ranked.sort((a, b) => b.probability - a.probability || a.expectedDarts - b.expectedDarts || (b.preferredEnd ? 1 : 0) - (a.preferredEnd ? 1 : 0));
  const top = ranked.slice(0, limit).map((r, i) => ({ ...r, rank: i + 1, reason: reasonFor(r, i, ranked, opponentRemaining) }));
  return { rem, end, dartsLeft, persona, level, options: top, bogey: all.length === 0 };
}

function reasonFor(r, i, ranked, opponentRemaining) {
  const parts = [];
  parts.push(`Trefferwahrscheinlichkeit ${(100 * r.probability).toFixed(1)} %`);
  parts.push(`${r.darts} Dart${r.darts > 1 ? 's' : ''}, erwartet ${r.expectedDarts.toFixed(1)} Darts`);
  if (r.preferredEnd) parts.push(`endet auf bevorzugtem Doppel ${r.endsOn}`);
  if (i === 0 && ranked.length > 1 && ranked[1].darts > r.darts) parts.push('sicherster Weg, schneller Alternativweg vorhanden');
  if (i > 0) parts.push(`Alternative, ${(100 * (ranked[0].probability - r.probability)).toFixed(1)} Prozentpunkte unter dem besten Weg`);
  if (opponentRemaining !== null && opponentRemaining <= 170 && r.darts === 1) parts.push('Gegner kann ebenfalls auschecken: schnelles Finish zählt');
  return parts.join('; ');
}

// Auswahl eines Weges für die Anzeige: der beste Weg; ist er unsicher, wird der sichere Weg mit gleicher Dartzahl bevorzugt.
export function recommendRoute(rem, end, dartsLeft, opts = {}) {
  const res = rankCheckoutRoutes(rem, end, dartsLeft, opts);
  if (res.bogey) return { ...res, recommended: null, reason: `Rest ${rem} ist ohne Finish in ${dartsLeft} Dart${dartsLeft > 1 ? 's' : ''} nicht auszuchecken` };
  return { ...res, recommended: res.options[0], reason: res.options[0].reason };
}

export { isFinish };
