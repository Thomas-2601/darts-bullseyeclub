// Kleine Helfer für die Release-Werkzeuge. Keine Zusatzpakete.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {spawn} from 'node:child_process';

export const sha=d=>crypto.createHash('sha256').update(d).digest('hex');
export const shaDatei=f=>new Promise((ja,nein)=>{const h=crypto.createHash('sha256');fs.createReadStream(f).on('data',d=>h.update(d)).on('error',nein).on('end',()=>ja(h.digest('hex')));});
export const lies=f=>fs.readFileSync(f,'utf8');
export const schreib=(f,t)=>{fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,t);};
export const liesJson=(f,sonst=null)=>{try{return JSON.parse(lies(f));}catch{return sonst;}};
export const schreibJson=(f,o)=>schreib(f,JSON.stringify(o,null,1)+'\n');
export const warte=ms=>new Promise(r=>setTimeout(r,ms));
export const zeit=s=>s<60?s.toFixed(1).replace('.',',')+' s':Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')+' min';
export const mb=n=>(n/1048576).toFixed(1).replace('.',',')+' MB';
export const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

// Startet ein Programm ohne Shell. Ausgabe landet im Protokoll, bei Fehler steht ihr Ende in der Meldung.
export function lauf(exe,args=[],{cwd,env,log,erlaubt=[0],frist=15*60000}={}){
 return new Promise((ja,nein)=>{
  const k=spawn(exe,args,{cwd,env:env?{...process.env,...env}:process.env,windowsHide:true,stdio:['ignore','pipe','pipe']}),aus=[],alles=[];
  const uhr=setTimeout(()=>{alles.push(Buffer.from('\nAbbruch nach '+zeit(frist/1000)));k.kill();},frist);
  k.stdout.on('data',d=>{aus.push(d);alles.push(d);});k.stderr.on('data',d=>alles.push(d));
  k.on('error',e=>{clearTimeout(uhr);nein(Error(path.basename(exe)+' startet nicht: '+e.message));});
  k.on('close',code=>{clearTimeout(uhr);const text=Buffer.concat(alles).toString('utf8'),out=Buffer.concat(aus).toString('utf8');if(log)schreib(log,text);
   if(erlaubt!=='alle'&&!erlaubt.includes(code))return nein(Object.assign(Error(path.basename(exe)+' '+args.slice(0,3).join(' ')+' endete mit '+code+(log?' (Protokoll: '+log+')':'')+'\n'+text.trim().split('\n').slice(-12).join('\n')),{code,text}));
   ja({code,out,text});});
 });
}
export const git=async(dir,...args)=>(await lauf('git',['-C',dir,...args])).out.trimEnd();
export const gitOk=async(dir,...args)=>(await lauf('git',['-C',dir,...args],{erlaubt:'alle'})).code===0;

// Führt Schritte aus, sobald ihre Vorgänger fertig sind. Fertige Schritte eines abgebrochenen Laufs werden nur übernommen,
// wenn ihr Schlüssel (Inhalt der Eingaben) gleich ist. Nach dem ersten Fehler beginnt kein neuer Schritt.
export async function ablauf(schritte,{standDatei,melde=()=>{},uhr=()=>performance.now()}={}){
 const alt=liesJson(standDatei,{})??{},stand={},werte={},laufend=new Map();let fehler=null;
 const offen=new Map(schritte.map(s=>[s.name,s])),t0=uhr();
 const speichern=()=>{if(standDatei)schreibJson(standDatei,{...alt,...stand});};
 const starte=s=>{
  offen.delete(s.name);const a=uhr();
  laufend.set(s.name,(async()=>{
   const key=s.schluessel?await s.schluessel(werte):null,v=alt[s.name];
   if(key&&v?.ok&&v.key===key&&(!s.gueltig||await s.gueltig(v.wert))){werte[s.name]=v.wert;stand[s.name]={...v,uebernommen:true};melde({name:s.name,titel:s.titel,status:'übernommen',sekunden:0});return;}
   melde({name:s.name,titel:s.titel,status:'läuft'});
   const wert=await s.tun(werte)??null;werte[s.name]=wert;
   stand[s.name]={ok:true,key,wert,von:(a-t0)/1000,sekunden:(uhr()-a)/1000};melde({name:s.name,titel:s.titel,status:'fertig',sekunden:(uhr()-a)/1000,wert});
  })().catch(e=>{fehler??=Object.assign(e,{schritt:s.titel});stand[s.name]={ok:false,fehler:e.message,von:(a-t0)/1000,sekunden:(uhr()-a)/1000};melde({name:s.name,titel:s.titel,status:'fehler',sekunden:(uhr()-a)/1000,fehler:e.message});}).finally(()=>{laufend.delete(s.name);speichern();}));
 };
 for(;;){
  if(!fehler)for(const s of [...offen.values()])if((s.nach??[]).every(n=>n in werte))starte(s);
  if(!laufend.size)break;
  await Promise.race(laufend.values());
 }
 if(fehler)throw fehler;
 if(offen.size)throw Error('Schritte ohne erfüllbare Vorgänger: '+[...offen.keys()].join(', '));
 return {werte,stand,sekunden:(uhr()-t0)/1000};
}
