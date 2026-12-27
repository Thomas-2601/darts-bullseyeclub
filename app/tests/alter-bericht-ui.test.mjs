// Seit 2.0 zählt im Vergleich nur ein Ziel, das vor dem Wurf bekannt war. Rest 32 allein ist eine Finishchance, kein Versuch auf D16.
// Matchbericht für ältere Partien und Vergleich Übung/Match in der echten Oberfläche (ohne Browser).
import test from 'node:test';import assert from 'node:assert/strict';import * as S from '../web/store.mjs';import * as M from '../modules/src/index.mjs';
const ich='local-player';
function partie(i,{legs=1,hits}={}){let a=S.newMatch({mode:501,start:'straight',end:'double',legs:{type:'firstTo',n:legs},starter:{policy:'fixed',first:0},players:[{name:'Test',bot:null},{name:'Anna',bot:null}],seed:i},[ich,'anna']);const wirf=h=>{for(const hit of h)a=S.matchAction(a,{type:'dart',hit});};for(let l=0;l<legs;l++){wirf(hits.slice(0,3));wirf(['S5','S1','S20']);wirf(hits.slice(3,6));wirf(['S5','S1','S20']);wirf(hits.slice(6));}return a;}
const A=['T20','T20','T20','T20','T20','T20','T20','T19','D12'];
test('Übung und Match: nur belegte Versuche, Abstand erst ab je 30 Darts',()=>{
 const t=(q,feld,ziel,rest=null,regel='double',dart=1)=>({quelle:q,feld,ziel,rest,regel,dart}),x=(n,f)=>Array.from({length:n},(_,i)=>f(i));
 const l=[...x(40,i=>t('training',i<20?'D16':'S16','D16')),...x(30,i=>t('match',i<6?'D16':'S8','D16',32)),...x(5,()=>t('match','S16',null,32)),t('match','D16',null,40),t('match','D16',null,32,'master'),t('match','S16','D8',32)];
 const g=M.uebungGegenMatch(l,'D16');assert.deepEqual([g.uebung.n,g.uebung.treffer,g.match.n,g.match.treffer,g.rest],[40,20,30,6,32]);assert.deepEqual(g.chancen,{n:6,treffer:1},'fünfmal S16 und einmal D16 ohne bekanntes Ziel');assert.equal(g.abstand,-30);
 assert.equal(M.uebungGegenMatch(l.slice(0,69),'D16').abstand,null,'zu wenig Matchdarts');
 const s=M.uebungGegenMatch([t('match','T20',null,501),t('training','T20','T20')],'T20');assert.deepEqual([s.match.n,s.uebung.n,s.rest],[0,1,null],'ohne erfasstes Ziel kein Versuch');
 assert.equal(M.uebungGegenMatch([],'DB').rest,50);
});
test('Ältere Partie: Bericht öffnet, Leg und Schritt wählbar, Wechsel beginnt wieder vorn',async()=>{
 let db={...S.fresh(),profile:{id:ich,name:'Test'}};
 for(const [i,o] of [[1,{legs:2,hits:A}],[2,{hits:A}]])db=S.finishMatch({...db,active:partie(i,o)},new Date(Date.now()-(5-i)*864e5).toISOString());
 const alt=db.matches[0].id,neu=db.matches[1].id,nodes=new Map(),events={},memory=new Map([[S.KEY,JSON.stringify(db)]]);
 const node=k=>{if(!nodes.has(k))nodes.set(k,{innerHTML:'',textContent:'',value:'',showModal(){this.open=true;},close(){this.open=false;}});return nodes.get(k);};
 globalThis.document={querySelector:node,addEventListener:(k,fn)=>events[k]=fn,body:{dataset:{}}};globalThis.window={addEventListener(){},scrollTo(){}};globalThis.location={hash:''};
 globalThis.localStorage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)};
 const act=(kind,value)=>events.click({target:{closest:()=>({dataset:{[kind]:value}})}}),html=()=>node('#app').innerHTML,vorher=memory.get(S.KEY);
 await import('../web/app.mjs');act('action','spiel-bericht:'+alt);
 assert.match(html(),/id="alter-bericht"/);assert.match(html(),/Entscheidend:/);assert.match(html(),/id="bericht-leg"/);assert.match(html(),/Wurfverlauf Leg 2 /);
 events.change({target:{id:'bericht-leg',value:'0'}});assert.match(html(),/Wurfverlauf Leg 1 /);
 act('action','bericht-schritt:1');assert.match(html(),/T20 · T20 · T20 = 180/);assert.match(html(),/Alles zeigen/);
 events.change({target:{id:'review-match-select',value:neu}});assert.doesNotMatch(html(),/Alles zeigen/);assert.match(html(),/Wurfverlauf Leg 1 /);assert.doesNotMatch(html(),/id="bericht-leg"/);
 act('action','an-ziel:D12');assert.match(html(),/D12: Übung und Match/);assert.match(html(),/3 Finishchancen bei Rest 24 ohne bekanntes Ziel, 3 davon in D12/);assert.equal((html().match(/Keine bestätigten Zielversuche/g)??[]).length,2);
 assert.deepEqual(JSON.parse(memory.get(S.KEY)).matches,JSON.parse(vorher).matches,'Bericht ändert keine Partie');
});
