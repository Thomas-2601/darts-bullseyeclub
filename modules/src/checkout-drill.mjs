// 0.27.1 AP03: Fehlwurftraining. Die Engine (missAlternatives) liefert den Restweg je Ausgang;
// dieses Modul erzeugt daraus Übungsfälle und bewertet Antworten. Keine eigene Checkout-Logik.
const NONE = { kind: 'none' };

// Erwartete Antwort aus einer Engine-Empfehlung.
export function expectedAnswer(rec) {
  if (!rec) return null;
  if (rec.kind === 'finish') return { kind: 'finish', first: rec.route?.[0] ?? null, route: [...(rec.route ?? [])] };
  if (rec.kind === 'setup') return { kind: 'setup', first: rec.setup?.[0] ?? null, route: [...(rec.setup ?? [])] };
  if (rec.kind === 'done') return { kind: 'done', first: 'fertig', route: [] };
  if (rec.kind === 'bust') return { kind: 'bust', first: 'bust', route: [] };
  return { ...NONE, first: 'kein', route: [] };
}

// Übungsfälle aus dem Ergebnis von missAlternatives.
export function drillCases(alternatives) {
  if (!Array.isArray(alternatives) || alternatives.length === 0) throw new TypeError('Keine Ausgänge');
  return alternatives.map((a) => ({
    outcome: a.outcome,
    label: a.label,
    kind: a.kind,
    remainingAfter: a.remaining,
    expected: expectedAnswer(a.recommendation),
  }));
}

// Antwort prüfen. Gültige Antworten: ein Feldname (z. B. "T20", "D16"), "fertig", "bust" oder "kein".
export function checkDrillAnswer(item, answer) {
  if (!item?.expected) throw new TypeError('Übungsfall ohne Erwartung');
  const a = String(answer ?? '').trim().toUpperCase();
  const first = item.expected.first;
  const correct = first !== null && a === String(first).toUpperCase();
  return { correct, expected: first, route: item.expected.route };
}

// Auswertung einer Übungsrunde.
export function drillScore(results) {
  const asked = results.length;
  const correct = results.filter(r => r.correct).length;
  return { asked, correct, percent: asked ? Math.round((correct / asked) * 100) : 0 };
}
