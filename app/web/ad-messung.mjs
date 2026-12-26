// Laufzeitmessung je Dart: vom Beginn des Abrufs, der ihn zuerst enthielt, bis er gezeichnet ist.
// Autodarts liefert keinen eigenen Zeitstempel. Die Zeit vom Einschlag bis zur Erkennung durch Autodarts ist deshalb nicht enthalten.
export const ABSCHNITTE=[['abruf','Abruf bei Autodarts','abrufStart','erkannt'],['uebergabe','Übergabe an die App','erkannt','empfangen'],['wertung','Wertung und Speichern','empfangen','gespeichert'],['anzeige','Zeichnen','gespeichert','gezeichnet'],['gesamt','Gesamt','abrufStart','gezeichnet']];
export function kennzahl(werte){const a=werte.filter(Number.isFinite).sort((x,y)=>x-y),n=a.length;if(!n)return {n:0,median:null,p95:null,max:null};
 const m=n>>1;return {n,median:n%2?a[m]:(a[m-1]+a[m])/2,p95:a[Math.ceil(.95*n)-1],max:a[n-1]};}
export function messung(max=1000){
 const m=new Map();
 return {
  start(id,z){if(m.has(id))return;m.set(id,{...z});if(m.size>max)m.delete(m.keys().next().value);},
  setze(id,feld,t=Date.now()){const x=m.get(id);if(x&&x[feld]===undefined)x[feld]=t;},
  bericht(){const alle=[...m.values()];return {wuerfe:alle.length,abschnitte:ABSCHNITTE.map(([key,label,a,b])=>{const w=alle.map(x=>x[a]!=null&&x[b]!=null?x[b]-x[a]:NaN);return {key,label,...kennzahl(w),fehlend:w.filter(v=>!Number.isFinite(v)).length};})};}
 };
}
