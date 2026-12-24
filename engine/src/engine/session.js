// Pause und Fortsetzen (C05). Eine Pause ist ein Speicherstand mit Zeitstempel und Art des Spiels.
// Fortsetzen prüft denselben Speicherstand wie der normale Import, bevor das Spiel wieder läuft.
import { exportMatch } from './x01.js';
import { importMatch } from './import.js';
import { exportAtc, importAtc } from './modes/around-the-clock.js';
import { exportShootout, importShootout } from './modes/shootout170.js';
import { exportTeamMatch, importTeamMatch } from './teams-x01.js';
import { isPlainObject } from './validate.js';

export const PAUSE_FORMAT = 'darts-pause';
const KINDS = Object.freeze({
  x01: { export: exportMatch, import: importMatch },
  atc: { export: exportAtc, import: importAtc },
  shootout170: { export: exportShootout, import: importShootout },
  'team-x01': { export: exportTeamMatch, import: importTeamMatch },
});

export function pauseGame(kind, game, pausedAt) {
  if (!KINDS[kind]) throw new RangeError(`unbekannte Spielart: ${kind}`);
  if (typeof pausedAt !== 'string' || Number.isNaN(Date.parse(pausedAt))) throw new RangeError('pausedAt: ISO-Zeitstempel');
  if (game.finished) throw new Error('Ein beendetes Spiel kann nicht pausiert werden.');
  return { format: PAUSE_FORMAT, version: 1, kind, pausedAt, state: KINDS[kind].export(game) };
}

export function resumeGame(pause) {
  if (!isPlainObject(pause) || pause.format !== PAUSE_FORMAT || pause.version !== 1) throw new RangeError('Pausen-Speicherstand ungültig');
  if (!KINDS[pause.kind]) throw new RangeError(`unbekannte Spielart: ${pause.kind}`);
  if (typeof pause.pausedAt !== 'string' || Number.isNaN(Date.parse(pause.pausedAt))) throw new RangeError('pausedAt ungültig');
  return { kind: pause.kind, pausedAt: pause.pausedAt, game: KINDS[pause.kind].import(pause.state) };
}
