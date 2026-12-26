// Vergleich eines Autodarts-Wurfs mit der Zweitmeinung der Kamera.
// Autodarts ist die primäre Quelle. Diese Funktion verändert keine Werte, sie bewertet nur.
// Hauptkriterium ist das Feld, zusätzlich zählt der Abstand der Treffpunkte in mm (Startwert 10 mm).
export const SCHWELLE_MM=10;

const istPunkt=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);

export function vergleicheWurf({adFeld=null,adPos=null,kamFeld=null,kamPos=null,schwelleMm=SCHWELLE_MM}={}){
 if(!adFeld||!kamFeld)return {status:'unvollstaendig',feldGleich:null,abstandMm:null,markieren:false,grund:'Kein Feld von Autodarts oder der Kamera'};
 const feldGleich=adFeld===kamFeld;
 const abstandMm=istPunkt(adPos)&&istPunkt(kamPos)?Math.hypot(adPos.x-kamPos.x,adPos.y-kamPos.y):null;
 const weit=abstandMm!==null&&abstandMm>schwelleMm;
 const markieren=!feldGleich||weit;
 const grund=!feldGleich?'Feld unterschiedlich ('+adFeld+' gegen '+kamFeld+')':weit?'Treffpunkt '+abstandMm.toFixed(1)+' mm auseinander':'stimmt überein';
 return {status:markieren?'abweichend':'gleich',feldGleich,abstandMm,markieren,grund};
}

// Zählt eine Liste von Vergleichen zusammen, damit man die Trefferquote sieht.
export function zusammenfassen(vergleiche){
 const z={gesamt:vergleiche.length,gleich:0,abweichend:0,unvollstaendig:0,feldGleich:0,feldVerglichen:0};
 for(const v of vergleiche){
  if(v.status==='gleich')z.gleich++;
  else if(v.status==='abweichend')z.abweichend++;
  else z.unvollstaendig++;
  if(v.feldGleich!==null){z.feldVerglichen++;if(v.feldGleich)z.feldGleich++;}
 }
 z.feldQuote=z.feldVerglichen?z.feldGleich/z.feldVerglichen:null;
 return z;
}
