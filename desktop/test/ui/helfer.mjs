// Gemeinsame Vorlagen für die Oberflächentests: erzeugte Spieler, Partien und Trainingsdaten. Keine echten Daten.
import * as S from '../../../app/web/store.mjs';
import * as M from '../../../app/modules/src/index.mjs';
import {app} from './stand.mjs';
export const mensch=name=>({name,bot:null});
export const match=(o={},ids=['ich','v'],players=[mensch('Anna'),mensch('Ben')])=>S.newMatch({mode:501,start:'straight',end:'double',legs:{type:'firstTo',n:1},sets:{type:'firstTo',n:1},starter:{policy:'fixed',first:0},players,seed:7,...o},ids);
export const stand=(active,x={})=>({...S.fresh(),profile:{id:'ich',name:'Anna'},friends:[{id:'v',name:'Ben'}],active,...x});
export async function start(B,t,active,{extra={},hash='active',ls={},fenster={}}={}){
 const a=await app(),k=await B.kontext(),s=await k.seite(undefined,fenster);
 t.after(async()=>{await s.zu().catch(()=>{});await a.zu();});
 await s.ruf('Page.navigate',{url:a.url+'style.css'});await s.warte("location.pathname.endsWith('style.css')&&document.readyState==='complete'");
 await s.js(`(()=>{localStorage.clear();localStorage.setItem(${JSON.stringify(S.KEY)},${JSON.stringify(JSON.stringify(stand(active,extra)))});localStorage.setItem('bullseyeclub.welcomed','1');for(const [k,v] of Object.entries(${JSON.stringify(ls)}))localStorage.setItem(k,v);})()`);
 await s.lade(a.url+'#'+hash);await s.warte("document.querySelector('#topinfo').innerText.includes('Verbunden')",'Autodarts verbunden',20000);
 return {a,s,k,rest:()=>s.js("[...document.querySelectorAll('.scoreboard .big')].map(e=>+e.innerText)"),punkte:(...r)=>s.warte(`JSON.stringify([...document.querySelectorAll('.scoreboard .big')].map(e=>+e.innerText))===${JSON.stringify(JSON.stringify(r))}`,'Stand '+r)};
}
// Vier erzeugte Einheiten auf D16: 12 von 60 getroffen, enge Gruppe 10 mm links vom Ziel
export const coachBasis=(ids=['ich'])=>{
 const c=M.targetCenterMm('D16'),training=[],rows=[];
 for(const [j,wer] of ids.entries())for(const tag of [12,9,6,3]){
  const id='c'+j+tag,startedAt=new Date(Date.now()-tag*864e5).toISOString(),endedAt=new Date(Date.parse(startedAt)+3e5).toISOString(),events=Array.from({length:15},(_,i)=>({hit:i%5===4?'D16':'S16'}));
  training.push(M.completeSession({...M.createSession('segment',{id,playerId:wer,startedAt,options:{target:'D16',limit:15}}),events},endedAt));
  events.forEach((e,i)=>{const r=(j?34:8)*Math.sqrt(2*(i+.5)/15),w=i*2.4;rows.push({id:id+':'+i,t:endedAt,hit:e.hit,spieler:wer,art:'training',sitzung:id,ziel:'D16',pos:{x:c.x-(j?0:10)+r*Math.cos(w),y:c.y+r*Math.sin(w)},kal:'0/0'});});
 }
 return {extra:{trainingSessionsV1:training,uebungsziele:Object.fromEntries(ids.map(i=>[i,{'feld|D16':35}]))},ls:{'bullseyeclub.autodartsWuerfe.v1':JSON.stringify(rows)}};
};
