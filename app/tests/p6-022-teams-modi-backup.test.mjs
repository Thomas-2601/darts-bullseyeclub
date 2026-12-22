// 0.22.0 AP01: Teamspiele und Modus-Partien werden additiv wiederhergestellt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';
import * as B from '../web/verified-backup.mjs';

const date = '2026-12-20T11:00:00Z';
import * as T from '../web/team-match.mjs';
import * as V from '../web/modes.mjs';
const team = (id, extra = {}) => {
 let a=T.newTeam({id,teams:[{name:'A',players:['A1','A2']},{name:'B',players:['B1','B2']}],playerIds:['a1','a2','b1','b2'],options:{mode:101,start:'straight',end:'double',legs:{type:'firstTo',n:1},sets:{type:'firstTo',n:1},seed:7}});
 for(const hit of ['T20','S1','D20'])a=T.teamAction(a,{type:'dart',hit});
 return {...T.finishTeam({active:a},date).teamMatches[0],...extra};
};
const mode=id=>{
 let a=V.newMode({id,game:'atc-standard',seed:42,players:[{name:'Thomas',bot:null}],playerIds:['local-player']});
 for(const hit of [...Array.from({length:20},(_,i)=>'S'+(i+1)),'DB'])a=V.modeAction(a,{type:'dart',hit});
 return V.finishMode({active:a},date).modeMatches[0];
};
const preview = (source, current = S.fresh()) => B.previewVerifiedBackup(current, { next: source });

test('Teamspiele werden übernommen und beim zweiten Import als Duplikate gezählt', () => {
  const src = { ...S.fresh(), teamMatches: [team('t1'), team('t2')] };
  const first = preview(src);
  assert.equal(first.summary.teamMatches.added, 2);
  assert.equal(first.db.teamMatches.length, 2);
  const again = preview(src, first.db);
  assert.equal(again.summary.teamMatches.duplicates, 2);
  assert.equal(again.db.teamMatches.length, 2);
});

test('Modus-Partien werden übernommen und nicht doppelt gespeichert', () => {
  const src = { ...S.fresh(), modeMatches: [mode('m1')] };
  const first = preview(src);
  assert.equal(first.summary.modeMatches.added, 1);
  const again = preview(src, first.db);
  assert.equal(again.db.modeMatches.length, 1);
});

test('gleiche ID mit anderem Inhalt ist ein Konflikt', () => {
  const current = { ...S.fresh(), teamMatches: [team('t1')] };
  const src = { ...S.fresh(), teamMatches: [team('t1', { teams: ['X', 'Y'] })] };
  assert.throws(() => preview(src, current), /ID-Konflikt: teamMatches t1/);
});

test('ungültiges Datum wird abgelehnt', () => {
  const src = { ...S.fresh(), teamMatches: [{ id: 't9', date: 'kaputt' }] };
  assert.throws(() => preview(src), /Ungültiger Eintrag: teamMatches/);
});

test('übernommene Teamspiele erscheinen nicht mehr als übersprungen', () => {
  const r = preview({ ...S.fresh(), teamMatches: [team('t1')] });
  assert.equal(r.skipped.teamMatches, undefined);
});

test('unvollständige Teamspielattrappe wird nicht übernommen',()=>assert.throws(()=>preview({...S.fresh(),teamMatches:[{id:'fake',date,teams:['A','B']}]})));
test('manipulierter Sieger und Dartanzahl werden abgelehnt',()=>{
 assert.throws(()=>preview({...S.fresh(),teamMatches:[team('t1',{winner:1})]}),/Replay/);
 assert.throws(()=>preview({...S.fresh(),modeMatches:[{...mode('m1'),darts:1}]}),/Replay/);
});
test('doppelte eingehende Team-ID wird abgelehnt',()=>assert.throws(()=>preview({...S.fresh(),teamMatches:[team('t1'),team('t1')]}),/doppelte ID/));
