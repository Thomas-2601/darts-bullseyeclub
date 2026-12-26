// Autodarts-Würfe gehören zur Vollsicherung und kommen bei der Wiederherstellung zurück.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';
import * as Full from '../web/full-backup.mjs';

const rows=[
  {id:'ad-1-2026-12-26T10:00:00.000Z',t:'2026-12-26T10:00:00.000Z',seq:1,hit:'S20',pos:{x:1.5,y:-30},spieler:'p1'},
  {id:'ad-2-2026-12-26T10:00:05.000Z',t:'2026-12-26T10:00:05.000Z',seq:2,hit:'MISS',pos:null,spieler:'p1'},
];

test('Vollsicherung enthält die Autodarts-Würfe und liefert sie unverändert zurück', async () => {
  const db={...S.fresh(),autodartsWuerfe:rows};
  const snap=await Full.makeSnapshot(db);
  const v=await Full.inspectSnapshot(JSON.stringify(snap));
  assert.deepEqual(v.data.autodartsWuerfe,rows);
});

// Grenze am 27.12.2026 von 20.000 auf 60.000 angehoben, weil das Wurfarchiv nicht mehr bei 5.000 endet. Der Zweck bleibt: keine unbegrenzte Liste.
test('Zu viele Würfe in einer Sicherung werden abgelehnt', async () => {
  const many=Array.from({length:60001},(_,i)=>({id:'x'+i,t:'2026-12-26T10:00:00.000Z',seq:i,hit:'S1',pos:null,spieler:'p1'}));
  const db={...S.fresh(),autodartsWuerfe:many};
  await assert.rejects(async()=>Full.inspectSnapshot(JSON.stringify(await Full.makeSnapshot(db))),/Ungültiger Bereich autodartsWuerfe/);
});
