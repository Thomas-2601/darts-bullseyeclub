import {app,BrowserWindow,Menu,dialog,shell,session} from 'electron';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import fs from 'node:fs';
import {startAll} from './launcher.mjs';
import {probeStand} from './probe.mjs';
import {testStand,NORMAL,TEST_NAME} from './testversion.mjs';

const here=path.dirname(fileURLToPath(import.meta.url));
// Eingebaut: payload neben dem Programm. Entwicklung: das Paketverzeichnis darüber.
const root=app.isPackaged?path.join(process.resourcesPath,'payload'):path.resolve(here,'..','..');
// Testversion und Start aus dem Quellcode: eigener Datenordner und eigene Ports, damit die installierte App und ihre Daten unberührt bleiben.
const TEST=testStand({verpackt:app.isPackaged,name:app.getName(),exe:app.getPath('exe'),root});
if(TEST){app.setPath('userData',TEST.ordner);app.setAppUserModelId('de.bullseyeclub.testversion');}
const PORTS=TEST?.ports??NORMAL,NAME=TEST?TEST_NAME:'BullseyeClub';
// Nur für die Release-Prüfung, siehe probe.mjs. In der normalen App immer null.
const PROBE=probeStand({verpackt:app.isPackaged,name:app.getName(),exe:app.getPath('exe')});
if(PROBE){app.setPath('userData',PROBE.ordner);if(PROBE.debugPort)app.commandLine.appendSwitch('remote-debugging-port',String(PROBE.debugPort));}
const SICHERN_MS=5000;
let servers=null,win=null;

if(!app.requestSingleInstanceLock()){app.quit();}
else{
  app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus();}});
  app.whenReady().then(main).catch(fail);
}

function fail(e){
  if(PROBE){fs.writeFileSync(path.join(PROBE.ordner,'fehler.txt'),String(e?.stack??e));app.exit(1);return;}
  const busy=e?.code==='EADDRINUSE';
  dialog.showErrorBox(NAME+' kann nicht starten',busy
    ?'Port '+PORTS.app+' oder '+PORTS.camera+' ist schon belegt (läuft BullseyeClub oder die alte Test-Version noch?). Bitte das andere Programm schließen und neu starten.'
    :String(e?.message??e));
  app.exit(1);
}

function openWindow(url,opts={}){
  const w=new BrowserWindow({width:1280,height:860,minWidth:420,minHeight:600,backgroundColor:'#101614',title:NAME,show:!PROBE&&!(TEST&&process.env.BC_UNSICHTBAR),
    icon:path.join(root,'app','web','icon-512.png'),autoHideMenuBar:true,...opts,
    // Ohne Bremse für verdeckte Fenster: Sonst zählt ein Wurf erst nach einer Sekunde und nach fünf Minuten nur einmal je Minute,
    // wenn Autodarts oder das Zuschauerfenster davor liegt.
    webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true,spellcheck:false,backgroundThrottling:false}});
  w.loadURL(url);
  w.webContents.setWindowOpenHandler(({url:u})=>{
    if(u.startsWith('http://127.0.0.1:')){return {action:'allow'};}
    shell.openExternal(u);return {action:'deny'};
  });
  return w;
}

