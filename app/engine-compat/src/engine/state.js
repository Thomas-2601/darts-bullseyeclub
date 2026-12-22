// Bob’s 27: Speichern und verifiziertes Laden. Bob hat keinen Zufall, daher wird der gesamte Verlauf
// aus den Spielernamen neu abgespielt und mit dem gespeicherten Stand verglichen.
import { createBob, bobThrow, BOB_START, BOB_MAX, BOB_TARGETS } from './bob27.js';
import { assertKeys, isInt, canon, firstDiff } from './validate.js';

export function exportBob(m) {
  return structuredClone(m);
}

const BOB_TOP = ['version', 'players', 'targetIdx', 'turn', 'dartNo', 'doublesThisVisit', 'doneThisTarget', 'log', 'finished', 'winner'];
const BOB_PLAYER = ['index', 'name', 'score', 'alive'];
const BOB_LOG_DART = ['type', 'target', 'player', 'dartNo', 'hit', 'delta', 'scoreAfter'];
const BOB_LOG_PEN = ['type', 'target', 'player', 'delta', 'scoreAfter'];
const BOB_HIT = ['num', 'mult', 'label'];

export function importBob(data) {
  assertKeys(data, BOB_TOP, 'Bob-Speicherstand');
  if (data.version !== 2) throw new RangeError('unbekanntes Bob-Speicherformat');
  if (!Array.isArray(data.players) || data.players.length < 1 || data.players.length > 8) throw new RangeError('players: 1–8');
  data.players.forEach((p, i) => {
    assertKeys(p, BOB_PLAYER, `players[${i}]`);
    if (p.index !== i) throw new RangeError(`players[${i}].index`);
    if (typeof p.name !== 'string' || p.name.length < 1 || p.name.length > 40) throw new RangeError(`players[${i}].name`);
    if (!isInt(p.score, -BOB_MAX, BOB_MAX)) throw new RangeError(`players[${i}].score außerhalb der Grenzen`);
    if (typeof p.alive !== 'boolean') throw new TypeError(`players[${i}].alive`);
    if (!p.alive && p.score >= 0) throw new RangeError(`players[${i}]: ausgeschieden, aber Stand ≥ 0`);
  });
  const n = data.players.length;
  if (!isInt(data.targetIdx, 0, BOB_TARGETS.length - 1)) throw new RangeError('targetIdx');
  if (!isInt(data.turn, 0, n - 1)) throw new RangeError('turn');
  if (!isInt(data.dartNo, 0, 2) || !isInt(data.doublesThisVisit, 0, 2)) throw new RangeError('dartNo/doublesThisVisit');
  if (!Array.isArray(data.doneThisTarget) || !data.doneThisTarget.every((x) => isInt(x, 0, n - 1))) throw new RangeError('doneThisTarget');
  if (typeof data.finished !== 'boolean') throw new TypeError('finished');
  if (data.finished ? !isInt(data.winner, 0, n - 1) && data.winner !== null : data.winner !== null) throw new RangeError('winner');
  if (!Array.isArray(data.log)) throw new RangeError('log');
  data.log.forEach((r, i) => {
    if (r.type === 'dart') {
      assertKeys(r, BOB_LOG_DART, `log[${i}]`);
      assertKeys(r.hit, BOB_HIT, `log[${i}].hit`);
    } else if (r.type === 'penalty') {
      assertKeys(r, BOB_LOG_PEN, `log[${i}]`);
    } else {
      throw new RangeError(`log[${i}].type`);
    }
  });

  // Verlauf neu abspielen: Darts einspielen, Abzüge erzeugt die Engine selbst.
  let r;
  try {
    r = createBob(data.players.map((p) => p.name));
    for (const rec of data.log) {
      if (rec.type === 'dart') bobThrow(r, { num: rec.hit.num, mult: rec.hit.mult });
    }
  } catch (e) {
    throw new RangeError(`Bob-Speicherstand nicht verifiziert: ${e.message}`);
  }
  for (const k of ['players', 'targetIdx', 'turn', 'dartNo', 'doublesThisVisit', 'doneThisTarget', 'log', 'finished', 'winner']) {
    if (canon(data[k]) !== canon(r[k])) throw new RangeError(`Bob-Speicherstand nicht verifiziert: ${firstDiff(data[k], r[k], k) ?? k}`);
  }
  return structuredClone(r);
}

export { BOB_START };
