import http from 'node:http';
import {createMonitor,monitorHandler} from './autodarts-monitor.mjs';
import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const files=new Map([['/','web/index.html'],['/library','web/library.html'],['/library.mjs','web/library.mjs'],['/src/video-library.mjs','src/video-library.mjs'],['/rig','web/rig.html'],['/rig.mjs','web/rig.mjs'],['/src/rig-diagnostics.mjs','src/rig-diagnostics.mjs'],['/style.css','web/style.css'],['/app.mjs','web/app.mjs'],['/src/video-highlights.mjs','src/video-highlights.mjs'],['/src/folder-preference.mjs','src/folder-preference.mjs'],['/src/highlight-video.mjs','src/highlight-video.mjs'],['/src/calibration.mjs','src/calibration.mjs'],['/src/detect.mjs','src/detect.mjs'],['/src/fusion.mjs','src/fusion.mjs'],['/src/scene-state.mjs','src/scene-state.mjs'],['/src/visit-session.mjs','src/visit-session.mjs'],['/tools/synthetic.mjs','tools/synthetic.mjs']]);
for(const name of ['camera-quality','technique-camera','calibration-profile','calibration-assistant','device-test','robust-recognition','scan-journal','board-geometry','evidence-set','shot-analysis','session-checkpoint'])files.set('/src/'+name+'.mjs','src/'+name+'.mjs');
files.set('/gameview','web/gameview.html');files.set('/gameview.mjs','web/gameview.mjs');files.set('/gameview.css','web/gameview.css');files.set('/src/topview.mjs','src/topview.mjs');for(const name of ['livedetect','detect','fusion','calibration'])files.set('/src/'+name+'.mjs','src/'+name+'.mjs');
files.set('/assistent','web/wizard.html');files.set('/wizard.mjs','web/wizard.mjs');files.set('/wizard.css','web/wizard.css');files.set('/src/boardfinder.mjs','src/boardfinder.mjs');files.set('/fitworker.mjs','web/fitworker.mjs');files.set('/src/boardfit.mjs','src/boardfit.mjs');
files.set('/autodarts','web/autodarts.html');files.set('/autodarts.mjs','web/autodarts.mjs');files.set('/src/autodarts-review.mjs','src/autodarts-review.mjs');
files.set('/benchmark','web/benchmark.html');files.set('/benchmark.mjs','web/benchmark.mjs');files.set('/src/recognition-benchmark.mjs','src/recognition-benchmark.mjs');
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8'};
export function createLocalServer({transfer=null,appPort=null,live=null,monitor=createMonitor()}={}){
 const handler=monitorHandler(monitor);
 const server=http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Permissions-Policy','camera=(self), microphone=(), geolocation=()');
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' blob: data:; media-src 'self' blob:; object-src 'none'; frame-ancestors 'self' http://127.0.0.1:* http://localhost:*; base-uri 'none'");
  const host=req.headers.host,port=res.socket.localPort;
  if(!['127.0.0.1:'+port,'localhost:'+port].includes(host)||req.headers['sec-fetch-site']==='cross-site'){res.writeHead(403);return res.end('Lokaler Zugriff erforderlich');}
  if(await handler(req,res,host))return;
  if(live&&await live(req,res,req.url,host))return;
  if(req.url==='/api/transfer/status'&&req.method==='GET'){
   res.setHeader('Content-Type','application/json');return res.end(JSON.stringify({enabled:!!transfer,appPort:transfer?appPort:null}));
  }
  if(req.url==='/api/transfer/session'&&req.method==='POST'){
   const reply=(status,body)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(body));};
   if(!transfer)return reply(503,{error:'Gemeinsamen Windows-Starter verwenden.'});
   if(req.headers.origin!=='http://'+host||req.headers['sec-fetch-site']!=='same-origin'||req.headers['content-type']!=='application/json'||req.headers['x-darts-transfer']!=='confirmed-session')return reply(403,{error:'Nur ausdrücklicher lokaler Kamera-Transfer.'});
   if(Number(req.headers['content-length'])>2*1024*1024)return reply(413,{error:'Datei zu groß'});
   try{
    let size=0;const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>2*1024*1024){return reply(413,{error:'Datei zu groß'});}chunks.push(chunk);}
    const result=await transfer(JSON.parse(Buffer.concat(chunks).toString('utf8')));
    return reply(200,{ok:true,duplicate:result.duplicate});
   }catch(e){return reply(400,{error:'Messsitzung abgelehnt: '+e.message});}
  }
  if(req.method!=='GET'){res.writeHead(403);return res.end('Lokaler Zugriff erforderlich');}
  const target=files.get(/^\/gameview\?[A-Za-z0-9=&%._-]{0,120}$/.test(req.url)?'/gameview':req.url); // nur die Spielansicht nimmt Abfrageparameter (board, detect)
  if(!target){res.writeHead(404);return res.end('Nicht gefunden');}
  try{const b=await fs.readFile(path.join(root,target));res.writeHead(200,{'Content-Type':mime[path.extname(target)]});res.end(b);}catch{res.writeHead(500);res.end('Datei fehlt');}
 });
 server.on('close',()=>monitor.stop('server-close'));return server;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const port=Number(process.env.DARTS_RECOGNITION_PORT??8091);
 if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Ungültiger Port');
 const server=createLocalServer();server.listen(port,'127.0.0.1',()=>console.log('Darts Camera Lab: http://127.0.0.1:'+port+'/ (nur dieser PC, Strg+C beendet)'));
}
