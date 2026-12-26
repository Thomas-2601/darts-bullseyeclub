import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createCameraInbox} from './camera-inbox.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.webmanifest':'application/manifest+json; charset=utf-8','.png':'image/png','.svg':'image/svg+xml'};
const send=(res,code,obj)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin'});res.end(JSON.stringify(obj));};
export async function createLocalServer({cameraDir=null,scanMs=3000,cameraPort=null,live=null}={}){
 const inbox=cameraDir?await createCameraInbox(cameraDir):null;
 if(inbox)await inbox.scan();
 let timer=null;
 const server=http.createServer(async(req,res)=>{
  try{
   const host=req.headers.host,port=server.address().port;
   // No DNS-rebinding host, no cross-origin camera API; never expose to LAN.
   if(!['127.0.0.1:'+port,'localhost:'+port].includes(host)){res.writeHead(403);return res.end('Local host required');}
   const url=new URL(req.url,'http://127.0.0.1:'+port),pathname=decodeURIComponent(url.pathname);
   if(live&&await live(req,res,pathname,host))return;
   if(pathname.startsWith('/api/local-camera/')){
    if(req.method!=='GET')return send(res,405,{error:'Nur lesen'});
    if(req.headers.origin&&req.headers.origin!=='http://'+host||req.headers['sec-fetch-site']&&!['same-origin','none'].includes(req.headers['sec-fetch-site']))return send(res,403,{error:'Gleicher lokaler Ursprung erforderlich'});
    if(pathname==='/api/local-camera/status'){const status=inbox?inbox.status():{enabled:false,journals:[],files:[]};return send(res,200,cameraPort&&inbox?{...status,cameraPort}:status);}
    if(!inbox)return send(res,404,{error:'Kamera-Brücke deaktiviert'});
    const m=/^\/api\/local-camera\/journal\/([a-f0-9]{64})$/.exec(pathname);
    if(!m)return send(res,404,{error:'Journal nicht gefunden'});
    try{return send(res,200,await inbox.getJournal(m[1],url.searchParams.get('version')??''));}catch(e){return send(res,409,{error:e.message});}
   }
   if(pathname==='/'){res.writeHead(302,{location:'/web/'});return res.end();}
   if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);return res.end();}
   const normalized=path.posix.normalize(pathname);
   if(!/^\/(web|engine\/src|engine-compat\/src|modules\/src|legacy)\//.test(normalized)){res.writeHead(404);return res.end('Not found');}
   const target=path.resolve(root,'.'+normalized+(normalized.endsWith('/')?'index.html':''));
   if(!target.startsWith(root)){res.writeHead(403);return res.end();}
   const bytes=await fs.readFile(target);
   res.writeHead(200,{'Content-Type':mime[path.extname(target)]??'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
   res.end(req.method==='HEAD'?undefined:bytes);
  }catch{res.writeHead(404);res.end('Not found');}
 });
 server.on('listening',()=>{if(inbox){timer=setInterval(()=>{inbox.scan().catch(()=>{});},scanMs);timer.unref();}});
 server.on('close',()=>{if(timer)clearInterval(timer);});
 return {server,inbox};
}
if(process.argv[1]&&path.resolve(process.argv[1])===path.resolve(fileURLToPath(import.meta.url))){
 const port=Number(process.env.PORT??8080);
 try{
  const {server,inbox}=await createLocalServer({cameraDir:process.env.DARTS_CAMERA_DIR||null});
  server.listen(port,'127.0.0.1',()=>{console.log('Darts Tracker: http://127.0.0.1:'+port);if(inbox)console.log('Lokaler Kamera-Eingang: '+inbox.paths.input+'\nKein nativer Autodarts-Client.');});
 }catch(e){console.error(e.message);process.exitCode=1;}
}
