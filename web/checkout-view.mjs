// 0.17.0 Priorität 1: Checkout-Ansicht für Rechner und Live-Scorer.
// Bündelt die bestehende taktische Engine (tactical-checkout.mjs, Fehlwurfalternativen) und die Checkout-PRO-Engine
// (Vorbereitung oberhalb 170, Bogey-Zahlen). Keine Trefferwahrscheinlichkeiten: Alle Angaben sind Regeln oder Heuristiken.
import * as TC from './tactical-checkout.mjs';
import {recommend, BOGEYS_DOUBLE_3, MAX_FINISH} from '../engine/src/engine/checkout-pro.js';

const RULES = ['double', 'straight', 'master'];

// Sicher = Empfehlung der taktischen Engine; Typisch = klassischer kürzester Weg; Aggressiv = Weg mit höchstem
// Punktwert im ersten Dart (Triple), sofern eine Alternative existiert.
export function checkoutPlan(rest, darts = 3, end = 'double') {
  if (!Number.isInteger(rest) || rest < 1 || rest > 350) throw new RangeError('Restpunkte: ganze Zahl 1–350');
  if (!Number.isInteger(darts) || darts < 1 || darts > 3) throw new RangeError('Darts: 1–3');
  if (!RULES.includes(end)) throw new RangeError('Out-Regel unbekannt');

  if (rest > MAX_FINISH[end]) {
    // Oberhalb des Finishmaximums: Vorbereitungswurf statt Finish.
    const r = recommend({ remaining: rest, dartsLeft: darts, rule: end, profile: 'pro' });
    return { rest, darts, end, kind: r.kind === 'setup' ? 'setup' : 'none', setup: r.setup ?? null, left: r.left ?? null,
      route: r.route ?? null, text: r.reason, safe: null, typical: null, aggressive: null, misses: [], bogey: false };
  }

  const t = TC.tacticalCheckout(rest, darts, end);
  const bogey = end === 'double' && darts === 3 && BOGEYS_DOUBLE_3.includes(rest);
  if (!t.recommended) {
    return { rest, darts, end, kind: 'none', setup: null, left: null, route: null,
      text: bogey ? `Bogey-Zahl ${rest}: Mit 3 Darts und Double-Out gibt es keinen Finishweg.` : `Kein Finish mit ${darts} Dart${darts > 1 ? 's' : ''} (${end}).`,
      safe: null, typical: null, aggressive: null, misses: [], bogey };
  }
  const candidates = [t.recommended, ...t.alternatives];
  const aggressive = candidates
    .filter((c) => c.route[0].startsWith('T') && c !== t.recommended)
    .sort((a, b) => a.route.length - b.route.length)[0] ?? null;
  return {
    rest, darts, end, kind: 'finish', setup: null, left: null, route: t.recommended.route,
    text: bogey ? `Bogey-Zahl ${rest}: nur mit Umweg, siehe Vorschlag.` : '',
    safe: t.recommended.route,
    typical: t.classic,
    aggressive: aggressive && aggressive.route !== t.recommended.route ? aggressive.route : null,
    misses: t.recommended.variants.map((v) => ({ hit: v.hit, kind: v.kind, status: v.status, remaining: v.remaining, route: v.route })),
    bogey,
  };
}

// Zeilen für den Live-Scorer. Liefert nur Text und Wege, die Oberfläche setzt die Auszeichnung selbst.
export function planLines(plan) {
  if (!plan) return [];
  if (plan.kind === 'none') return [{ label: 'Hinweis', text: plan.text }];
  if (plan.kind === 'setup') {
    return [{ label: 'Vorbereitung', text: plan.setup.join(' → ') },
      ...(plan.route ? [{ label: 'Danach', text: plan.route.join(' → ') }] : []),
      { label: 'Hinweis', text: plan.text }];
  }
  const lines = [{ label: 'Sicher', text: plan.safe.join(' → ') }];
  if (plan.typical.join(' ') !== plan.safe.join(' ')) lines.push({ label: 'Typisch', text: plan.typical.join(' → ') });
  if (plan.aggressive) lines.push({ label: 'Aggressiv', text: plan.aggressive.join(' → ') });
  if (plan.bogey) lines.push({ label: 'Bogey', text: plan.text });
  return lines;
}

// Fehlwürfe als Zeilen: Treffer, Art, Ergebnis. Keine Wahrscheinlichkeiten.
export function missLines(plan) {
  if (!plan?.misses) return [];
  return plan.misses.map((m) => ({
    hit: m.hit,
    kind: m.kind,
    text: m.status === 'bust' ? 'Bust' : m.status === 'finish' ? 'Finish' : `${m.remaining}${m.route ? ' · ' + m.route.join(' → ') : ' · kein Finish in dieser Aufnahme'}`,
  }));
}
