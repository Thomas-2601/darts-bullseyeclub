// Beispieldaten und Szenen für die Handbuchbilder. Alles erfunden, Zeit und Zufall sind fest: gleiche Oberfläche, gleiches Bild.
import * as S from '../../app/web/store.mjs';import * as M from '../../app/modules/src/index.mjs';import * as E from '../../app/engine/src/engine/index.js';
import {kuenstlich} from '../../app/tests/kuenstlich.mjs';
const mensch=name=>({name,bot:null}),neu=(o,ids)=>S.newMatch({mode:501,start:'straight',end:'double',legs:{type:'firstTo',n:1},sets:{type:'firstTo',n:1},starter:{policy:'fixed',first:0},seed:7,...o},ids);
const vor=(tage,h=0)=>new Date(Date.now()-tage*864e5-h*36e5).toISOString();
const basis=(x={})=>({...S.fresh(),profile:{id:'ich',name:'Anna'},friends:[{id:'v',name:'Ben'},{id:'c',name:'Cem'}],...x});
const wirf=(a,l)=>l.reduce((m,x)=>S.matchAction(m,x==='bot'?{type:'bot'}:{type:'dart',hit:x}),a);

function einheit(id,tage,mode,options,hits){const ende=vor(tage,1),start=new Date(Date.parse(ende)-hits.length*1e4).toISOString();return M.completeSession({...M.createSession(mode,{id,playerId:'ich',startedAt:start,options,seed:5}),events:hits.map(hit=>({hit}))},ende);}
function verlauf(){
 const l=[];let n=0;const r=(ziel,t,q,f)=>l.push(einheit('e'+(++n),t,'segment',{target:ziel,limit:30},Array.from({length:30},(_,i)=>(i*7+n*3)%100<q||((i*37+n*11)%100)<q?ziel:f)));
 for(const [i,t] of [50,46,42,38,34,30].entries())r('D16',t,14+i,'S16');for(const t of [24,20,16,12,8,4])r('D16',t,8,'S16');for(const t of [48,44,40,36,32])r('D20',t,8,'S20');for(const t of [23,17,13,9,5,3])r('D20',t,24,'S20');
 for(const t of [21,14,7,2])l.push(einheit('h'+t,t,'high-score',{rounds:10},Array.from({length:30},(_,i)=>['T20','S20','S5','S20','S1','S20','T20','S20'][(i*3+t)%8])));
 for(const t of [19,11,6])l.push(einheit('t'+t,t,'ton-hunt',{threshold:100,rounds:10},Array.from({length:30},(_,i)=>(i+t)%5<2?'T20':'S20')));
 return l;
}
const plan=(training,o)=>M.createProgram({training},{playerId:'ich',asOf:new Date().toISOString(),programId:'plan1',weeks:4,days:[1,2,3,4,5,6,7],minutes:30,goal:'auto',dynamisch:true,...o});
let z=7;const r=()=>(z=(z*48271)%2147483647)/2147483647;
function spiel(id,legs=2){
 let a={...neu({players:[mensch('Anna'),mensch('Ben')],legs:{type:'firstTo',n:legs},starter:{policy:'alternate',first:0},seed:1},['ich','g1']),id};
 for(let i=0;i<900;i++){const m=S.replay(a);if(m.finished)break;const p=E.currentPlayer(m),g=E.currentIndex(m)?.38:.44;let h;
  if(p.remaining<=40&&p.remaining%2===0)h=r()<g*.55?'D'+p.remaining/2:r()<.5?'S'+p.remaining/2:'MISS';else if(p.remaining<=60)h=p.remaining>40?'S'+Math.min(20,p.remaining-32):'S1';else h=r()<g*.6?'T20':r()<.75?'S20':r()<.5?'S1':'S5';
  a=S.matchAction(a,{type:'dart',hit:h});}
 return a;
}
const ansicht=(k,v)=>({'bullseyeclub.ansicht.ich':JSON.stringify({[k]:v})});

