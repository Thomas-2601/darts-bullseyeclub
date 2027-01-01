// Partienlager: Der Spielstand liegt in localStorage, dort ist nach rund 5 Millionen Zeichen Schluss (etwa 140 Partien 501).
// Wird er zu groß, wandern die ältesten Einträge in IndexedDB. Im Spielstand bleibt je Eintrag ein kurzer Verweis.
// Im Programm ist davon nichts zu merken: db enthält immer alle Einträge. Ein kleiner Bestand bleibt unverändert,
// damit eine ältere Version ihn vollständig lesen kann.
export const GRENZE=2_500_000,ZIEL=1_200_000,LISTEN=['matches','modeMatches','teamMatches','competitions','trainingSessionsV1','labHistory'];
const DB='bullseyeclub-partien',STORE='eintraege',KLEIN=400;
const warte=r=>new Promise((ja,nein)=>{r.onsuccess=()=>ja(r.result);r.onerror=()=>nein(r.error);});
export async function idbPartien(idb=globalThis.indexedDB){
 const auf=idb.open(DB,1);auf.onupgradeneeded=()=>auf.result.createObjectStore(STORE);const db=await warte(auf);
 return {
  lies:async refs=>{const s=db.transaction(STORE).objectStore(STORE);return new Map(await Promise.all(refs.map(async r=>[r,await warte(s.get(r))])));},
  schreibe:paare=>new Promise((ja,nein)=>{const tx=db.transaction(STORE,'readwrite',{durability:'strict'}),s=tx.objectStore(STORE);for(const [r,t] of paare)s.put(t,r);tx.oncomplete=()=>ja();tx.onerror=()=>nein(tx.error);tx.onabort=()=>nein(tx.error??Error('Abgebrochen'));})
 };
}
// Der Verweis enthält den Fingerabdruck des Inhalts. Ein geänderter Eintrag bekommt dadurch einen neuen Verweis, der alte wird nie überschrieben.
function fingerabdruck(t){let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677);}a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);return (b>>>0).toString(36)+(a>>>0).toString(36)+'.'+t.length.toString(36);}
const verweis=(liste,x,text)=>liste+':'+String(x.id??'')+'#'+fingerabdruck(text);
const refsVon=d=>LISTEN.flatMap(l=>(Array.isArray(d?.lager?.listen?.[l])?d.lager.listen[l]:[]).filter(r=>typeof r==='string'));

export function partienLager({oeffne=idbPartien}={}){
 const refs=new WeakMap(),geladen=new Map(); // Eintrag → Verweis (sicher abgelegt), Verweis → Eintrag
 let fehlend={},ablage=null,kette=Promise.resolve(),fehler='';
 const lager=async()=>ablage??=await oeffne();
 const merke=(r,x)=>{refs.set(x,r);geladen.set(r,x);};
 /** Vor dem ersten Lesen: holt die ausgelagerten Einträge. Ohne Verweise passiert nichts. */
 async function lade(roh){
  if(!roh||!roh.includes('"lager"'))return 0;
  const l=refsVon(JSON.parse(roh)).filter(r=>!geladen.has(r));if(!l.length)return 0;
  try{for(const [r,t] of await (await lager()).lies(l))if(typeof t==='string'&&r.endsWith('#'+fingerabdruck(t)))merke(r,JSON.parse(t));}
  catch(e){fehler=String(e?.message??e);}
  return l.length;
 }
 /** Gespeicherter Stand → vollständiger Stand. Fehlende Einträge bleiben als Verweis erhalten und werden gemeldet. */
 function fuellen(d){
  if(!d.lager)return d;
  const {lager:z,...voll}=d;fehlend={};
  for(const l of LISTEN){
   const plan=z.listen?.[l];if(!Array.isArray(plan))continue;
   const hier=[...(voll[l]??[])],ids=new Set(hier.map(x=>x?.id).filter(Boolean)),aus=[];
   for(const r of plan){
    if(typeof r!=='string'){if(hier.length)aus.push(hier.shift());continue;}
    const x=geladen.get(r);
    if(!x)(fehlend[l]??=[]).push(r);
    else if(!ids.has(x.id))aus.push(x); // sonst hat eine ältere Version den Eintrag neu geschrieben: der neue gilt
   }
   voll[l]=[...aus,...hier];
  }
  return voll;
 }
 /** Vollständiger Stand → Stand zum Speichern. Ohne ausgelagerte Einträge derselbe Stand. */
 function verdichte(d){
  const listen={},kurz={};
  for(const l of LISTEN){
   const a=d[l];if(!Array.isArray(a))continue;
   const plan=[...(fehlend[l]??[]),...a.map(x=>x&&typeof x==='object'&&refs.get(x)||0)];
   if(!plan.some(Boolean))continue;
   while(plan.at(-1)===0)plan.pop();
   listen[l]=plan;kurz[l]=a.filter(x=>!refs.has(x));
  }
  return Object.keys(listen).length?{...d,...kurz,lager:{v:1,listen}}:d;
 }
 const groesse=d=>JSON.stringify(verdichte(d)).length;
 /** Manche Abläufe (Import) kopieren alle Einträge. Kopien mit gleichem Inhalt gelten wieder als abgelegt. */
 function erkenne(d){let n=0;for(const l of LISTEN)for(const x of Array.isArray(d[l])?d[l]:[])if(x&&typeof x==='object'&&!refs.has(x)){const r=verweis(l,x,JSON.stringify(x));if(geladen.has(r)){refs.set(x,r);n++;}}return n;}
 /** Älteste Einträge dauerhaft ablegen, bis der Rest unter ZIEL liegt. Der Aufrufer speichert danach den Spielstand. */
 async function auslagern(d,{grenze=GRENZE,ziel=ZIEL}={}){
  let rest=groesse(d);if(rest<=grenze)return 0;
  const listen=LISTEN.map(l=>({l,offen:(d[l]??[]).filter(x=>x&&typeof x==='object'&&!refs.has(x)).map(x=>({x,t:JSON.stringify(x)}))}));
  for(const e of listen)e.summe=e.offen.reduce((n,o)=>n+o.t.length,0);
  const paare=[];
  for(const e of listen.sort((a,b)=>b.summe-a.summe))for(const o of e.offen){if(rest<=ziel)break;if(o.t.length<KLEIN)continue;paare.push([verweis(e.l,o.x,o.t),o.t,o.x]);rest-=o.t.length;}
  if(!paare.length)return 0;
  const a=await lager();await a.schreibe(paare);
  const da=await a.lies(paare.map(p=>p[0]));if(paare.some(([r,t])=>da.get(r)!==t))throw Error('Ausgelagerte Partien ließen sich nicht zurücklesen.');
  for(const [r,,x] of paare)merke(r,x);
  return paare.length;
 }
 return {
  lade,fuellen,verdichte,groesse,erkenne,
  auslagern(d,o){const p=kette.then(()=>auslagern(d,o)).then(n=>{fehler='';return n;},e=>{fehler=String(e?.message??e);throw e;});kette=p.catch(()=>{});return p;},
  status:()=>({abgelegt:geladen.size,fehlend:Object.values(fehlend).reduce((n,l)=>n+l.length,0),fehler})
 };
}
