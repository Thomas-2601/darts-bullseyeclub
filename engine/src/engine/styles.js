// CPU-Spielstile (0.15.0, Stärke Version 3). Jeder Stil verändert die Wurfparameter einer Stufe anders.
// Die Stile sind getrennt kalibriert (strength-calibration.js). Keine Ergebnismanipulation: Die Veränderung wirkt
// nur auf Zielwahl, Trefferquote, Streuung oder Form; Ergebnisse entstehen aus denselben Würfen.
//   balanced   : unveränderte Stufe (Referenz)
//   scorer     : zielt bei Rest > 170 auf T20, sucht Finishes nur bei machbarem Rest
//   doubles    : nimmt machbare Finishes häufiger (höhere Finish-Neigung)
//   consistent : geringere Streuung und weniger Fehlwürfe, dafür etwas geringere Trefferquote
//   streaky    : Tagesform je Aufnahme (Trefferquote schwankt deterministisch, Mittel bleibt kalibriert)
export const STYLES = Object.freeze(['balanced', 'scorer', 'doubles', 'consistent', 'streaky']);
export const STYLE_FORM_AMPLITUDE = 0.15;

export function validStyle(s) {
  if (typeof s !== 'string' || !STYLES.includes(s)) throw new RangeError(`Stil unbekannt: ${s} (erlaubt: ${STYLES.join(', ')})`);
  return s;
}

function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

// params: Ergebnis von levelParams. form: Zahl 0..1 aus dem Match-Zustand (nur streaky).
export function applyStyle(params, style, form = 0.5) {
  validStyle(style);
  const base = { ...params, style, scorerAim: false };
  if (style === 'balanced') return base;
  if (style === 'scorer') return { ...base, scorerAim: true };
  if (style === 'doubles') return { ...base, tryOut: clamp(params.tryOut * 1.25, 0, 0.98) };
  if (style === 'consistent') return { ...base, spread: params.spread * 0.8, miss: params.miss * 0.8, acc: clamp(params.acc * 0.97, 0, 0.95) };
  // streaky
  if (!(form >= 0 && form <= 1)) throw new RangeError('form muss zwischen 0 und 1 liegen');
  return { ...base, acc: clamp(params.acc * (1 + STYLE_FORM_AMPLITUDE * (2 * form - 1)), 0, 0.95) };
}
