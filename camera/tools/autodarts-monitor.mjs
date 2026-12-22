import {randomUUID} from 'node:crypto';
import {eventShape} from './autodarts-probe.mjs';
import {inspectSnapshots} from '../src/autodarts-review.mjs';
const ENDPOINT='ws://127.0.0.1:3180/api/events',MAX_MESSAGES=10000,MAX_SHAPES=1000;
export function createMonitor({Socket=globalThis.WebSocket,now=()=>new Date().toISOString(),duration=15*60*1000}={}){
 let socket=null,timer=null,epoch=null,phase='idle',seq=0,reason='',latest=[],shapes=new Map(),ignored=0;
 function stop(why='user-stop'){
  const old=socket;socket=null;clearTimeout(timer);timer=null;phase='stopped';reason=why;latest=[];
  try{old?.close();}catch{}
 }
 function start(){
  if(socket)throw Error('Monitor läuft bereits.');
  if(typeof Socket!=='function')throw Error('Node.js 24 empfohlen: WebSocket fehlt.');
  epoch=randomUUID();phase='connecting';seq=0;reason='';latest=[];shapes=new Map();ignored=0;
  let active;
  try{active=new Socket(ENDPOINT);}catch{stop('connection-error');return;}
  socket=active;timer=setTimeout(()=>stop('time-limit'),duration);timer.unref?.();
  active.addEventListener('open',()=>{if(socket===active)phase='connected';});
  active.addEventListener('message',e=>{
   if(socket!==active||phase!=='connected')return;
   seq++;const shape=eventShape(e.data);
   for(const n of shape.nodes??[])if(shapes.has(n.key)||shapes.size<MAX_SHAPES)shapes.set(n.key,(shapes.get(n.key)||0)+n.count);
   const {present,candidates}=inspectSnapshots(e.data),at=now();
   if(present)latest=candidates.map(x=>({...x,seq,epoch,at}));
   if(!candidates.length)ignored++;
   if(seq>=MAX_MESSAGES)stop('message-limit');
  });
  active.addEventListener('error',()=>{if(socket===active)stop('connection-error');});
  active.addEventListener('close',()=>{if(socket===active)stop('closed');});
 }
 function status(){
  const fresh=phase==='connected'&&latest.length&&Date.parse(now())-Date.parse(latest[0].at)<=30000;
  return {endpoint:ENDPOINT,epoch,phase,reason,messages:seq,ignored,candidates:fresh?latest.map(x=>({...x,fields:[...x.fields]})):[],shapes:[...shapes].sort(([a],[b])=>a.localeCompare(b)).map(([shape,count])=>({shape,count})),fieldValuesInMemory:true,rawStored:false};
 }
 return {start,stop,status};
}
export function monitorHandler(monitor){
 return async function(req,res,host){
  const route=req.url;
  if(!['/api/autodarts/status','/api/autodarts/start','/api/autodarts/stop'].includes(route))return false;
  const reply=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(data));return true;};
  if(route.endsWith('/status')&&req.method==='GET')return reply(200,monitor.status());
  if(req.method!=='POST'||req.headers.origin!=='http://'+host||req.headers['sec-fetch-site']!=='same-origin'||req.headers['x-darts-autodarts']!=='explicit-monitor'||Number(req.headers['content-length']??0)!==0||req.headers['transfer-encoding'])return reply(403,{error:'Nur ausdrücklicher lokaler Zugriff ohne Nutzdaten.'});
  try{if(route.endsWith('/start'))monitor.start();else if(route.endsWith('/stop'))monitor.stop();else return reply(405,{error:'Methode nicht erlaubt'});return reply(200,monitor.status());}
  catch(e){return reply(409,{error:e.message});}
 };
}
