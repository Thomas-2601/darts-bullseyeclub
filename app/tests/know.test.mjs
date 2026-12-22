import test from 'node:test';
import assert from 'node:assert/strict';
import {KNOW,TAGS,todayItem} from '../web/know.mjs';
test('Nice to know: Einträge vollständig, eindeutig, mit gültigem Thema',()=>{
  assert.ok(KNOW.length>=20);
  assert.equal(new Set(KNOW.map(k=>k.t)).size,KNOW.length);
  for(const k of KNOW){assert.ok(TAGS[k.tag],k.t);assert.ok(k.t&&k.s&&k.x.length>20,k.t);}
  const all=KNOW.map(k=>k.t).join(' ');for(const w of ['170','Mad House','Bag o','Shanghai','Ton'])assert.ok(all.includes(w),w);
  assert.equal(todayItem(new Date('2026-12-22')).t,todayItem(new Date('2026-12-22T20:00:00Z')).t);
});
