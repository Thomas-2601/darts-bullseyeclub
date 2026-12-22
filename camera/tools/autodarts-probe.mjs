// Experimental diagnostic only. Local, passive, no login / no control commands.
// Community-reported Board Manager WebSocket route, not a guaranteed public API.
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const MAX_BYTES=65536,MAX_MESSAGES=100,MAX_NODES=2000;
const sensitive=/token|secret|password|auth|email|cookie|credential|session|user|account|name|address|image|frame|key|id/i;
export function eventShape(raw){
 if(typeof raw!=='string'||Buffer.byteLength(raw)>MAX_BYTES)return {format:'unsupported'};
 let value;try{value=JSON.parse(raw);}catch{return {format:'not-json'};}
 let budget=MAX_NODES;const nodes=new Map();
 function walk(v,p,depth){
  if(--budget<0||depth>8)return;
  const type=v===null?'null':Array.isArray(v)?'array':typeof v;
  const k=p+' '+type;nodes.set(k,(nodes.get(k)||0)+1);
  if(type==='array'){for(const item of v.slice(0,20))walk(item,p+'[]',depth+1);}
  if(type==='object'){
   let count=0;for(const [key,item] of Object.entries(v)){
    if(count++>=40||budget<0)break;
    // Never log arbitrary property names: only known protocol-shape vocabulary.
    const safe=!sensitive.test(key)&&/^(type|event|data|payload|message|topic|state|status|darts|dart|throws|throw|position|positions|coordinates|coordinate|x|y|z|score|points|segment|number|multiplier|field|bed|value|motion|hand|takeout|stable|timestamp|time|version|board|system|calibration|calibrated|cameras|camera|results|result|action|visit|round|index|count|length|remaining|target)$/i.test(key)?key:'[other]';
    walk(item,p+'.'+safe,depth+1);
   }
  }
 }
 walk(value,'$',0);return {format:'json',nodes:[...nodes].sort(([a],[b])=>a.localeCompare(b)).map(([key,count])=>({key,count}))};
}
export async function collectLocalEvents({port=3180,seconds=30,maxMessages=MAX_MESSAGES,Socket=globalThis.WebSocket}={}){
 if(!Number.isInteger(port)||port<1||port>65535||!Number.isInteger(seconds)||seconds<1||seconds>120||!Number.isInteger(maxMessages)||maxMessages<1||maxMessages>MAX_MESSAGES||typeof Socket!=='function')throw Error('Node mit WebSocket und begrenzte Parameter erforderlich');
 const endpoint='ws://127.0.0.1:'+port+'/api/events';
 return new Promise(resolve=>{
  let socket,opened=false,messages=0,formats={},shapes=new Map(),finished=false,timer;
  const finish=reason=>{
   if(finished)return;finished=true;clearTimeout(timer);
   try{socket?.close();}catch{}
   resolve({schema:'darts-tracker.autodarts-diagnostic.v1',endpoint,opened,reason,messages,formats,shapes:[...shapes].sort(([a],[b])=>a.localeCompare(b)).map(([shape,count])=>({shape,count})),valuesStored:false});
  };
  try{socket=new Socket(endpoint);}catch{return finish('connection-error');}
  timer=setTimeout(()=>finish('time-limit'),seconds*1000);
  socket.addEventListener('open',()=>{opened=true;});
  socket.addEventListener('message',e=>{
   if(finished)return;
   messages++;const shape=eventShape(e.data);formats[shape.format]=(formats[shape.format]||0)+1;
   for(const node of shape.nodes??[]){if(shapes.has(node.key)||shapes.size<MAX_NODES)shapes.set(node.key,(shapes.get(node.key)||0)+node.count);}
   if(messages>=maxMessages)finish('message-limit');
  });
  socket.addEventListener('error',()=>finish('connection-error'));
  socket.addEventListener('close',()=>finish('closed'));
 });
}
if(process.argv[1]&&path.resolve(process.argv[1])===path.resolve(fileURLToPath(import.meta.url))){
 try{
  const output=process.argv[2]??'autodarts-diagnose.json';
  console.log('Passiver Test an 127.0.0.1:3180; jetzt einige Darts werfen und entfernen. Maximal 30 Sekunden.');
  const report=await collectLocalEvents();
  await fs.writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
  console.log('Diagnose gespeichert: '+output+' · '+report.messages+' Nachrichten · '+report.reason);
  if(!report.opened)process.exitCode=2;
 }catch(e){console.error('Diagnose nicht gespeichert: '+e.message);process.exitCode=1;}
}
