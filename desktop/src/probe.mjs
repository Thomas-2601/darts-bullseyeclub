// Probefassung für die Release-Prüfung: dasselbe Programm, aber mit eigenem Namen, eigenem Datenordner und eigenen Ports.
// Sie erkennt sich nur am Paketnamen „BullseyeClub Probe“, den allein die Release-Werkzeuge setzen. Die normale App läuft hier nie hinein.
// Kein Internet und kein echtes Autodarts: beides kommt vom lokalen Prüfserver oder gar nicht.
import fs from 'node:fs';
import path from 'node:path';
export const PROBE_NAME='BullseyeClub Probe';
const lokal=/^http:\/\/127\.0\.0\.1:\d{4,5}$/;
export function probeStand({verpackt,name,exe,lies=f=>fs.readFileSync(f,'utf8')}){
  if(!verpackt||name!==PROBE_NAME)return null;
  const ordner=path.join(path.dirname(exe),'..','probeprofil');let c={};
  try{c=JSON.parse(lies(path.join(ordner,'probe.json')));}catch(e){}
  const server=lokal.test(c.server??'')?c.server:null,adresse=u=>server+'/'+String(u).replace(/^https:\/\//,'');
  return {ordner,server,adresse,appPort:28086,cameraPort:28091,syncPort:28095,debugPort:Number(c.debugPort)||0,
    autodartsBase:server?server+'/autodarts':'http://127.0.0.1:9',
    fetcher:async(u,o)=>{if(!server)throw Error('Die Probefassung hat kein Internet.');return fetch(adresse(u),o);}};
}
