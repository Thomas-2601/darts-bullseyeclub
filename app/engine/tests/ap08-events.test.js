// AP 08: universelle Dart-Ereignisschnittstelle (event-hub.js). Externe Quellen werden simuliert, nicht angebunden.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as H from '../src/engine/event-hub.js';
import { createMatch, currentIndex, exportMatch, throwDart, endVisit } from '../src/engine/x01.js';
import { createRng, nextRandom } from '../src/engine/rng.js';

const ts = (i) => new Date(Date.UTC(2026, 11, 20, 12, 0, i)).toISOString();

// Spielt ein Match (zwei Menschen, feste Würfe) und liefert die Ereignisse so, wie eine Quelle sie melden würde.
function recordStream(seed, matchId = 'M1', darts = 120) {
  const rng = createRng(seed);
  const src = createMatch({ mode: 501, players: [{ name: 'A' }, { name: 'B' }], seed });
  const events = [];
  let guard = 0;
  while (!src.finished && guard++ < darts) {
    const p = currentIndex(src);
    const num = 1 + Math.floor(nextRandom(rng) * 20);
    const mult = 1 + Math.floor(nextRandom(rng) * 3);
    const field = { num, mult };
    events.push({
      id: `e${events.length + 1}`, matchId, source: 'manual', player: p, visit: src.visitNo, dartNo: src.visitDarts + 1, ts: ts(events.length), field,
    });
    throwDart(src, { num, mult }, null, {});
    if (src.visitDarts === 0 && src.finished) break;
  }
  return { src, events };
}

function hubWith(events, matchId = 'M1') {
  let hub = H.createEventHub({ matchId });
  for (const e of events) {
    const r = H.ingestDartEvent(hub, e);
    hub = r.hub;
  }
  return hub;
}

test('AP08: Pflichtfelder und Punktwert werden geprüft', () => {
  const base = { id: 'x1', matchId: 'M1', source: 'cam', player: 0, visit: 1, dartNo: 1, ts: ts(0), field: { num: 20, mult: 3 } };
  const hub = H.createEventHub({ matchId: 'M1' });
  assert.equal(H.ingestDartEvent(hub, { ...base, matchId: 'ANDERS' }).status, 'rejected');
  assert.equal(H.ingestDartEvent(hub, { ...base, field: { num: 21, mult: 1 } }).status, 'rejected');
  assert.equal(H.ingestDartEvent(hub, { ...base, field: { num: 25, mult: 3 } }).status, 'rejected');
  assert.equal(H.ingestDartEvent(hub, { ...base, points: 59 }).status, 'rejected');
  assert.equal(H.ingestDartEvent(hub, { ...base, points: 60 }).status, 'accepted');
  assert.equal(H.ingestDartEvent(hub, { ...base, dartNo: 4 }).status, 'rejected');
  assert.equal(H.ingestDartEvent(hub, { ...base, ts: 'kein Datum' }).status, 'rejected');
  assert.equal(H.ingestDartEvent(hub, { ...base, unbekannt: 1 }).status, 'rejected');
  assert.equal(H.ingestDartEvent(hub, { ...base, id: 'bad id!' }).status, 'rejected');
});

test('AP08: Koordinaten nur im dokumentierten Koordinatensystem', () => {
  const base = { id: 'x1', matchId: 'M1', source: 'cam', player: 0, visit: 1, dartNo: 1, ts: ts(0), field: { num: 20, mult: 3 } };
  const hub = H.createEventHub({ matchId: 'M1' });
  const ok = H.ingestDartEvent(hub, { ...base, coords: { x: 1.5, y: -2, system: H.COORD_SYSTEM, unit: 'mm', calibrationId: 'cal-1' } });
  assert.equal(ok.status, 'accepted');
  assert.equal(ok.hub.byId.x1.coords.calibrationId, 'cal-1');
  assert.equal(H.ingestDartEvent(hub, { ...base, coords: { x: 1, y: 1, system: 'pixel', unit: 'mm' } }).status, 'rejected');
  assert.equal(H.ingestDartEvent(hub, { ...base, coords: { x: 1, y: 1, system: H.COORD_SYSTEM, unit: 'cm' } }).status, 'rejected');
  assert.equal(H.ingestDartEvent(hub, { ...base, confidence: 1.5 }).status, 'rejected');
});

