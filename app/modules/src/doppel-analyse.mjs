// Doppel im Einzelnen: Wohin gehen die Fehlversuche? Jeder bestätigte Versuch liegt in genau einer Klasse.
import {BOARD_ORDER,targetCenterMm} from './miss-analysis.mjs';
import {doppelMatrix,uebungGegenMatch} from './analyse.mjs';
import {kartenKennzahlen} from './trefferkarte.mjs';
import {wilson} from './training-evidence.mjs';
export const DOPPEL_FOKUS=Object.freeze(['D20','D16','D10','D8','D5','D4']);
export const DOPPEL_FELDER=Object.freeze([...Array.from({length:20},(_,i)=>'D'+(i+1)),'DB']);
export const DOPPEL_KLASSEN=Object.freeze([['treffer','Getroffen'],['single','Single der richtigen Zahl'],['triple','Triple der richtigen Zahl'],['aussen','Außen, richtiger Sektor'],['doppelA','Nachbardoppel'],['doppelB','Nachbardoppel'],['aussenA','Außen beim Nachbarn'],['aussenB','Außen beim Nachbarn'],['feldA','Nachbarzahl innen'],['feldB','Nachbarzahl innen'],['anderes','Anderes Feld oder anderer Außensektor'],['ohne','Fehlwurf ohne bekannte Richtung']]);
/** Nachbarzahlen mit der Richtung, wie sie am Board zu sehen ist. A liegt gegen, B im Uhrzeigersinn. */
export function nachbarn(zahl){
 const i=BOARD_ORDER.indexOf(zahl),c=targetCenterMm('D'+zahl);
 return [BOARD_ORDER[(i+19)%20],BOARD_ORDER[(i+1)%20]].map(z=>{const p=targetCenterMm('D'+z),dx=p.x-c.x,dy=p.y-c.y;return {zahl:z,richtung:Math.abs(dx)>=Math.abs(dy)?dx<0?'links':'rechts':dy>0?'oben':'unten'};});
}
/** Klasse eines Versuchs auf ein Doppel. Bull hat keine Nachbarn. */
export function doppelKlasse(w,feld){
 const f=w.feld;if(f===feld)return 'treffer';
 if(feld==='DB')return f==='SB'?'single':f==='MISS'?w.sektor?'anderes':'ohne':'anderes';
 const z=+feld.slice(1),[a,b]=nachbarn(z);
 if(f==='MISS')return !w.sektor?'ohne':w.sektor===z?'aussen':w.sektor===a.zahl?'aussenA':w.sektor===b.zahl?'aussenB':'anderes';
 if(f==='SB'||f==='DB')return 'anderes';const n=+f.slice(1);
 return n===z?f[0]==='T'?'triple':'single':n===a.zahl?f[0]==='D'?'doppelA':'feldA':n===b.zahl?f[0]==='D'?'doppelB':'feldB':'anderes';
}
/** Auswertung eines Doppels aus der Wurfliste. */
export function doppelDetail(liste,feld){
 const l=liste.filter(w=>w.ziel===feld),n=l.length,zahl=feld==='DB'?null:+feld.slice(1),nb=zahl?nachbarn(zahl):[],kl=Object.fromEntries(DOPPEL_KLASSEN.map(([k])=>[k,0]));for(const w of l)kl[doppelKlasse(w,feld)]++;
 const name=k=>k==='single'&&feld==='DB'?'Bull 25':k==='single'?'S'+zahl:k==='triple'?'T'+zahl:k==='aussen'?'M'+zahl:/A$|B$/.test(k)?(k.startsWith('doppel')?'D':k.startsWith('aussen')?'M':'')+nb[k.endsWith('A')?0:1].zahl+(k.startsWith('feld')?' innen':'')+' ('+nb[k.endsWith('A')?0:1].richtung+')':k==='treffer'?feld==='DB'?'Bull 50':feld:k==='ohne'?'Ohne Richtung':'Weiter weg';
 const m=doppelMatrix(liste).find(x=>x.feld===feld),k=kartenKennzahlen(l),seite=i=>zahl?{...nb[i],n:kl[i?'doppelB':'doppelA']+kl[i?'aussenB':'aussenA']+kl[i?'feldB':'feldA']}:null;
 return {feld,versuche:n,treffer:kl.treffer,quote:n?100*kl.treffer/n:null,intervall:wilson(kl.treffer,n),klassen:DOPPEL_KLASSEN.filter(([x])=>zahl||['treffer','single','anderes','ohne'].includes(x)).map(([x])=>({id:x,name:name(x),n:kl[x],anteil:n?100*kl[x]/n:null})),
  richtigeZahl:kl.single+kl.triple,aussenRichtig:kl.aussen,seiten:zahl?[seite(0),seite(1)]:[],nachbarDoppel:kl.doppelA+kl.doppelB,karte:k,knapp:k.kante.n?{n:k.kante.klassen[0].n,von:k.kante.n,median:k.kante.median}:null,
  match:uebungGegenMatch(liste,feld),chancen:{n:m.chancen,erfolge:m.erfolge,quote:m.chancenQuote,ohneZiel:m.ohneZiel},genug:n>=30};
}
/** Alle Doppel mit Daten, Schwerpunktfelder zuerst. */
export function doppelUebersicht(liste,fokus=DOPPEL_FOKUS){const m=new Map(doppelMatrix(liste).map(x=>[x.feld,x]));return [...fokus,...DOPPEL_FELDER.filter(f=>!fokus.includes(f)&&(m.get(f).versuche||m.get(f).chancen))].map(f=>({...m.get(f),fokus:fokus.includes(f),intervall:wilson(m.get(f).treffer,m.get(f).versuche)}));}
