import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createAutodartsSource} from '../tools/autodarts-source.mjs';

// Jeder neue Wurf trägt die Zeit, zu der wir ihn gesehen haben, und die Abfragezeit mit.
test('Neuer Wurf bekommt Abfragezeit und Autodarts-Zeit, wenn vorhanden', async () => {
  let round = 0;
  const throwsByRound = [
    [],
    [{segmentName: 'T20', createdAt: '2026-12-26T20:00:00.000Z'}],
  ];
  const fetcher = async () => ({ok: true, json: async () => ({status: 'throw', throws: throwsByRound[Math.min(round++, 1)]})});
  const src = createAutodartsSource({fetcher, interval: 600000});
  await src.pollOnce();
  await src.pollOnce();
  const [ev] = src.since(0);
  assert.equal(ev.hit, 'T20');
  assert.ok(ev.at, 'Erkennungszeit');
  assert.ok(ev.pollStart, 'Abfragezeit');
  assert.equal(ev.adZeit, '2026-12-26T20:00:00.000Z');
  assert.equal(ev.pushVor, null, 'ohne Push-Meldung kein pushVor');
});

test('Ohne Zeitangabe von Autodarts bleibt adZeit leer', async () => {
  let round = 0;
  const throwsByRound = [[], [{segmentName: 'S5'}]];
  const fetcher = async () => ({ok: true, json: async () => ({status: 'throw', throws: throwsByRound[Math.min(round++, 1)]})});
  const src = createAutodartsSource({fetcher, interval: 600000});
  await src.pollOnce();
  await src.pollOnce();
  assert.equal(src.since(0)[0].adZeit, null);
});
