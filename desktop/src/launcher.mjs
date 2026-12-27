// Startet App-Server, Kamera-Labor und Autodarts-Quelle. Läuft im Programm und in Tests gleich.
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const load=(root,rel)=>import(pathToFileURL(path.join(root,rel)).href);

function listen(server,port){
  return new Promise((resolve,reject)=>{
    const error=e=>{server.off('listening',ready);reject(e);};
    const ready=()=>{server.off('error',error);resolve(server.address().port);};
    server.once('error',error);server.once('listening',ready);server.listen(port,'127.0.0.1');
  });
}
async function close(server){if(!server?.listening)return;await new Promise(r=>{server.close(r);server.closeAllConnections();});}

export async function startAll({root,dataDir,appPort=8086,cameraPort=8091,autodartsBase='http://127.0.0.1:3180',autodartsInterval=700,pickFolder=null,fetcher=globalThis.fetch,syncPort=8095,onQuit=null,testversion=false}){
  const [{createLocalServer:appServer},{createLocalServer:cameraServer},{createLiveTicket},{liveHandler},{transferData},{createAutodartsSource,autodartsHandler},{servicesHandler},{createSync,syncLocalHandler}]=await Promise.all([
    load(root,'app/tools/serve.mjs'),load(root,'camera/tools/serve.mjs'),load(root,'tools/live-ticket.mjs'),
    load(root,'tools/live-http.mjs'),load(root,'tools/transfer-session.mjs'),load(root,'app/tools/autodarts-source.mjs'),load(root,'app/tools/desktop-services.mjs'),load(root,'app/tools/sync-server.mjs')
  ]);
  const broker=createLiveTicket();
  const source=createAutodartsSource({base:autodartsBase,interval:autodartsInterval});
  const ad=autodartsHandler(source),live=liveHandler(broker,'app'),svc=servicesHandler({dataDir,pickFolder,fetcher,onQuit,testversion}),sync=createSync({dataDir,port:syncPort}),syncH=syncLocalHandler(sync);
  await sync.init();
  const {server:app,inbox}=await appServer({cameraDir:path.join(dataDir,'camera'),cameraPort,live:async(...a)=>(await ad(...a))||(await svc(...a))||(await syncH(...a))||live(...a)});
  let camera;
  try{
    const a=await listen(app,appPort);
    camera=cameraServer({appPort:a,live:liveHandler(broker,'camera'),transfer:input=>transferData(input,inbox.paths.input)});
    const c=await listen(camera,cameraPort);
    source.start();
    return {appUrl:'http://127.0.0.1:'+a+'/web/',cameraUrl:'http://127.0.0.1:'+c+'/rig',autodartsUrl:'http://127.0.0.1:'+c+'/autodarts',appPort:a,cameraPort:c,source,sync,
      close:async()=>{source.stop();await Promise.all([close(app),close(camera),sync.stop()]);}};
  }catch(e){source.stop();await Promise.all([close(app),close(camera),sync.stop()]);throw e;}
}
