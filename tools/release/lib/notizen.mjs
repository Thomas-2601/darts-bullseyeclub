// Versionsnotizen: Grundlage ist der offene Abschnitt oben in CHANGELOG.md. Fehlt er, entstehen Vorschläge aus den Commits.
const FERTIG=/^(\d+\.\d+\.\d+) – (\d{2}\.\d{2}\.\d{4})$/;
export function abschnitte(md){
 return md.split(/^# /m).slice(1).map(b=>{const n=b.indexOf('\n'),kopf=(n<0?b:b.slice(0,n)).trim(),m=FERTIG.exec(kopf);
  return {kopf,version:m?.[1]??null,datum:m?.[2]??null,punkte:(n<0?'':b.slice(n+1)).split('\n').filter(z=>z.startsWith('- ')).map(z=>z.slice(2).trim())};});
}
// Nur ein Abschnitt ganz oben ohne fertige Version und Datum gilt als offen.
export const offen=md=>{const a=abschnitte(md)[0];return a&&!a.version&&/unver(ö|oe)ffentlicht|nicht veröffentlicht|in Entwicklung/i.test(a.kopf)?a:null;};
export const ohneOffen=md=>offen(md)?md.replace(/^# [\s\S]*?(?=^# |(?![\s\S]))/m,''):md;

export const vergleiche=(a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]-y[i];return 0;};
export function versionVorschlag(aktuell,kopf,punkte){
 const m=/^(\d+)\.(\d+)(?:\.(\d+))?\b/.exec(kopf??'');
 if(m){const v=[m[1],m[2],m[3]??0].join('.');if(vergleiche(v,aktuell)>0)return {version:v,grund:'steht im offenen Abschnitt von CHANGELOG.md'};}
 const [a,b,c]=aktuell.split('.').map(Number);
 return punkte.some(p=>/^Neue?[rs]?\b/.test(p))?{version:[a,b+1,0].join('.'),grund:'enthält neue Funktionen (Punkt beginnt mit „Neu“)'}:{version:[a,b,c+1].join('.'),grund:'nur Verbesserungen und Korrekturen'};
}
// Ein Commit kann mit Zeilen „Notiz: …“ fertige Punkte liefern, „Notiz: keine“ nimmt ihn heraus.
export function ausCommits(commits){
 const l=[];
 for(const c of commits){
  const n=[...(c.text??'').matchAll(/^Notiz:\s*(.+)$/gm)].map(m=>m[1].trim());
  if(n.some(x=>/^keine\.?$/i.test(x)))continue;
  if(n.length){l.push(...n.map(text=>({text,quelle:'Notiz'})));continue;}
  if(!c.programm||/^\d+\.\d+\.\d+:/.test(c.titel))continue;
  l.push({text:c.titel.replace(/^V?\d[\w.]*\s+(Etappe [\d./]+|Abschluss):\s*/,'').replace(/^./,x=>x.toUpperCase()).replace(/[.\s]*$/,'.'),quelle:'Commit'});
 }
 return l.filter((x,i)=>l.findIndex(y=>y.text===x.text)===i);
}
export function pruefe(punkte){
 const h=[];
 if(!punkte.length)h.push({ernst:true,text:'Keine Versionsnotizen vorhanden.'});
 for(const p of punkte){
  if(p.length>320)h.push({text:'Sehr langer Punkt: „'+p.slice(0,60)+' …“'});
  if(/\.(mjs|js|json|css)\b|\b(?=\d*[a-f])(?=[a-f]*\d)[0-9a-f]{7,40}\b|\bcommit\b|\brefactor/i.test(p))h.push({text:'Klingt technisch, bitte für Spieler formulieren: „'+p.slice(0,80)+'“'});
  if(/^(Test|Tests)\b/.test(p))h.push({text:'Beschreibt nur Tests: „'+p.slice(0,80)+'“'});
 }
 if(new Set(punkte).size!==punkte.length)h.push({text:'Ein Punkt steht doppelt.'});
 return h;
}
// Alles zusammen. commits: neueste zuletzt, {titel,text,programm,nachNotiz}
export function plane({changelog,aktuell,commits,version}){
 const o=offen(changelog),aus=ausCommits(o?commits.filter(c=>c.nachNotiz):commits),fertig=aus.filter(x=>x.quelle==='Notiz').map(x=>x.text),roh=aus.filter(x=>x.quelle==='Commit').map(x=>x.text);
 const punkte=o?[...new Set([...o.punkte,...fertig])]:[...fertig,...roh],hinweise=pruefe(punkte);
 if(!o&&roh.length)hinweise.push({text:'Notizen stammen aus Commit-Titeln. Bitte in der Vorschau lesen und bei Bedarf in CHANGELOG.md formulieren.'});
 if(o&&roh.length)hinweise.push({text:'Seit der letzten Änderung an CHANGELOG.md gab es Programmänderungen ohne eigene Notiz: '+roh.map(x=>'„'+x+'“').join(', ')});
 const v=version?{version,grund:'vorgegeben'}:versionVorschlag(aktuell,o?.kopf,punkte);
 if(!/^\d+\.\d+\.\d+$/.test(v.version))throw Error('Version im Format x.y.z angeben, nicht „'+v.version+'“.');
 if(vergleiche(v.version,aktuell)<=0)throw Error('Version '+v.version+' ist nicht neuer als '+aktuell+'.');
 if(hinweise.some(x=>x.ernst))throw Error('Es gibt nichts zu veröffentlichen: '+hinweise.find(x=>x.ernst).text+' Trage sie oben in CHANGELOG.md unter „# Unveröffentlicht“ ein.');
 return {...v,punkte,hinweise};
}