test('AP08: Doppelte Ereignisse werden erkannt (id, externe ID, gleicher Platz)', () => {
  const e = { id: 'a', matchId: 'M1', source: 'cam', externalId: 'ext-9', player: 0, visit: 1, dartNo: 1, ts: ts(0), field: { num: 20, mult: 3 } };
  let hub = H.createEventHub({ matchId: 'M1' });
  hub = H.ingestDartEvent(hub, e).hub;
  assert.equal(H.ingestDartEvent(hub, e).status, 'duplicate', 'gleiche id');
  assert.equal(H.ingestDartEvent(hub, { ...e, id: 'b' }).status, 'duplicate', 'gleiche externe ID');
  assert.equal(H.ingestDartEvent(hub, { ...e, id: 'c', externalId: undefined, source: 'manual' }).status, 'duplicate', 'gleicher Wurf auf belegtem Platz');
  assert.equal(H.ingestDartEvent(hub, { ...e, id: 'd', externalId: undefined, source: 'manual', field: { num: 5, mult: 1 } }).status, 'conflict', 'anderer Wurf ohne Korrektur');
  assert.equal(hub.events.length, 1, 'Platz zählt genau einmal');
});

test('AP08: Korrektur ersetzt den Wurf, Verlauf bleibt erhalten, nur auf dem gleichen Platz', () => {
  const e = { id: 'a', matchId: 'M1', source: 'cam', player: 0, visit: 1, dartNo: 1, ts: ts(0), field: { num: 20, mult: 3 } };
  let hub = H.ingestDartEvent(H.createEventHub({ matchId: 'M1' }), e).hub;
  const fix = { ...e, id: 'fix', corrects: 'a', field: { num: 20, mult: 1 } };
  const r = H.ingestDartEvent(hub, fix);
  assert.equal(r.status, 'corrected');
  assert.equal(r.hub.bySlot['0|1|1'], 'fix');
  assert.equal(r.hub.history[0].replaced, 'a');
  assert.equal(H.ingestDartEvent(r.hub, { ...fix, id: 'fix2', corrects: 'fix' }).status, 'rejected', 'Korrektur einer Korrektur');
  assert.equal(H.ingestDartEvent(hub, { ...e, id: 'f3', corrects: 'a', dartNo: 2 }).status, 'rejected', 'anderer Platz');
  assert.equal(H.ingestDartEvent(hub, { ...e, id: 'f4', corrects: 'unbekannt' }).status, 'rejected');
});

