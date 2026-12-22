import {createLiveTicket} from './live-ticket.mjs';
import {liveHandler} from './live-http.mjs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {createLocalServer as appServer} from '../app/tools/serve.mjs';
import {transferData} from './transfer-session.mjs';
import {createLocalServer as cameraServer} from '../camera/tools/serve.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
export const DEFAULT_INBOX=path.join(root,'test-data','camera');
export function options(args){
 const o={appPort:8086,cameraPort:8091,open:true,cameraDir:DEFAULT_INBOX},seen=new Set();
 for(const a of args){
  if(a==='--no-browser'){o.open=false;continue;}
  const m=/^--(app-port|camera-port)=(\d+)$/.exec(a);
  if(!m||seen.has(m[1]))throw Error('Verwendung: node tools/start-test.mjs [--app-port=8086] [--camera-port=8091] [--no-browser]');
  seen.add(m[1]);const p=Number(m[2]);if(!Number.isInteger(p)||p<1024||p>65535)throw Error('Port außerhalb 1024–65535');o[m[1]==='app-port'?'appPort':'cameraPort']=p;
 }
 if(o.appPort===o.cameraPort)throw Error('App und Kamera brauchen verschiedene Ports');
 return o;
}
function listen(server,port){
 return new Promise((resolve,reject)=>{
  const error=e=>{server.off('listening',ready);reject(e);};
  const ready=()=>{server.off('error',error);resolve(server.address().port);};
  server.once('error',error);server.once('listening',ready);server.listen(port,'127.0.0.1');
 });
}
async function close(server){if(!server?.listening)return;await new Promise(r=>{server.close(r);server.closeAllConnections();});}
export async function startBoth({appPort,cameraPort,cameraDir}){
 const broker=createLiveTicket();
 const {server:app,inbox}=await appServer({cameraDir,cameraPort,live:liveHandler(broker,'app')});
 let camera;
 try{
  const a=await listen(app,appPort);camera=cameraServer({appPort:a,live:liveHandler(broker,'camera'),transfer:input=>transferData(input,inbox.paths.input)});const c=await listen(camera,cameraPort);
  return {app,camera,inbox,appUrl:'http://127.0.0.1:'+a+'/web/',cameraUrl:'http://127.0.0.1:'+c+'/rig',close:()=>Promise.all([close(app),close(camera)])};
 }catch(e){await Promise.all([close(app),close(camera)]);throw e;}
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  if(Number(process.versions.node.split('.')[0])<20)throw Error('Node.js ab 20 erforderlich.');
  const o=options(process.argv.slice(2)),r=await startBoth(o);
  console.log('Darts Tracker – Windows Test R8\nApp: '+r.appUrl+'\nKamera: '+r.cameraUrl+'\nAutodarts-Monitor: '+r.cameraUrl.replace('/rig','/autodarts')+'\nErkennungsvergleich: '+r.cameraUrl.replace('/rig','/benchmark')+'\nLokaler Kamera-Eingang: '+r.inbox.paths.input+'\nServer nur am selben PC. Strg+C beendet beide.');
  if(o.open&&process.platform==='win32')for(const url of [r.appUrl,r.cameraUrl]){
   const child=spawn('explorer.exe',[url],{stdio:'ignore',windowsHide:true});child.on('error',()=>console.log('Browser bitte manuell öffnen: '+url));child.unref();
  }
  let closing=false;const quit=async()=>{if(closing)return;closing=true;await r.close();};process.once('SIGINT',quit);process.once('SIGTERM',quit);
 }catch(e){console.error(e.code==='EADDRINUSE'?'Port belegt. Kein fremder Prozess wurde beendet. Bestehende eigene Instanz verwenden oder alternativen Starter verwenden.':e.message);process.exitCode=1;}
}