// Fenster oder Vollbild: Die Wahl wird gemerkt (Datei im Programmordner des Benutzers), Standard ist Fenster.
const winFile=()=>path.join(app.getPath('userData'),'fenster.json');
const readWin=()=>{try{return JSON.parse(fs.readFileSync(winFile(),'utf8'))||{};}catch(e){return {};}};
const saveWin=o=>{try{fs.writeFileSync(winFile(),JSON.stringify({...readWin(),...o}));}catch(e){}};
function setFull(on){if(win){win.setFullScreen(on);}saveWin({fullscreen:on});}
function buildMenu(){
  const t=[
    {label:'BullseyeClub',submenu:[
      {label:'Neu laden',accelerator:'CmdOrCtrl+R',click:()=>win?.webContents.reload()},
      {label:'Vollbild (beenden mit F11 oder Esc)',type:'checkbox',checked:readWin().fullscreen===true,accelerator:'F11',click:m=>setFull(m.checked)},
      {label:'Größer',accelerator:'CmdOrCtrl+Plus',click:()=>win?.webContents.setZoomLevel(win.webContents.getZoomLevel()+0.5)},
      {label:'Kleiner',accelerator:'CmdOrCtrl+-',click:()=>win?.webContents.setZoomLevel(win.webContents.getZoomLevel()-0.5)},
      {label:'Normale Größe',accelerator:'CmdOrCtrl+0',click:()=>win?.webContents.setZoomLevel(0)},
      {type:'separator'},{role:'quit',label:'Beenden'}]},
    {label:'Werkzeuge',submenu:[
      {label:'Eigene Kamera (Kamera-Labor)',click:()=>openWindow(servers.cameraUrl)},
      {label:'Autodarts-Verbindung prüfen',click:()=>{const s=servers.source.status();dialog.showMessageBox(win,{type:'info',title:'Autodarts',message:s.reachable?'Autodarts ist erreichbar.':'Autodarts ist nicht erreichbar.',detail:(s.reachable?'Status: '+(s.state||'?')+'\nErkannte Würfe seit Start: '+s.seq+'\nNicht lesbare Würfe: '+s.unknown:'Läuft Autodarts Desktop? '+(s.error||''))+'\n\nIn einer Partie: „Autodarts einschalten“ im Spielbildschirm.'});}},
      {label:'Autodarts Desktop öffnen',click:()=>openWindow('http://127.0.0.1:3180/',{width:1200,height:800})},
      {label:'Datenordner öffnen',click:()=>shell.openPath(app.getPath('userData'))}]},
    {label:'Hilfe',submenu:[{label:'Über BullseyeClub',click:()=>dialog.showMessageBox(win,{type:'info',title:NAME,message:NAME+' '+app.getVersion(),detail:(TEST?'Eigene Testdaten, getrennt von der installierten App. Keine Updates.\n':'')+'Darts-Tracker mit Autodarts-Anbindung und eigener Kameraerkennung.\nDaten bleiben auf diesem PC.'})}]}
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(t));
}

async function main(){
  const dataDir=path.join(app.getPath('userData'),'daten');
  fs.mkdirSync(dataDir,{recursive:true});
  servers=await startAll({root,dataDir,appPort:PORTS.app,cameraPort:PORTS.camera,syncPort:PORTS.sync,testversion:!!TEST,...(PROBE?{appPort:PROBE.appPort,cameraPort:PROBE.cameraPort,syncPort:PROBE.syncPort,autodartsBase:PROBE.autodartsBase,fetcher:PROBE.fetcher}:{}),onQuit:()=>app.quit(),pickFolder:async()=>{const r=await dialog.showOpenDialog(win??undefined,{title:'Ordner für automatische Sicherungen',properties:['openDirectory','createDirectory']});return r.canceled?null:r.filePaths[0];}});
  // Kamera nur für die eigenen lokalen Seiten erlauben.
  session.defaultSession.setPermissionRequestHandler((wc,permission,cb)=>{
    const url=wc.getURL();cb(permission==='media'&&url.startsWith('http://127.0.0.1:'));
  });
  if(PROBE)session.defaultSession.webRequest.onBeforeRequest({urls:['https://*/*','http://*/*']},(d,cb)=>cb(/^http:\/\/127\.0\.0\.1:/.test(d.url)?{}:PROBE.server?{redirectURL:PROBE.adresse(d.url)}:{cancel:true}));
  buildMenu();
  win=openWindow(servers.appUrl,{fullscreen:readWin().fullscreen===true});
  win.on('closed',()=>{win=null;});
  // Chromium schreibt localStorage nur etwa einmal je Minute auf die Platte, bei großen Beständen noch seltener. Bei Absturz oder Stromausfall fehlte sonst der halbe Abend.
  setInterval(()=>session.defaultSession.flushStorageData(),SICHERN_MS);
  // Esc beendet den Vollbildmodus (nur dann, sonst bleibt Esc für die Seite).
  win.webContents.on('before-input-event',(e,i)=>{if(i.type==='keyDown'&&i.key==='Escape'&&win.isFullScreen()){e.preventDefault();setFull(false);buildMenu();}});
  win.on('enter-full-screen',()=>{saveWin({fullscreen:true});});
  win.on('leave-full-screen',()=>{saveWin({fullscreen:false});buildMenu();});
}

let closing=false;
app.on('before-quit',e=>{
  if(closing||!servers)return;
  e.preventDefault();closing=true;
  servers.close().finally(()=>app.exit(0));
});
app.on('window-all-closed',()=>app.quit());