export function szenen(){
 z=7;const t=verlauf(),uebungsziele={ich:{'feld|D16':25}},training=basis({trainingSessionsV1:t,uebungsziele,trainingPrograms:[plan(t,{ziele:uebungsziele.ich})]});
 const matches=Array.from({length:9},(_,i)=>S.finishMatch({...basis(),active:spiel('p'+i)},vor(28-i*3)).matches.at(-1)),auswertung=basis({matches,trainingSessionsV1:t,friends:[{id:'g1',name:'Ben'}]});
 const einfach=()=>neu({players:[mensch('Anna'),mensch('Ben')]},['ich','v']);
 const zwei=wirf(neu({players:[mensch('Anna'),mensch('Maximilian Oberhuber-Lindenthal')],legs:{type:'firstTo',n:3},starter:{policy:'alternate',first:0},seed:1},['ich','g1']),['T20','T20','S20','S20','S5','T20','T20','T20','S19','T19','S7','S20','T20','S20','S20','T20','T20','S20','S20']);
 const bot=wirf(neu({players:[mensch('Anna'),{name:'Stufe 5',bot:5,type:'doubles'}],legs:{type:'firstTo',n:2},starter:{policy:'alternate',first:0},botVersion:4,seed:11},['ich','bot:5']),['T20','S20','S5','bot','T20','T20','S1','bot','S19','T19','S7','bot','T20']);
 const f=(hoehe=768)=>({breite:1366,hoehe}),rolle=sel=>({s})=>s.js(`${sel}?.scrollIntoView({block:'start'})`);
 // Zwölf Wochen eines erfundenen Spielers für Leistungscenter und Trefferbild
 const k=kuenstlich({}),lang=basis({trainingSessionsV1:k.training,matches:k.matches}),lw={'bullseyeclub.autodartsWuerfe.v1':JSON.stringify(k.wuerfe)},c=M.targetCenterMm('D16'),at=[],ar=[];
 for(const tag of [12,9,6,3]){const s=einheit('a'+tag,tag,'segment',{target:'D16',limit:15},Array.from({length:15},(_,i)=>i%5===4?'D16':'S16'));at.push(s);s.events.forEach((e,i)=>{const q=8*Math.sqrt(2*(i+.5)/15),w=i*2.4;ar.push({id:s.id+':'+i,t:s.endedAt,hit:e.hit,spieler:'ich',art:'training',sitzung:s.id,ziel:'D16',nr:i+1,pos:{x:c.x-10+q*Math.cos(w),y:c.y+q*Math.sin(w)},kal:'0/0'});});}
 const level=(tab,sel)=>async({s,pause})=>{await s.aktion('ls-tab:'+tab);await pause(200);await s.js(sel?`document.querySelector('${sel}')?.scrollIntoView({block:'start'})`:'scrollTo(0,0)');};
 return [
  {bild:'home',db:{...training,active:einfach()}},
  {bild:'play',db:basis(),seite:'play',ls:{'bullseyeclub.vorbereitung.ich':JSON.stringify({spiel:'x01',wer:'freunde',freunde:['v']})}},
  {bild:'computer',db:basis(),seite:'play',ls:{'bullseyeclub.vorbereitung.ich':JSON.stringify({spiel:'x01',wer:'computer',bots:[{art:'stufe',stufe:5}]})}},
  {bild:'spiel',db:basis({active:bot}),seite:'active'},
  {bild:'tv',db:basis({active:zwei}),seite:'active',ls:ansicht('x01','tv')},
  {bild:'klaerung',db:basis({active:einfach()}),seite:'active',tun:async({s,a,pause})=>{await s.warte("document.querySelector('#topinfo').innerText.includes('Verbunden')");await a.board(['T20']);await pause(400);await a.trenne(700);a.setze(['S5','S20']);a.verbinde();await s.warte("!!document.querySelector('.klaerung')",'Klärung');await pause(700);}},
  {bild:'korrektur',db:basis({active:wirf(einfach(),['S20'])}),seite:'active',fenster:f(780),tun:async({s,pause})=>{await s.js("document.querySelector('.sp-wurf [data-action=\"wk:0\"]').click()");await pause(200);await s.js("document.querySelector('.kor-nah [data-action=\"kf:T20\"]').click()");}},
  {bild:'matchende',db:{...auswertung,active:spiel('neu')},seite:'active',fenster:f(1000)},
  {bild:'training',db:training,seite:'training',fenster:f(1000)},
  {bild:'plan',db:training,seite:'program',fenster:f(1000)},
  {bild:'analyse',db:auswertung,seite:'stats',fenster:f(1100),tun:async({s,pause})=>{await s.js("document.querySelector('[data-action=\"an-ziel:D16\"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))");await pause(300);await s.js('scrollTo(0,0)');}},
  {bild:'auftrag',db:basis({trainingSessionsV1:at,uebungsziele:{ich:{'feld|D16':35}}}),seite:'training',fenster:f(900),ls:{'bullseyeclub.autodartsWuerfe.v1':JSON.stringify(ar)}},
  {bild:'camera',db:lang,seite:'camera',fenster:f(1000),ls:lw,tun:async({s,pause})=>{await s.js("(()=>{const e=document.querySelector('[data-tk=ziel]');e.value='D20';e.dispatchEvent(new Event('change',{bubbles:true}));})()");await pause(300);}},
  {bild:'leistung',db:lang,seite:'level',fenster:f(1150),ls:lw},
  {bild:'scoring',db:lang,seite:'level',fenster:f(1000),ls:lw,tun:level('scoring')},
  {bild:'doppel',db:lang,seite:'level',fenster:f(900),ls:lw,tun:async x=>{await level('doppel')(x);await x.s.js("[...document.querySelectorAll('.card')].find(e=>e.querySelector('h2,h3')?.innerText==='D20').scrollIntoView({block:'start'})");}},
  {bild:'anteile',db:lang,seite:'level',fenster:f(1100),ls:lw,tun:level('training')},
  {bild:'settings',db:basis(),seite:'settings',tun:rolle("[...document.querySelectorAll('.card')].find(c=>c.innerText.startsWith('Autodarts im Spiel')||c.querySelector('h2,h3')?.innerText.startsWith('Autodarts im Spiel'))")}
 ].map(x=>({fenster:f(),...x}));
}
