import {app,BrowserWindow,Menu,dialog,shell,session} from 'electron';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import fs from 'node:fs';
import {startAll} from './launcher.mjs';

const here=path.dirname(fileURLToPath(import.meta.url));
// Eingebaut: payload neben dem Programm. Entwicklung: das Paketverzeichnis darüber.
const root=app.isPackaged?path.join(process.resourcesPath,'payload'):path.resolve(here,'..','..');
const APP_PORT=8086,CAMERA_PORT=8091;
let servers=null,win=null;

if(!app.requestSingleInstanceLock()){app.quit();}
else{
  app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus();}});
  app.whenReady().then(main).catch(fail);
}

function fail(e){
  const busy=e?.code==='EADDRINUSE';
  dialog.showErrorBox('BullseyeClub kann nicht starten',busy
    ?'Port '+APP_PORT+' oder '+CAMERA_PORT+' ist schon belegt (läuft BullseyeClub oder die alte Test-Version noch?). Bitte das andere Programm schließen und neu starten.'
    :String(e?.message??e));
  app.exit(1);
}

function openWindow(url,opts={}){
  const w=new BrowserWindow({width:1280,height:860,minWidth:420,minHeight:600,backgroundColor:'#101614',title:'BullseyeClub',
    icon:path.join(root,'app','web','icon-512.png'),autoHideMenuBar:true,...opts,
    webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true,spellcheck:false}});
  w.loadURL(url);
  w.webContents.setWindowOpenHandler(({url:u})=>{
    if(u.startsWith('http://127.0.0.1:')){return {action:'allow'};}
    shell.openExternal(u);return {action:'deny'};
  });
  return w;
}

function buildMenu(){
  const t=[
    {label:'BullseyeClub',submenu:[
      {label:'Neu laden',accelerator:'CmdOrCtrl+R',click:()=>win?.webContents.reload()},
      {label:'Vollbild',accelerator:'F11',click:()=>win?.setFullScreen(!win.isFullScreen())},
      {label:'Größer',accelerator:'CmdOrCtrl+Plus',click:()=>win?.webContents.setZoomLevel(win.webContents.getZoomLevel()+0.5)},
      {label:'Kleiner',accelerator:'CmdOrCtrl+-',click:()=>win?.webContents.setZoomLevel(win.webContents.getZoomLevel()-0.5)},
      {label:'Normale Größe',accelerator:'CmdOrCtrl+0',click:()=>win?.webContents.setZoomLevel(0)},
      {type:'separator'},{role:'quit',label:'Beenden'}]},
    {label:'Werkzeuge',submenu:[
      {label:'Eigene Kamera (Kamera-Labor)',click:()=>openWindow(servers.cameraUrl)},
      {label:'Autodarts-Verbindung prüfen',click:()=>{const s=servers.source.status();dialog.showMessageBox(win,{type:'info',title:'Autodarts',message:s.reachable?'Autodarts ist erreichbar.':'Autodarts ist nicht erreichbar.',detail:(s.reachable?'Status: '+(s.state||'?')+'\nErkannte Würfe seit Start: '+s.seq+'\nNicht lesbare Würfe: '+s.unknown:'Läuft Autodarts Desktop? '+(s.error||''))+'\n\nIn einer Partie: „Autodarts einschalten“ im Spielbildschirm.'});}},
      {label:'Autodarts Desktop öffnen',click:()=>openWindow('http://127.0.0.1:3180/',{width:1200,height:800})},
      {label:'Datenordner öffnen',click:()=>shell.openPath(app.getPath('userData'))}]},
    {label:'Hilfe',submenu:[{label:'Über BullseyeClub',click:()=>dialog.showMessageBox(win,{type:'info',title:'BullseyeClub',message:'BullseyeClub '+app.getVersion(),detail:'Darts-Tracker mit Autodarts-Anbindung und eigener Kameraerkennung.\nDaten bleiben auf diesem PC.'})}]}
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(t));
}

async function main(){
  const dataDir=path.join(app.getPath('userData'),'daten');
  fs.mkdirSync(dataDir,{recursive:true});
  servers=await startAll({root,dataDir,appPort:APP_PORT,onQuit:()=>app.quit(),cameraPort:CAMERA_PORT,pickFolder:async()=>{const r=await dialog.showOpenDialog(win??undefined,{title:'Ordner für automatische Sicherungen',properties:['openDirectory','createDirectory']});return r.canceled?null:r.filePaths[0];}});
  // Kamera nur für die eigenen lokalen Seiten erlauben.
  session.defaultSession.setPermissionRequestHandler((wc,permission,cb)=>{
    const url=wc.getURL();cb(permission==='media'&&url.startsWith('http://127.0.0.1:'));
  });
  buildMenu();
  win=openWindow(servers.appUrl);
  win.on('closed',()=>{win=null;});
}

let closing=false;
app.on('before-quit',e=>{
  if(closing||!servers)return;
  e.preventDefault();closing=true;
  servers.close().finally(()=>app.exit(0));
});
app.on('window-all-closed',()=>app.quit());
