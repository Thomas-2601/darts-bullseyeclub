import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';
import * as P from '../web/player-profiles.mjs';
import * as B from '../web/verified-backup.mjs';
import * as F from '../web/full-backup.mjs';
import * as R from '../web/release-safety.mjs';
const friend=(id,name=id)=>({id,name}),d=(extra={})=>({...S.fresh(),...extra});
const preview=(current,source)=>B.previewVerifiedBackup(current,{next:source});
test('existing invalid profile registry blocks boot; raw data stays available',()=>{
 const bad=d({friends:[friend('same','A'),friend('same','B')]});
 const raw=JSON.stringify(bad);let writes=0;
 const storage={getItem:()=>raw,setItem:()=>writes++};
 assert.throws(()=>R.openLocalSession(storage),/doppelte Profil-ID/);
 assert.equal(R.rawRecovery(storage),raw);assert.equal(writes,0);
});
test('active profile collision blocks load and switch, no silent identity merge',()=>{
 const bad=d({friends:[friend('local-player','Other'),friend('f','Friend')]});
 assert.throws(()=>S.load({getItem:()=>JSON.stringify(bad)}),/kollidiert/);
 assert.throws(()=>P.switchPlayer(bad,'f'),/kollidiert/);
});
test('duplicates in existing and incoming friends rejected, even if equal',()=>{
 for(const bad of [d({friends:[friend('f'),friend('f')]}),d({friends:[friend('f','A'),friend('f','B')]})]){
  const raw=JSON.stringify(bad);
  assert.throws(()=>preview(bad,d()),/doppelte Profil-ID/);
  assert.throws(()=>preview(d(),bad),/doppelte Profil-ID/);
  assert.equal(JSON.stringify(bad),raw);
 }
});
test('valid friend imported idempotently and profile switch preserves ID',()=>{
 const src=d({friends:[friend('f','Vanessa')]});
 const first=preview(d(),src);
 assert.equal(first.summary.friends.added,1);
 const second=preview(first.db,src);
 assert.equal(second.summary.friends.duplicates,1);
 assert.equal(P.switchPlayer(second.db,'f').profile.id,'f');
});
for(const [key,row] of [['trainingPrograms',{id:'x',playerId:'local-player',links:{}}],['seasonMissions',{seasonId:'x'}],['swissTournaments',{id:'x'}],['matchFollowups',{matchId:'x'}]]){
 test('duplicate '+key+' in existing or incoming list is denied without loss',()=>{
  const bad=d({[key]:[row,{...row}]}),raw=JSON.stringify(bad);
  assert.throws(()=>preview(bad,d()),/Doppelte ID/);
  assert.throws(()=>preview(d(),bad),/Doppelte ID/);
  assert.equal(JSON.stringify(bad),raw);
 });
}
test('full backup preserves a damaged original for recovery but refuses restoring duplicate keys',async()=>{
 const bad=d({seasonMissions:[{seasonId:'a'},{seasonId:'a'}]});
 const raw=JSON.stringify(await F.makeSnapshot(bad));
 await assert.rejects(F.inspectSnapshot(raw),/Doppelte ID/);
});
test('existing malformed registry does not allow create/rename that would hide the defect',()=>{
 const bad=d({friends:[{id:'p'}]});
 assert.throws(()=>P.renamePlayer(bad,'Thomas'),/ohne gültigen Namen/);
 assert.throws(()=>P.createPlayer(bad,'Thomas','t'),/ohne gültigen Namen/);
});
