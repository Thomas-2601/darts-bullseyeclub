// Gemeinsamer Undo-Verlauf für die Modi. Jeder Snapshot ist ein Zustand ohne Verlauf,
// das Protokoll wird nur über seine Länge gemerkt (es wächst nur durch Anhängen).
// Dadurch kostet jeder Dart nicht mehr das gesamte Protokoll zu kopieren.
export function fork(s) {
  const { history, log, ...rest } = s;
  const copy = structuredClone(rest);
  copy.log = log.slice();
  copy.history = history.concat([{ ...structuredClone(rest), logLen: log.length }]);
  return copy;
}

// Stand vor dem letzten Schritt; null, wenn es keinen gibt.
export function restore(s) {
  if (s.history.length === 0) return null;
  const { logLen, ...rest } = s.history[s.history.length - 1];
  const prev = structuredClone(rest);
  prev.log = s.log.slice(0, logLen);
  prev.history = s.history.slice(0, -1);
  return prev;
}