test('AP08: Umsortierte Zustellung ergibt dieselbe Partie wie die Quelle', () => {
  for (const seed of [3, 17, 404]) {
    const { src, events } = recordStream(seed);
    const shuffled = [...events];
    const rng = createRng(seed * 13);
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(nextRandom(rng) * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const hub = hubWith(shuffled);
    const replay = createMatch({ mode: 501, players: [{ name: 'A' }, { name: 'B' }], seed });
    const res = H.applyPending(hub, replay);
    assert.equal(res.pending.length, 0, `seed ${seed}`);
    assert.deepEqual(replay.players.map((p) => p.remaining), src.players.map((p) => p.remaining), `seed ${seed}`);
    assert.equal(replay.log.length, src.log.length, `seed ${seed} Anzahl Darts`);
    assert.equal(replay.winner, src.winner, `seed ${seed} Sieger`);
  }
});

test('AP08: Lücken halten die Anwendung an; nachgelieferte Würfe setzen sie fort (Offline-Nachlieferung)', () => {
  const { src, events } = recordStream(55, 'M1', 40);
  const firstHalf = events.slice(0, 10), rest = events.slice(10);
  const replay = createMatch({ mode: 501, players: [{ name: 'A' }, { name: 'B' }], seed: 55 });
  let hub = hubWith(rest);
  let res = H.applyPending(hub, replay);
  assert.equal(res.applied.length, 0, 'ohne die ersten Würfe nichts anwendbar');
  assert.ok(res.pending.length > 0);
  hub = hubWith([...firstHalf, ...rest]);
  res = H.applyPending(hub, replay);
  assert.equal(res.pending.length, 0);
  assert.equal(replay.log.length, src.log.length);
});

test('AP08: Späte Ereignisse für bereits vergangene Aufnahmen werden gemeldet, nicht still angewendet', () => {
  const { events } = recordStream(9, 'M1', 60);
  const hub = hubWith(events);
  const replay = createMatch({ mode: 501, players: [{ name: 'A' }, { name: 'B' }], seed: 9 });
  H.applyPending(hub, replay);
  const late = { id: 'late1', matchId: 'M1', source: 'delayed', player: 0, visit: 1, dartNo: 1, ts: ts(999), field: { num: 1, mult: 1 } };
  const ingested = H.ingestDartEvent(hub, late);
  assert.equal(ingested.status, 'conflict', 'Platz ist bereits belegt, Ereignis wird nicht gespeichert');
  const res = H.applyPending(ingested.hub, replay);
  assert.equal(res.applied.length, 0);
  assert.equal(replay.log.length, events.length);
});

test('AP08: Falscher Spieler oder Dart-Lücke im Stream wird nicht angewendet', () => {
  const replay = createMatch({ mode: 501, players: [{ name: 'A' }, { name: 'B' }], seed: 2 });
  const wrong = { id: 'w1', matchId: 'M1', source: 'manual', player: 1, visit: 1, dartNo: 1, ts: ts(0), field: { num: 20, mult: 1 } };
  const res = H.applyPending(H.ingestDartEvent(H.createEventHub({ matchId: 'M1' }), wrong).hub, replay);
  assert.equal(res.applied.length, 0);
  assert.equal(res.stoppedAt.id, 'w1');
});

test('AP08: Vorzeitig beendete Aufnahme wird vor der nächsten Aufnahme geschlossen', () => {
  const ev = [
    { id: 'a1', matchId: 'M1', source: 'manual', player: 0, visit: 1, dartNo: 1, ts: ts(0), field: { num: 20, mult: 1 } },
    { id: 'b1', matchId: 'M1', source: 'manual', player: 1, visit: 2, dartNo: 1, ts: ts(1), field: { num: 1, mult: 1 } },
  ];
  // Die Aufnahme von Spieler 0 hat nur einen Dart; die Engine muss sie schließen, bevor Spieler 1 wirft.
  const replay = createMatch({ mode: 501, players: [{ name: 'A' }, { name: 'B' }], seed: 1 });
  const res = H.applyPending(hubWith(ev), replay);
  assert.equal(res.pending.length, 0, JSON.stringify(res));
  assert.equal(replay.players[0].remaining, 481);
  assert.equal(replay.players[1].remaining, 500);
});

test('AP08: Simulierte externe Quelle mit Duplikaten, Verspätung und Verbindungsabbruch', () => {
  const { src, events } = recordStream(71, 'M1', 80);
  const rng = createRng(71);
  const stream = [];
  for (const e of events) {
    stream.push(e);
    if (nextRandom(rng) < 0.2) stream.push({ ...e }); // Wiederlieferung
  }
  // Verbindungsabbruch: der Block der Mitte kommt verspätet an.
  const mid = Math.floor(stream.length / 2);
  const delayed = stream.splice(mid, 6).reverse();
  stream.push(...delayed);
  let hub = H.createEventHub({ matchId: 'M1' });
  const statuses = {};
  for (const e of stream) {
    const r = H.ingestDartEvent(hub, e);
    hub = r.hub;
    statuses[r.status] = (statuses[r.status] ?? 0) + 1;
  }
  assert.ok(statuses.duplicate > 0, 'Duplikate erkannt');
  assert.equal(hub.events.length, events.length, 'jeder Platz genau einmal');
  const replay = createMatch({ mode: 501, players: [{ name: 'A' }, { name: 'B' }], seed: 71 });
  const res = H.applyPending(hub, replay);
  assert.equal(res.pending.length, 0);
  assert.equal(JSON.stringify(exportMatch(replay).log.map((r) => r.hit)), JSON.stringify(exportMatch(src).log.map((r) => r.hit)));
});

test('AP08: Hub-Serialisierung ist stabil (Format, Version, Matchbindung)', () => {
  const hub = hubWith(recordStream(4, 'M1', 10).events);
  const again = JSON.parse(JSON.stringify(hub));
  assert.equal(again.format, H.EVENT_FORMAT);
  assert.equal(again.version, H.EVENT_VERSION);
  assert.equal(again.matchId, 'M1');
});
