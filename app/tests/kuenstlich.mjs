// Künstlicher Spieler für Tests, Bildschirmfotos und das Prüfpaket. Alle Daten entstehen aus einem festen Startwert, nichts davon ist echt.
import * as M from '../modules/src/index.mjs';
import * as S from '../web/store.mjs';
import * as E from '../engine/src/engine/index.js';
export const zufall=s=>()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};
const rund=n=>Math.round(n*10)/10;
/** Wurf auf ein Ziel: Zielmitte + Versatz + Streuung (Normalverteilung), Feld aus der Stelle. */
export function wurfAuf(ziel,rnd,{sigma=22,versatz=[0,0]}={}){
 const c=M.targetCenterMm(ziel),r=sigma*Math.sqrt(-2*Math.log(1-rnd())),w=2*Math.PI*rnd(),pos={x:rund(c.x+versatz[0]+r*Math.cos(w)),y:rund(c.y+versatz[1]+r*Math.sin(w))};
 return {pos,hit:Math.hypot(pos.x,pos.y)>170?'MISS':M.fieldAtPoint({x:pos.x,y:-pos.y})};
}
/** Übungen und 501-Partien samt Wurfarchiv. bis: letzter Tag. tage: Länge der Vorgeschichte. koennen(t 0…1, ziel) → {sigma,versatz}. */
export function kuenstlich({id='ich',gegner='v',bis=Date.now(),tage=84,start=20261227,jeWoche=5,partien=16,ziele=['T20','D20','T19','D16','high','D10','D8','T18'],darts=30,koennen=(t,z)=>({sigma:z[0]==='D'?24-5*t:26-7*t,versatz:z==='D20'?[0,9-3*t]:z==='T20'?[-7+3*t,-3]:[2,0]}),ohnePosition=.03}={}){
 const rnd=zufall(start),training=[],wuerfe=[],matches=[],tag=864e5,anfang=bis-tage*tag;let nr=0;
 const zeile=(w,t,x)=>{const ohne=rnd()<ohnePosition;wuerfe.push({id:'k:'+(++nr),t:new Date(t).toISOString(),hit:w.hit,pos:ohne?null:w.pos,spieler:id,aufnahme:null,dart:null,kal:'0/0',quelle:'autodarts',rev:0,...x});};
 let k=0;for(let d=0;d<tage;d++){if((d%7)>=jeWoche)continue;for(let q=0;q<2;q++){
  const z=ziele[k++%ziele.length],t0=anfang+d*tag+q*18e5,f=d/tage,hoch=z==='high',ziel=hoch?null:z,n=hoch?30:darts,sid='t'+k,ev=[];
  let s=hoch?M.createSession('high-score',{id:sid,playerId:id,seed:k,startedAt:new Date(t0).toISOString(),options:{rounds:10}}):M.createSession('segment',{id:sid,playerId:id,seed:k,startedAt:new Date(t0).toISOString(),options:{target:ziel,limit:n}});
  for(let i=0;i<n;i++){const w=wurfAuf(ziel??'T20',rnd,koennen(f,ziel??'T20'));ev.push({hit:w.hit});zeile(w,t0+(i+1)*8000,{art:'training',sitzung:sid,spiel:s.mode,nr:i+1,dart:i%3+1,...(ziel?{ziel}:{})});}
  training.push(M.completeSession({...s,events:ev},new Date(t0+n*9000).toISOString()));}}
 for(let p=0;p<partien;p++){
  const t0=anfang+(p+.6)*tage/partien*tag,f=p/partien,a=S.newMatch({mode:501,start:'straight',end:'double',legs:{type:'bestOf',n:3},sets:{type:'firstTo',n:1},starter:{policy:'alternate',first:p%2},players:[{name:'Ich',bot:null},{name:'Ben',bot:null}],seed:p+1},[id,gegner]);
  const L=S.matchLaeufer({...a,id:'m'+p}),actions=[],positions=[];let i=0;
  while(!L.stand().finished&&i<2000){const m=L.stand(),wer=E.currentIndex(m),rest=m.players[wer].remaining,ziel=zielFuer(rest),w=wurfAuf(ziel,rnd,wer?{sigma:27}:koennen(f,ziel));const x={type:'dart',hit:w.hit,...(wer===0&&rest<=40&&rnd()<.5?{aim:ziel}:{})};L.tu(x);actions.push(x);i++;
   if(!wer){zeile(w,t0+i*7000,{art:'match',sitzung:'m'+p,spiel:'501',nr:i,rest});if(wuerfe.at(-1).pos)positions.push({n:i,ref:wuerfe.at(-1).id,hit:w.hit,x:w.pos.x,y:w.pos.y,src:'ad'});}}
  matches.push({id:'m'+p,playerIds:[id,gegner],date:new Date(t0+i*7000).toISOString(),record:E.toRecord(L.stand()),replayProof:{engineVersion:a.engineVersion,options:a.options,actions},positions});
 }
 return {training,matches,wuerfe:wuerfe.sort((a,b)=>a.t.localeCompare(b.t))};
}
export function zielFuer(r){if(r===50)return 'DB';if(r<=40&&r%2===0&&r>=2)return 'D'+r/2;if(r<41)return 'S'+(r>32?r-32:r>16?r-16:r>8?r-8:1);if(r<=60)return 'S'+(r-40);return 'T20';}
