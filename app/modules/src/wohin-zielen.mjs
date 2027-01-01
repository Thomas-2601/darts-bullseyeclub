// Wohin zielen: Welche Stelle der Scheibe bringt mit der eigenen Streuung die meisten Punkte?
// Die gemessenen Abstände der eigenen Darts zu ihrer Gruppenmitte werden an jede Stelle der Scheibe verschoben und dort gewertet.
// Gedanke dahinter: Tibshirani, Price, Taylor, „A statistician plays darts“ (2011). Keine angenommene Verteilung, nur leichte Glättung.
import {istOrt,linien,zielVon} from './trefferkarte.mjs';
import {targetCenterMm,BOARD_ORDER} from './miss-analysis.mjs';
import {sektorAnStelle} from './aussenwurf.mjs';
export const ZIELEN_REGELN=Object.freeze({minDarts:60,minGruppe:9,maxDarts:600,klar:2.6,rasterMm:4,weitMm:200,stufen:[.7,.74,.78,.82,.86,.9,.93,.96,.98,.995]});
// Doppel bleiben außen vor: Dort zählt der Treffer, nicht die Punktzahl, und viele zielen dort bewusst nach außen.
const zumPunkten=z=>/^(?:[ST]?\d+|DB|SB)$/.test(z??'');
const punkteAn=(x,y)=>{const r=Math.hypot(x,y);if(r>170)return 0;if(r<=6.35)return 50;if(r<=15.9)return 25;const z=sektorAnStelle({x,y}).zahl;return r>=162?2*z:r>=99&&r<=107?3*z:z;};
/** Abstände zur Gruppenmitte, je Einheit und Ziel. Wer in einer Einheit immer gleich zielt, braucht dafür keinen bekannten Zielpunkt. */
export function eigeneStreuung(wuerfe,R=ZIELEN_REGELN){
 const g=new Map();for(const w of wuerfe){const z=zielVon(w);if(!zumPunkten(z)||!istOrt(w.pos))continue;const k=w.partie+'|'+z;(g.get(k)??g.set(k,[]).get(k)).push(w.pos);}
 const gruppen=[...g.values()].filter(l=>l.length>=R.minGruppe),out=[];
 for(const l of gruppen){const mx=l.reduce((a,p)=>a+p.x,0)/l.length,my=l.reduce((a,p)=>a+p.y,0)/l.length,f=Math.sqrt(l.length/(l.length-1));for(const p of l)out.push({x:(p.x-mx)*f,y:(p.y-my)*f});}
 return {abstaende:out.slice(-R.maxDarts),einheiten:gruppen.length,n:Math.min(out.length,R.maxDarts)};
}
export function wohinZielen(wuerfe,R=ZIELEN_REGELN){
 const {abstaende:o,einheiten,n}=eigeneStreuung(wuerfe,R);if(n<R.minDarts)return {genug:false,n,fehlen:R.minDarts-n,einheiten};
 const sx=Math.sqrt(o.reduce((a,p)=>a+p.x*p.x,0)/n),sy=Math.sqrt(o.reduce((a,p)=>a+p.y*p.y,0)/n),h=Math.min(16,Math.max(2,Math.sqrt(sx*sy)*n**(-1/6))),fx=1/Math.hypot(1,h/sx),fy=1/Math.hypot(1,h/sy),d=o.map(p=>({x:p.x*fx,y:p.y*fy}));
 // Punktefeld der Scheibe, weich gerechnet
 const q=2,H=110,N=2*H+1,rk=Math.ceil(3*h/q),kern=Array.from({length:2*rk+1},(_,i)=>Math.exp(-(((i-rk)*q/h)**2)/2)),ks=kern.reduce((a,b)=>a+b,0);let s=new Float64Array(N*N);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++)s[j*N+i]=punkteAn((i-H)*q,(j-H)*q);
 for(const quer of [true,false]){const z=new Float64Array(N*N);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const v=s[j*N+i];if(v)for(let k=-rk;k<=rk;k++){const a=quer?i+k:i,b=quer?j:j+k;if(a>=0&&a<N&&b>=0&&b<N)z[b*N+a]+=v*kern[k+rk]/ks;}}s=z;}
 const an=(x,y)=>{const i=Math.round(x/q)+H,j=Math.round(y/q)+H;return i<0||j<0||i>=N||j>=N?0:s[j*N+i];},je=c=>d.map(p=>an(c.x+p.x,c.y+p.y)),mittel=l=>l.reduce((a,b)=>a+b,0)/l.length;
 const r=R.rasterMm,halb=Math.ceil(R.weitMm/r)+1,M=2*halb+1,g=new Float64Array(M*M);let k=0;
 for(let j=1;j<M-1;j++)for(let i=1;i<M-1;i++){const x=(i-halb)*r,y=(j-halb)*r;if(Math.hypot(x,y)>R.weitMm)continue;let a=0;for(const p of d)a+=an(x+p.x,y+p.y);g[j*M+i]=a/n;if(g[j*M+i]>g[k])k=j*M+i;}
 const ort={x:(k%M-halb)*r,y:(Math.floor(k/M)-halb)*r},rr=Math.hypot(ort.x,ort.y),ring=rr<=6.35?'DB':rr<=15.9?'SB':rr<99?'innen':rr<=107?'T':rr<162?'aussen':'D';
 const felder=[...BOARD_ORDER.map(z=>'T'+z),'DB'].map(feld=>{const l=je(targetCenterMm(feld));return {feld,l,punkte:3*mittel(l)};}).sort((a,b)=>b.punkte-a.punkte),t20=felder.find(x=>x.feld==='T20'),erster=felder[0];
 const dif=erster.l.map((v,i)=>v-t20.l[i]),m=mittel(dif),se=Math.sqrt(dif.reduce((a,v)=>a+(v-m)**2,0)/(n-1)/n);
 return {genug:true,n,einheiten,breite:sx,hoehe:sy,beste:{...ort,punkte:3*g[k],zahl:sektorAnStelle(ort).zahl,ring},felder:felder.map(({feld,punkte})=>({feld,punkte})),empfehlung:{feld:erster.feld,mehr:3*m,klar:erster.feld!=='T20'&&se>0&&m/se>=R.klar},
  stufen:R.stufen.map(anteil=>({anteil,ringe:linien(g,M,anteil*g[k]).map(l=>l.map(([x,y])=>[(x-halb)*r,(y-halb)*r]))}))};
}
