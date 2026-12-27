// 0.15.0 AP02: Host-Gate für Stärke v3 (CPU-Stil). Prüft Freigabe, Ablehnung und Replay; v2 bleibt unverändert.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';

const players = (strength) => [{ name: 'Ich', bot: null }, { name: 'CPU', bot: 5, ...(strength ? { strength } : {}) }];
const base = { mode: 501, start: 'straight', end: 'double', legs: { type: 'firstTo', n: 1 }, sets: { type: 'firstTo', n: 1 }, starter: { policy: 'fixed', first: 0 }, botVersion: 1, seed: 11 };

test('Host-Gate: Stärke v3 mit gültigem Stil bekommt eigene Kennung', () => {
  const m = S.newMatch({ ...base, players: players(), strength: { version: 3, target: 60, seed: 5, style: 'scorer' } }, ['p', 'cpu']);
  assert.equal(m.engineVersion, S.STRENGTH_ENGINE_VERSION_V3);
  assert.equal(S.supportsReplayVersion(m.engineVersion), true);
});

test('Host-Gate: Stärke v2 bleibt auf ihrer alten Kennung', () => {
  const m = S.newMatch({ ...base, players: players(), strength: { version: 2, target: 60, seed: 5 } }, ['p', 'cpu']);
  assert.equal(m.engineVersion, S.STRENGTH_ENGINE_VERSION);
});

test('Host-Gate: unbekannter Stil, falsche Version und fremder Modus werden abgelehnt', () => {
  assert.throws(() => S.newMatch({ ...base, strength: { version: 3, target: 60, seed: 5, style: 'x' }, players: players() }, ['p', 'c']), /Computerstil unbekannt/);
  assert.throws(() => S.newMatch({ ...base, strength: { version: 5, target: 60, seed: 5 }, players: players() }, ['p', 'c']), /nicht freigegeben/);
  assert.throws(() => S.newMatch({ ...base, strength: { version: 4, target: 60, seed: 5 }, players: players() }, ['p', 'c']), /501-Sparring freigegeben/);
  assert.throws(() => S.newMatch({ ...base, mode: 301, strength: { version: 3, target: 60, seed: 5, style: 'scorer' }, players: players() }, ['p', 'c']), /freigegeben/);
});

test('Replay: v3-Match lässt sich nach Aktionen wiedergeben', () => {
  const a = S.matchAction(S.newMatch({ ...base, strength: { version: 3, target: 60, seed: 5, style: 'scorer' }, players: players() }, ['p', 'cpu']), { type: 'dart', hit: 'T20' });
  const m1 = S.replay(a);
  const m2 = S.replay(JSON.parse(JSON.stringify(a)));
  assert.ok(Array.isArray(m1.log) && m1.log.length > 0, 'Replay liefert Würfe');
  assert.equal(JSON.stringify(m1.log), JSON.stringify(m2.log));
  assert.equal(m1.players[0].remaining, m2.players[0].remaining);
});
