import {createLocalServer} from './serve.mjs';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
export function parseLaunchArgs(args){
 let port=8091,open=true,seenPort=false;
 for(const arg of args){
  if(arg==='--no-browser'){open=false;continue;}
  if(/^--port=\d+$/.test(arg)&&!seenPort){port=Number(arg.slice(7));seenPort=true;continue;}
  throw Error('Verwendung: node tools/launch.mjs [--port=8091] [--no-browser]');
 }
 if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Port muss zwischen 1024 und 65535 liegen.');
 return {port,open};
}
export function listenLocal(server,port){
 return new Promise((resolve,reject)=>{
  const error=e=>{server.off('listening',ready);reject(e);};
  const ready=()=>{server.off('error',error);resolve('http://127.0.0.1:'+server.address().port+'/rig');};
  server.once('error',error);server.once('listening',ready);server.listen(port,'127.0.0.1');
 });
}
export function explainListenError(error){
 return error?.code==='EADDRINUSE'?'Port bereits belegt. Ein laufendes Camera Lab weiterverwenden oder START-KAMERA-ALTERNATIV-WINDOWS.bat nutzen. Kein anderer Prozess wird beendet.':
 error?.code==='EACCES'?'Lokaler Port nicht zugänglich. Alternativen Start verwenden. Keine Administratorrechte erforderlich.':'Lokaler Server konnte nicht gestartet werden.';
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  if(Number(process.versions.node.split('.')[0])<20)throw Error('Node.js ab Version 20 erforderlich.');
  const {port,open}=parseLaunchArgs(process.argv.slice(2)),server=createLocalServer();
  const url=await listenLocal(server,port).catch(e=>{throw Error(explainListenError(e));});
  console.log('Camera Lab 0.11.0-alpha · Gerätecheck\n'+url+'\nNur dieser PC. Fenster offen lassen. Strg+C beendet den Server.');
  if(open&&process.platform==='win32'){
   // No shell and no untrusted URL. Open only after our own server is listening.
   const child=spawn('explorer.exe',[url],{stdio:'ignore',windowsHide:true});
   child.on('error',()=>console.log('Browser bitte manuell öffnen: '+url));child.unref();
  }
  const done=()=>{server.close(()=>process.exit(0));server.closeAllConnections();};
  process.once('SIGINT',done);process.once('SIGTERM',done);
 }catch(e){console.error(e.message);process.exitCode=1;}
}
