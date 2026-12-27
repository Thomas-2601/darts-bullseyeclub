// Außenwürfe: Fehlwurf neben dem Doppelring. Gewertet wird immer MISS mit null Punkten. Der Sektor (M1 bis M20) beschreibt nur,
// wo der Dart gelandet ist. Er kommt von Autodarts oder aus der gemessenen Stelle, sonst bleibt er unbekannt.
// Positionen: Millimeter, Mitte = Bull, x nach rechts, y nach oben.
import {BOARD_ORDER} from './miss-analysis.mjs';
export const RAND_MM=170;
// Knapp neben dem Draht dürfen Feld und Stelle abweichen. Darüber hinaus ist es ein Widerspruch.
export const TOLERANZ_MM=5,GROB_MM=15,KNAPP_MM=2;
export const AUSSENFELDER=Object.freeze(Array.from({length:20},(_,i)=>'M'+(i+1)));
const ort=p=>!!p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
export const gueltigerSektor=n=>Number.isInteger(n)&&n>=1&&n<=20;
/** Sektor in Verlängerung der Scheibe. grenze: Abstand in mm zur nächsten Sektorlinie, nachbar: Zahl hinter dieser Linie. */
export function sektorAnStelle(pos){
 if(!ort(pos))return null;
 const r=Math.hypot(pos.x,pos.y),g=((Math.atan2(pos.x,pos.y)*180/Math.PI+9)%360+360)%360,i=Math.floor(g/18)%20,rest=g-i*18,rechts=rest>9,w=rechts?18-rest:rest;
 return {zahl:BOARD_ORDER[i],radius:r,grenze:r*Math.sin(w*Math.PI/180),nachbar:BOARD_ORDER[(i+(rechts?1:19))%20]};
}
/** Was über einen Fehlwurf bekannt ist. quelle: 'autodarts' | 'position' | 'widerspruch' | null. Kein Fehlwurf: null. */
export function aussenwurf(w){
 if(!w||w.hit!=='MISS')return null;
 const gemeldet=gueltigerSektor(w.sektor)?w.sektor:null,o=sektorAnStelle(w.pos),innen=!!o&&o.radius<RAND_MM-(gemeldet?GROB_MM:TOLERANZ_MM),ausPos=o&&!innen?o.zahl:null;
 if(innen)return {sektor:null,quelle:'widerspruch',gemeldet,ausPosition:null};
 if(gemeldet){
  const passt=!ausPos||ausPos===gemeldet||(o.nachbar===gemeldet&&o.grenze<=TOLERANZ_MM);
  return passt?{sektor:gemeldet,quelle:'autodarts',gemeldet,ausPosition:ausPos}:{sektor:null,quelle:'widerspruch',gemeldet,ausPosition:ausPos};
 }
 return ausPos?{sektor:ausPos,quelle:'position',gemeldet:null,ausPosition:ausPos,...(o.grenze<KNAPP_MM?{knapp:true}:{})}:{sektor:null,quelle:null,gemeldet:null,ausPosition:null};
}
/** Feldname für die Auswertung: M20 statt MISS, wenn der Sektor bekannt ist. */
export const feldMitSektor=w=>{const a=aussenwurf(w);return a?.sektor?'M'+a.sektor:w?.hit??'MISS';};
export const SEKTOR_TEXT={autodarts:'von Autodarts gemeldet',position:'aus der Position bestimmt',widerspruch:'Feld und Position widersprechen sich'};
/** Widerspricht die Stelle dem Feld deutlich? Dann ist sie als Messwert unbrauchbar. Beispiel: Abpraller mit einer Stelle mitten im Board. */
export function stelleUnbrauchbar(hit,pos){if(!ort(pos))return true;const r=Math.hypot(pos.x,pos.y);return hit==='MISS'?r<RAND_MM-GROB_MM:r>RAND_MM+GROB_MM;}
/** Vollständigkeit einer Einheit. darts: gewertete Darts [{hit}], zeilen: Archivzeilen dieser Einheit und dieses Spielers.
 *  Geworfen = gewertet + nach Ende der Aufnahme gemeldet. Zurückgenommene Würfe stehen getrennt, sie gelten nicht als geworfen. */
export function vollstaendigkeit({darts=[],zeilen=[],dargestellt=null}){
 const gueltig=zeilen.filter(z=>!z.zurueck),spaet=gueltig.filter(z=>z.art==='nach-zugende').length,l=gueltig.filter(z=>z.art!=='nach-zugende'),mit=l.filter(z=>ort(z.pos)),miss=l.filter(z=>z.hit==='MISS'),sektor=miss.filter(z=>aussenwurf(z).sektor),nMiss=darts.filter(d=>d.hit==='MISS').length;
 return {geworfen:darts.length+spaet,gewertet:darts.length,nachEnde:spaet,mitPosition:mit.length,ohnePosition:Math.max(0,darts.length-mit.length),aussenMitSektor:sektor.length,aussenOhneSektor:Math.max(0,nMiss-sektor.length),vonHand:Math.max(0,darts.length-l.length),korrigiert:l.filter(z=>z.urspruenglich!==undefined).length,zurueckgenommen:zeilen.length-gueltig.length,dargestellt:dargestellt??mit.length,widerspruch:miss.filter(z=>aussenwurf(z).quelle==='widerspruch').length};
}
