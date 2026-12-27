// Macht aus dem geprüften Installer eine Testversion zum Doppelklicken: eigener Name, eigene Testdaten, eigene Ports, ohne Installation.
import fs from 'node:fs';import path from 'node:path';import {spawn} from 'node:child_process';import {liesJson,schreib,schreibJson,warte} from './werkzeug.mjs';
import {TEST,TEST_DATEN,TEST_NAME} from '../../../desktop/src/testversion.mjs';import {sitzung} from './probefassung.mjs';
export const TEST_EXE=TEST_NAME+'.exe',TEST_DEBUG=38222,HINWEIS='LIESMICH.txt';
const paket=d=>path.join(d,'resources','app','package.json');
export const istTestversion=d=>liesJson(paket(d))?.productName===TEST_NAME&&fs.existsSync(path.join(d,TEST_EXE));
/** Benennt ein frisch ausgepacktes Programm um. Die Programmdateien selbst bleiben unverändert, auch die Signatur. */
export function verkleideAlsTest(ordner,{version,stand}){
 fs.renameSync(path.join(ordner,'BullseyeClub.exe'),path.join(ordner,TEST_EXE));schreibJson(paket(ordner),{...liesJson(paket(ordner)),name:'bullseyeclub-testversion',productName:TEST_NAME});
 schreib(path.join(ordner,HINWEIS),['BullseyeClub Testversion '+version+' (Stand '+stand+')','','Starten: Doppelklick auf „'+TEST_EXE+'“. Es wird nichts installiert.','',
  'Getrennt von deiner normalen App:','- Alle Daten liegen hier im Ordner „'+TEST_DATEN+'“. Deine echten Partien sind nicht enthalten und werden nicht verändert.','- Eigene Ports ('+Object.values(TEST).join(', ')+'), beide Programme können gleichzeitig offen sein.','- Keine Updates. In der Kopfzeile steht „Testversion“.','',
  'Autodarts wird nur gelesen, genau wie von der normalen App. Ist beides offen, sehen beide deine Würfe. Gezählt wird nur in einem Programm, in dem ein Spiel läuft und Autodarts eingeschaltet ist.','',
  'Praxistest am Board, etwa 20 bis 30 Minuten:','1. Die normale BullseyeClub-App schließen, sonst landen die Testwürfe auch dort im Trefferbild.','2. Autodarts starten, dort auf Start drücken und diese Testversion öffnen.','3. Auf der Startseite „Praxistest öffnen“ drücken.','4. Zwei Darts werfen, stecken lassen und „Testspiel starten“ drücken.','5. Der Anleitung oben im Spiel folgen. Nach jeder Aufnahme erst die Frage beantworten, dann die Darts ziehen.','6. Nach 50 Darts und allen Schritten erscheint das Ergebnis. Die Datei liegt in „'+TEST_DATEN+'\\daten\\praxistest“.','',
  'Von vorn beginnen: Programm schließen und den Ordner „'+TEST_DATEN+'“ löschen.','Entfernen: diesen ganzen Ordner löschen.',''].join('\r\n'));
 return ordner;
}
/** Legt die neue Testversion an ihren Platz. Vorhandene Testdaten bleiben erhalten, fremde Ordner werden nie ersetzt. */
export function setzeEin(neu,ziel){
 if(!istTestversion(neu))throw Error('Das ist keine Testversion: '+neu);
 if(!fs.existsSync(ziel)||!fs.readdirSync(ziel).length){fs.rmSync(ziel,{recursive:true,force:true});fs.mkdirSync(path.dirname(ziel),{recursive:true});verschiebe(neu,ziel);return {ersetzt:false};}
 if(!istTestversion(ziel))throw Error('In '+ziel+' liegt etwas anderes. Bitte einen anderen Ordner angeben.');
 const alt=ziel+'.alt';if(fs.existsSync(alt))throw Error('Der Ordner '+alt+' ist noch da. Bitte ansehen und entfernen.');
 if(fs.existsSync(path.join(neu,TEST_DATEN)))throw Error('Die neue Testversion enthält schon Daten.');
 if(laeuft(path.join(ziel,TEST_EXE)))throw Error('Die Testversion ist noch geöffnet. Bitte schließen und erneut versuchen.');
 // Getauscht werden nur die Programmdateien. Der Ordner selbst bleibt, denn ein offenes Explorer-Fenster sperrt ihn gegen Umbenennen. Testdaten werden nicht bewegt.
 const weg=[],da=[];fs.mkdirSync(alt);
 try{for(const n of fs.readdirSync(neu)){if(fs.existsSync(path.join(ziel,n))){fs.renameSync(path.join(ziel,n),path.join(alt,n));weg.push(n);}da.push(n);verschiebe(path.join(neu,n),path.join(ziel,n));}}
 catch(e){for(const n of da)fs.rmSync(path.join(ziel,n),{recursive:true,force:true});for(const n of weg)fs.renameSync(path.join(alt,n),path.join(ziel,n));fs.rmdirSync(alt);throw Error('Die Testversion ließ sich nicht ersetzen, die alte ist unverändert: '+e.message);}
 fs.rmSync(neu,{recursive:true,force:true});fs.rmSync(alt,{recursive:true,force:true,maxRetries:5,retryDelay:200});return {ersetzt:true};
}
/** Windows lässt ein laufendes Programm nicht zum Schreiben öffnen. */
function laeuft(exe){try{fs.closeSync(fs.openSync(exe,'r+'));return false;}catch(e){if(['EBUSY','EPERM','ETXTBSY','EACCES'].includes(e.code))return true;throw e;}}
function verschiebe(a,b){try{fs.renameSync(a,b);}catch(e){if(e.code!=='EXDEV')throw e;fs.cpSync(a,b,{recursive:true});fs.rmSync(a,{recursive:true,force:true});}}
const antwortet=port=>fetch('http://127.0.0.1:'+port+'/',{signal:AbortSignal.timeout(800)}).then(()=>true,()=>false);
/** Startet die fertige Testversion einmal ohne sichtbares Fenster und prüft Trennung, Kennzeichnung und alle Seiten. */
async function absturzprobe(ordner,env){
 // Harter Abschuss wie bei einem Stromausfall: Nach sechs Sekunden muss der Stand auf der Platte sein. Mehrere Änderungen vorher, weil Chromium die ersten sofort schreibt und danach bremst.
 const start=()=>{const k=spawn(path.join(ordner,TEST_EXE),['--remote-debugging-port='+TEST_DEBUG],{cwd:ordner,env,stdio:'ignore',windowsHide:true});return {k,zu:new Promise(r=>{k.once('exit',r);k.once('error',r);})};};
 const seite=async({k})=>{for(const t=Date.now();;){if(k.exitCode!==null||Date.now()-t>40000)throw Error('Absturzprobe: Fenster erscheint nicht');const z=(await fetch('http://127.0.0.1:'+TEST_DEBUG+'/json',{signal:AbortSignal.timeout(1500)}).then(r=>r.json()).catch(()=>[])).find(x=>x.type==='page'&&x.url.startsWith('http://127.0.0.1:'+TEST.app+'/'));if(z){const s=await sitzung(z.webSocketDebuggerUrl);const js=async a=>{const e=await s.ruf('Runtime.evaluate',{expression:a,returnByValue:true});if(e.exceptionDetails)throw Error('Absturzprobe: '+(e.exceptionDetails.exception?.description??e.exceptionDetails.text));return e.result.value;};
   while(!await js("document.readyState==='complete'&&!!document.querySelector('#app')?.innerHTML").catch(()=>false)){if(Date.now()-t>40000)throw Error('Absturzprobe: Seite lädt nicht');await warte(100);}return js;}await warte(150);}};
 let p=start();
 try{
  let js=await seite(p);await warte(500);for(let i=1;i<=4;i++){await js("localStorage.setItem('bullseyeclub.absturzprobe','"+i+"')");await warte(1500);}
  await warte(4500);p.k.kill('SIGKILL');await p.zu;p=start();js=await seite(p);const da=await js("localStorage.getItem('bullseyeclub.absturzprobe')");
  if(da!=='4')throw Error('Nach einem Absturz fehlt der letzte Stand (gespeichert: '+(da??'nichts')+' von 4)');
 }finally{if(p.k.exitCode===null&&p.k.signalCode===null){p.k.kill();await Promise.race([p.zu,warte(5000)]);}}
}
export async function pruefeTestversion(ordner,version){
 const daten=path.join(ordner,TEST_DATEN);if(fs.existsSync(daten))throw Error('Geprüft wird nur eine frische Testversion ohne Daten.');
 if(await antwortet(TEST.app))throw Error('Es läuft schon eine Testversion. Bitte zuerst schließen.');
 const env={...process.env,BC_UNSICHTBAR:'1'};delete env.ELECTRON_RUN_AS_NODE;
 const k=spawn(path.join(ordner,TEST_EXE),['--remote-debugging-port='+TEST_DEBUG],{cwd:ordner,env,stdio:'ignore',windowsHide:true});let ende=null;const zu=new Promise(r=>k.once('exit',c=>r(ende=c??'abgebrochen')));k.once('error',e=>{ende=e.message;});
 const hole=async p=>(await fetch('http://127.0.0.1:'+TEST_DEBUG+p,{signal:AbortSignal.timeout(1500)})).json(),basis='http://127.0.0.1:'+TEST.app;let seiten=0,code;
 try{
  let z;for(const t=Date.now();!z;){if(ende!==null)throw Error('Testversion endet beim Start: '+ende);if(Date.now()-t>40000)throw Error('Fenster der Testversion erscheint nicht');z=(await hole('/json').catch(()=>[])).find(x=>x.type==='page'&&x.url.startsWith(basis+'/'));if(!z)await warte(200);}
  const s=await sitzung(z.webSocketDebuggerUrl);await s.ruf('Runtime.enable');
  const js=async a=>{const e=await s.ruf('Runtime.evaluate',{expression:a,awaitPromise:true,returnByValue:true});if(e.exceptionDetails)throw Error((e.exceptionDetails.exception?.description??e.exceptionDetails.text)+'\n'+a);return e.result.value;};
  const bis=async(a,was)=>{for(const t=Date.now();;){const v=await js(a).catch(()=>null);if(v)return v;if(Date.now()-t>15000)throw Error('Nicht eingetreten: '+was);await warte(80);}};
  await bis("document.querySelector('#topinfo')?.innerText.includes('Testversion')&&document.title==='BullseyeClub Testversion'",'Kennzeichnung als Testversion');
  const ist=await js("import('./release-safety.mjs').then(m=>m.APP_VERSION)");if(ist!==version)throw Error('Testversion zeigt '+ist+' statt '+version);
  const partien=await js("import('./store.mjs').then(m=>JSON.parse(localStorage.getItem(m.KEY)??'{}').matches?.length??0)");if(partien)throw Error('Die Testversion ist nicht leer');
  const up=await js("fetch('/api/update/install',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}).then(r=>r.status)");if(up!==403)throw Error('Updates sind nicht abgeschaltet');
  for(const p of await js("import('./navigation.mjs').then(m=>m.groups.flatMap(g=>g[1]))")){await js('location.hash='+JSON.stringify(p));await warte(120);if(await js("document.querySelector('#app').innerText.trim().length")<20)throw Error('Seite „'+p+'“ ist leer');seiten++;}
  if((await fetch('http://127.0.0.1:'+TEST.camera+'/rig')).status!==200)throw Error('Kamera-Labor antwortet nicht');
  if(s.fehler.length)throw Error('Fehler in der Oberfläche: '+s.fehler[0]);
  if(!fs.existsSync(path.join(daten,'daten')))throw Error('Testdaten liegen nicht im eigenen Ordner');
  const b=await sitzung((await hole('/json/version')).webSocketDebuggerUrl);b.ruf('Browser.close').catch(()=>{});code=await Promise.race([zu,warte(10000).then(()=>'hängt')]);
 }finally{if(ende===null)k.kill();}
 if(code!==0)throw Error('Testversion endet nicht sauber: '+code);
 await absturzprobe(ordner,env);
 fs.rmSync(daten,{recursive:true,force:true,maxRetries:10,retryDelay:300});return {seiten};
}
/** Von der vorbereiteten Version bis zum fertigen Ordner. */
export async function baueTestversion({setup,quelle,version,stand,zwischen,ziel,melde=()=>{}}){
 const {installerPruefen}=await import('./bauen.mjs');melde('Installer auspacken und mit dem Quellstand vergleichen');const r=await installerPruefen({datei:setup,quelle,version,ziel:zwischen});
 verkleideAlsTest(zwischen,{version,stand});melde('Testversion einmal unsichtbar starten und alle Seiten öffnen');const p=await pruefeTestversion(zwischen,version);
 melde('An ihren Platz legen');return {...setzeEin(zwischen,ziel),dateien:r.dateien,seiten:p.seiten,exe:path.join(ziel,TEST_EXE)};
}
