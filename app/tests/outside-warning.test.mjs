import test from 'node:test';
import assert from 'node:assert/strict';
import {outsideBoardWarning, isOutside} from '../modules/src/outside-warning.mjs';

test('MISS-Wurf ohne Position zählt als außerhalb', () => {
  assert.equal(isOutside({hit: 'MISS'}), true);
  assert.equal(isOutside({hit: 'S20'}), false);
});

test('Wurf mit Position außerhalb des Drahts (170 mm) zählt', () => {
  assert.equal(isOutside({hit: 'S20', pos: {x: 120, y: 130}}), true);
  assert.equal(isOutside({hit: 'S20', pos: {x: 3, y: 120}}), false);
});

test('Warnung ab drei Würfen außerhalb unter den letzten zehn', () => {
  const throws = [
    {hit: 'MISS'}, {hit: 'S20'}, {hit: 'MISS'}, {hit: 'T20'}, {hit: 'MISS'},
    {hit: 'S5'}, {hit: 'S1'}, {hit: 'D1'}, {hit: 'S12'}, {hit: 'S7'},
  ];
  const r = outsideBoardWarning(throws);
  assert.equal(r.warn, true);
  assert.equal(r.count, 3);
  assert.equal(r.of, 10);
});

test('Zu wenige Würfe außerhalb: keine Warnung', () => {
  assert.equal(outsideBoardWarning([{hit: 'MISS'}, {hit: 'MISS'}, {hit: 'S1'}]).warn, false);
});

test('Ältere Würfe außerhalb des Fensters zählen nicht', () => {
  const old = [{hit: 'MISS'}, {hit: 'MISS'}, {hit: 'MISS'}];
  const recent = Array.from({length: 10}, () => ({hit: 'S1'}));
  assert.equal(outsideBoardWarning([...old, ...recent]).warn, false);
});
