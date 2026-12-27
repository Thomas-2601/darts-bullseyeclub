// Startet das fertig gebaute Programm als Probefassung (eigener Name, Ordner, Ports, ohne sichtbares Fenster) und bedient es über die Prüfschnittstelle von Chrome.
import fs from 'node:fs';import path from 'node:path';import {spawn} from 'node:child_process';import {liesJson,schreibJson,warte} from './werkzeug.mjs';
import {PROBE_NAME} from '../../../desktop/src/probe.mjs';
// Der Installer erbt beim Update den offenen Prüfanschluss des alten Programms. Die neue Version braucht deshalb einen anderen.
export const ANSCHLUSS={alt:28222,neu:28223};let port=ANSCHLUSS.alt;
export const nimmAnschluss=p=>{port=p;};
// Ohne probe.mjs liefe das Programm auf den normalen Ports und stieße mit der installierten App zusammen (so geschehen am 27.12.2026).
export function verkleide(ordner){if(!fs.existsSync(path.join(ordner,'resources','app','src','probe.mjs')))throw Error('Diese Version kennt die abgeschottete Probefassung nicht und wird deshalb nicht gestartet.');const f=path.join(ordner,'resources','app','package.json');schreibJson(f,{...liesJson(f),name:'bullseyeclub-probe',productName:PROBE_NAME});}
export const profilOrdner=programm=>path.join(programm,'..','probeprofil');
export function profil(programm,o={}){const d=profilOrdner(programm);fs.mkdirSync(d,{recursive:true});schreibJson(path.join(d,'probe.json'),{debugPort:port,...o});return d;}
export async function sitzung(url){
 const ws=new WebSocket(url);await new Promise((ja,nein)=>{ws.onopen=ja;ws.onerror=()=>nein(Error('Prüfschnittstelle nicht erreichbar'));});let n=0;const o=new Map(),fehler=[];
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=o.get(m.id);o.delete(m.id);m.error?p?.nein(Error(m.error.message)):p?.ja(m.result);}else if(m.method==='Runtime.exceptionThrown')fehler.push(m.params.exceptionDetails.exception?.description??m.params.exceptionDetails.text);};
 ws.onclose=()=>{for(const p of o.values())p.nein(Error('Programm hat die Verbindung geschlossen'));o.clear();};
 return {ws,fehler,ruf:(method,params={})=>new Promise((ja,nein)=>{const id=++n;o.set(id,{ja,nein});ws.send(JSON.stringify({id,method,params}));})};
}
const hole=async p=>(await fetch('http://127.0.0.1:'+port+p,{signal:AbortSignal.timeout(1500)})).json();
export const laeuft=()=>hole('/json/version').then(()=>true,()=>false);
// Wartet auf das Programmfenster, egal wer es gestartet hat (auch der Installer nach dem Update).
export async function verbinde(programm,ms=40000){
 const t=Date.now(),f=path.join(profilOrdner(programm),'fehler.txt');let ziel;
 while(!ziel){if(fs.existsSync(f))throw Error('Programm meldet: '+fs.readFileSync(f,'utf8').slice(0,400));if(Date.now()-t>ms)throw Error('Programmfenster erscheint nicht');
  ziel=(await hole('/json').catch(()=>[])).find(x=>x.type==='page'&&x.url.startsWith('http://127.0.0.1:28086/'));if(!ziel)await warte(200);}
 const s=await sitzung(ziel.webSocketDebuggerUrl);await s.ruf('Runtime.enable');
 const js=async a=>{const e=await s.ruf('Runtime.evaluate',{expression:a,awaitPromise:true,returnByValue:true});if(e.exceptionDetails)throw Error((e.exceptionDetails.exception?.description??e.exceptionDetails.text)+'\n'+a);return e.result.value;};
 const bis=async(a,was,frist=15000)=>{const t0=Date.now();for(;;){const v=await js(a).catch(()=>null);if(v)return v;if(Date.now()-t0>frist)throw Error('Nicht eingetreten: '+was);await warte(80);}};
 await bis("document.readyState==='complete'&&!!document.querySelector('#app')?.innerHTML",'Oberfläche geladen');
 return {js,bis,ruf:s.ruf,fehler:s.fehler,async beende(){const b=await sitzung((await hole('/json/version')).webSocketDebuggerUrl);b.ruf('Browser.close').catch(()=>{});for(let i=0;i<100&&await laeuft();i++)await warte(100);if(await laeuft())throw Error('Programm lässt sich nicht beenden');}};
}
export async function starte(exe){
 if(await laeuft())throw Error('Es läuft schon eine Probefassung (Port '+port+').');
 const programm=path.dirname(exe);fs.rmSync(path.join(profilOrdner(programm),'fehler.txt'),{force:true});
 const tmp=path.join(programm,'..','tmp');fs.mkdirSync(tmp,{recursive:true}); // eigener Zwischenordner, auch für geladene Installer
 const env={...process.env,TEMP:tmp,TMP:tmp};delete env.ELECTRON_RUN_AS_NODE;const k=spawn(exe,[],{cwd:programm,env,stdio:'ignore',windowsHide:true});let ende=null;const zu=new Promise(r=>k.once('exit',c=>r(ende=c)));k.once('error',()=>{});
 try{const s=await verbinde(programm);return {...s,kind:k,async beende(){await s.beende();return Promise.race([zu,warte(8000).then(()=>'hängt')]);}};}
 catch(e){if(ende===null)k.kill();throw e;}
}
// Kurzer Rundgang durch das ausgepackte Programm aus dem Installer.
export async function rundgang(ordner,version){
 verkleide(ordner);const d=profil(ordner);const exe=path.join(ordner,'BullseyeClub.exe'),s=await starte(exe);let code;const seiten=[];
 try{
  const ist=await s.js("import('./release-safety.mjs').then(m=>m.APP_VERSION)");if(ist!==version)throw Error('Programm zeigt Version '+ist+' statt '+version);
  const l=await s.js("import('./navigation.mjs').then(m=>m.groups.flatMap(g=>g[1]))");
  for(const p of l){await s.js(`location.hash=${JSON.stringify(p)}`);await warte(120);const t=await s.js("document.querySelector('#app').innerText.trim().length");if(t<20)throw Error('Seite „'+p+'“ ist leer');seiten.push(p);}
  const leer=await s.js("Promise.all([...document.querySelectorAll('#app img')].map(i=>{i.loading='eager';return i.decode().then(()=>null,()=>i.src);})).then(l=>l.filter(Boolean))");if(leer.length)throw Error('Handbuchbilder fehlen: '+leer.join(', '));
  if((await fetch('http://127.0.0.1:28091/rig')).status!==200)throw Error('Kamera-Labor antwortet nicht');
  if(s.fehler.length)throw Error('Fehler in der Oberfläche: '+s.fehler[0]);
 }finally{code=await s.beende().catch(e=>e.message);}
 if(code!==0)throw Error('Programm endet nicht sauber: '+code);
 fs.rmSync(d,{recursive:true,force:true,maxRetries:5,retryDelay:200});return {seiten:seiten.length};
}
