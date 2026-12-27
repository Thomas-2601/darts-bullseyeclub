// Prüfstand für die echte Oberfläche: Chrome ohne Fenster, echter App-Server, simuliertes Autodarts. Keine Zusatzpakete.
// Jedes Szenario bekommt eigenen Server, eigenes Datenverzeichnis und eigenes Browserprofil. Das echte Autodarts wird nie angesprochen.
import http from 'node:http';import os from 'node:os';import fs from 'node:fs';import path from 'node:path';
import {spawn} from 'node:child_process';import {fileURLToPath} from 'node:url';
import {startAll} from '../../src/launcher.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..','..','..');
const CHROME=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/google-chrome','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean).find(p=>fs.existsSync(p));
export const pause=ms=>new Promise(r=>setTimeout(r,ms));
const PO={T20:[1,103],S20:[2,130],S5:[-35,125],D16:[-140,-90],T19:[-32,-98],S1:[40,120],S19:[-40,-120],D20:[0,166]};
// Mitte des Feldes, y nach oben. Das echte Autodarts nennt zu jedem Treffer eine Position.
const RING=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
function ort(n){if(n==='DB')return [0,0];if(n==='SB')return [0,11];const m=/^([SDT])(\d+)$/.exec(n);if(!m)return null;const r={S:130,D:166,T:103}[m[1]],w=RING.indexOf(+m[2])*Math.PI/10;return [Math.round(r*Math.sin(w)),Math.round(r*Math.cos(w))];}
export const dart=(n,i=0,dx=0,dy=0)=>{const p=PO[n]??ort(n);return {segment:{name:n==='MISS'?'Outside':n},...(p?{coords:{x:p[0]+i*5+dx,y:p[1]+dy}}:{})};};
export async function browser(){
 if(!CHROME)throw Error('Kein Chrome oder Edge gefunden');
 const profil=fs.mkdtempSync(path.join(os.tmpdir(),'bec-chrome-'));
 const kind=spawn(CHROME,['--headless=new',/* wie im Programm: verdeckte Fenster laufen ungebremst */'--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--remote-debugging-port=0','--user-data-dir='+profil,'--no-first-run','--no-default-browser-check','--disable-extensions','--mute-audio','--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1','about:blank'],{stdio:['ignore','ignore','pipe']});
 const ws=await new Promise((ja,nein)=>{let t='';const z=setTimeout(()=>nein(Error('Chrome startet nicht: '+t.slice(0,300))),15000);kind.stderr.on('data',d=>{t+=d;const m=/ws:\/\/\S+/.exec(t);if(m){clearTimeout(z);ja(new WebSocket(m[0]));}});});
 await new Promise((ja,nein)=>{ws.onopen=ja;ws.onerror=()=>nein(Error('CDP-Verbindung fehlgeschlagen'));});
 let n=0;const offen=new Map(),hoerer=new Map();
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const o=offen.get(m.id);offen.delete(m.id);m.error?o?.nein(Error(m.error.message)):o?.ja(m.result);}else hoerer.get(m.sessionId)?.(m);};
 const ruf=(method,params={},sessionId)=>new Promise((ja,nein)=>{const id=++n;offen.set(id,{ja,nein});ws.send(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})}));});
 async function kontext(){
  const {browserContextId}=await ruf('Target.createBrowserContext');
  async function seite(url,{breite=1366,hoehe=768,faktor=1,vorher=''}={}){
   const {targetId}=await ruf('Target.createTarget',{url:'about:blank',browserContextId});
   const {sessionId}=await ruf('Target.attachToTarget',{targetId,flatten:true}),r=(m,p)=>ruf(m,p,sessionId),fehler=[];
   hoerer.set(sessionId,m=>{
    if(m.method==='Runtime.exceptionThrown')fehler.push(m.params.exceptionDetails.exception?.description??m.params.exceptionDetails.text);
    if(m.method==='Page.javascriptDialogOpening')r('Page.handleJavaScriptDialog',{accept:true}).catch(()=>{});
   });
   await r('Page.enable');await r('Runtime.enable');
   const groesse=(b,h,f=1)=>r('Emulation.setDeviceMetricsOverride',{width:b,height:h,deviceScaleFactor:f,mobile:false});
   await groesse(breite,hoehe,faktor);
   if(vorher)await r('Page.addScriptToEvaluateOnNewDocument',{source:vorher});
   const js=async a=>{const e=await r('Runtime.evaluate',{expression:a,awaitPromise:true,returnByValue:true});if(e.exceptionDetails)throw Error((e.exceptionDetails.exception?.description??e.exceptionDetails.text)+'\n'+a);return e.result.value;};
   const warte=async(a,was=a,ms=8000)=>{const t=Date.now();for(;;){let v=null;try{v=await js(a);}catch(e){if(Date.now()-t>ms)throw e;}if(v)return v;if(Date.now()-t>ms)throw Error('Nicht eingetreten: '+was+'\nKlärung: '+await js("document.querySelector('#klaerung')?.innerText")+'\nSeite: '+String(await js("document.querySelector('#app')?.innerText")).slice(0,600));await pause(40);}};
   const s={js,warte,groesse,fehler,ruf:r,
    lade:async u=>{await r('Page.navigate',{url:u});await pause(150);await warte("document.readyState==='complete'&&!!document.querySelector('#app')?.innerHTML",'Seite geladen');},
    neuLaden:async()=>{await js("window.__alt=1");await r('Page.reload');await warte("!window.__alt&&!!document.querySelector('#app')?.innerHTML",'neu geladen');},
    text:sel=>js(`document.querySelector(${JSON.stringify(sel)})?.innerText??''`),
    klick:async sel=>{const p=await warte(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e||e.disabled)return null;e.scrollIntoView({block:'center'});const b=e.getBoundingClientRect();return b.width?{x:b.x+b.width/2,y:b.y+b.height/2}:null;})()`,'klickbar: '+sel);for(const type of ['mousePressed','mouseReleased'])await r('Input.dispatchMouseEvent',{type,...p,button:'left',clickCount:1});},
    aktion:a=>s.klick(`[data-action="${a}"]`),
    db:()=>js("JSON.parse(localStorage.getItem('darts-tracker-next-v1'))"),
    bild:async(datei,ganz=false)=>{const b=await r('Page.captureScreenshot',{format:'png',captureBeyondViewport:ganz,...(ganz?{clip:{...(await r('Page.getLayoutMetrics')).cssContentSize,scale:1}}:{})});fs.mkdirSync(path.dirname(datei),{recursive:true});fs.writeFileSync(datei,Buffer.from(b.data,'base64'));},
    zu:()=>ruf('Target.closeTarget',{targetId})};
   if(url)await s.lade(url);return s;
  }
  return {seite};
 }
 return {kontext,async zu(){ruf('Browser.close').catch(()=>{});if(kind.exitCode===null)await new Promise(r=>{kind.once('exit',r);setTimeout(r,5000);});if(kind.exitCode===null)kind.kill();kind.stderr.destroy();ws.close();try{fs.rmSync(profil,{recursive:true,force:true,maxRetries:3});}catch{}}};
}
export async function app({interval=150,testversion=false}={}){
 let liste=[],weg=false,status='Throw';
 const ad=http.createServer((q,s)=>{if(weg){q.socket.destroy();return;}s.setHeader('Content-Type','application/json');s.end(JSON.stringify({connected:true,running:true,status,throws:liste}));});
 await new Promise(r=>ad.listen(0,'127.0.0.1',r));
 const dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'bec-ui-'));
 const starte=appPort=>startAll({root,dataDir,appPort,cameraPort:0,autodartsBase:'http://127.0.0.1:'+ad.address().port,autodartsInterval:interval,syncPort:0,testversion,fetcher:async()=>{throw Error('im Test kein Internet');}});
 let srv=await starte(0);
 // Eigene Verbindung je Abfrage: Eine wiederverwendete kann der Server im selben Moment schließen, unter Last kam so ECONNRESET.
 const holt=p=>new Promise((gut,schlecht)=>http.get(new URL(p,srv.appUrl),{agent:false},a=>{let t='';a.setEncoding('utf8').on('data',x=>t+=x).on('end',()=>{try{gut(JSON.parse(t));}catch(e){schlecht(e);}}).on('error',schlecht);}).on('error',schlecht));
 const st={url:srv.appUrl,holt,dataDir,setze(l,z='Throw'){liste=l.map((x,i)=>typeof x==='string'?dart(x,i):x);status=z;},
  // Boardstand setzen und warten, bis die Quelle ihn gelesen hat
  async board(l,z){st.setze(l,z);const v=(await holt('/api/autodarts-feed/status')).polls;for(let i=0;i<100;i++){await pause(25);if((await holt('/api/autodarts-feed/status')).polls>=v+2)return;}throw Error('Quelle fragt nicht ab');},
  // Programm beenden und neu starten: gleiche Adresse, gleiche Daten, neue Quelle
  async neustart(){await srv.close();srv=await starte(Number(new URL(st.url).port));},
  async trenne(ms=600){weg=true;ad.closeAllConnections();await pause(ms);},verbinde(){weg=false;},
  async zu(){await srv.close?.();ad.closeAllConnections();ad.close();try{fs.rmSync(dataDir,{recursive:true,force:true});}catch{}}};
 return st;
}
