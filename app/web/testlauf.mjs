// Geführter Testdurchlauf: Zielfelder vorgeben, Darts aus der Autodarts-Anzeige vergleichen, aus Korrekturen lernen.
// Alle Positionen in Brett-mm, y nach OBEN (20 oben), wie sie aus Autodarts kommen.
import {boardHit,ORDER} from './board-input.mjs';
export const PLAN=Object.freeze(['T20','T6','T3','T11','DB']);
export const DARTS_PER_ROUND=3;
export const LIMITS=Object.freeze({minSamples:3,maxOffset:15,maxSpread:8,minShift:1.5});

export function fieldCenter(token){
 const t=String(token).toUpperCase();
 if(t==='DB')return {x:0,y:0};if(t==='SB')return {x:0,y:11};
 const m=/^([SDT])(\d{1,2})$/.exec(t),i=m?ORDER.indexOf(Number(m[2])):-1;
 if(i<0)return null;
 const r={S:134,T:103,D:166}[m[1]],a=i*18*Math.PI/180;
 return {x:r*Math.sin(a),y:r*Math.cos(a)};
}
export const tokenAt=(x,y)=>boardHit(x,-y)||'MISS';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const median=a=>{const s=[...a].sort((p,q)=>p-q),n=s.length;return n?(n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2):0;};

// Ein Dart gegen das Ziel: ok = erkannt als Zielfeld; dist = Abstand der gemeldeten Position zur Feldmitte.
export function judge(dart,target){
 const c=fieldCenter(target);
 return {hit:dart.hit,ok:String(dart.hit).toUpperCase()===target,dist:dart.pos&&c?dist(dart.pos,c):null};
}
// Was der Spieler als wahre Stelle angibt: {kind:'ok'} | {kind:'target'} | {kind:'point',x,y}
export function actualPos(fix,dart,target){
 if(!fix)return null;
 if(fix.kind==='target')return fieldCenter(target);
 if(fix.kind==='point')return {x:fix.x,y:fix.y};
 return null;
}
// Versatz (gemeldet minus wahr) als Median; nur wenn genug und stimmige Korrekturen vorliegen.
export function estimateOffset(samples){
 const s=samples.filter(x=>x.reported&&x.actual);
 if(s.length<LIMITS.minSamples)return {ok:false,n:s.length,reason:'Zu wenige Korrekturen (mindestens '+LIMITS.minSamples+' nötig).'};
 const dx=s.map(x=>x.reported.x-x.actual.x),dy=s.map(x=>x.reported.y-x.actual.y);
 const ox=median(dx),oy=median(dy),spread=median(s.map((x,i)=>Math.hypot(dx[i]-ox,dy[i]-oy)));
 if(spread>LIMITS.maxSpread)return {ok:false,n:s.length,x:ox,y:oy,spread,reason:'Die Abweichungen sind nicht einheitlich ('+spread.toFixed(1).replace('.',',')+' mm Streuung). Das ist kein fester Versatz, eher ein Kalibrierproblem.'};
 const len=Math.hypot(ox,oy);
 if(len>LIMITS.maxOffset)return {ok:false,n:s.length,x:ox,y:oy,spread,reason:'Der Versatz ist mit '+len.toFixed(0)+' mm zu groß für eine Korrektur. Bitte Kalibrierung prüfen.'};
 if(len<LIMITS.minShift)return {ok:false,n:s.length,x:ox,y:oy,spread,reason:'Die Positionen passen schon (Versatz unter '+LIMITS.minShift+' mm).',fine:true};
 return {ok:true,n:s.length,x:ox,y:oy,spread};
}
export const applyOffset=(pos,off)=>pos?{x:pos.x-(off?.x||0),y:pos.y-(off?.y||0)}:null;
// Liegen die Positionen gespiegelt (y) deutlich näher am Ziel?
export function flipBetter(rounds){
 let better=0,n=0;
 for(const r of rounds){const c=fieldCenter(r.target);if(!c)continue;for(const d of r.darts){if(!d.pos)continue;n++;if(dist({x:d.pos.x,y:-d.pos.y},c)+8<dist(d.pos,c))better++;}}
 return n>=3&&better>n/2;
}
export function summarize(rounds){
 let n=0,ok=0,ds=[];
 for(const r of rounds)for(const d of r.darts){const j=judge(d,r.target);n++;if(j.ok)ok++;if(j.dist!=null)ds.push(j.dist);}
 return {darts:n,ok,meanDist:ds.length?ds.reduce((a,b)=>a+b,0)/ds.length:null};
}
