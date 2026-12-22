// Confirmed visit data only; never conflates training score with unconfirmed detections.
export const VIDEO_LIMITS=Object.freeze({clipMs:120_000,clipBytes:32*1024*1024,totalBytes:128*1024*1024,clips:12});
export function scoreVisit(entries,visitId){
 const darts=entries.filter(d=>d.visitId===visitId);
 if(darts.length>3||new Set(darts.map(d=>d.dartNo)).size!==darts.length)throw Error('Ungültige Aufnahme');
 const points=darts.reduce((sum,d)=>{
  if(d.hit==='MISS')return sum;
  if(d.hit==='SB')return sum+25;
  if(d.hit==='DB')return sum+50;
  if(!/^[SDT](?:[1-9]|1\d|20)$/.test(d.hit))throw Error('Ungültiges Trefferfeld');
  return sum+Number(d.hit.slice(1))*({S:1,D:2,T:3})[d.hit[0]];
 },0);
 return {points,darts:darts.length};
}
export function thresholdValue(value){if(value===''||!Number.isInteger(Number(value))||Number(value)<1||Number(value)>180)throw Error('Grenze muss 1 bis 180 Punkte sein.');return Number(value);}
export function clipName({score,sessionId,visitId,mime,unique,at}){
 if(!Number.isInteger(score)||score<0||score>180||!/^v[1-9]\d*$/.test(visitId)||!/^[a-zA-Z0-9-]{1,80}$/.test(sessionId)||!/^[a-zA-Z0-9-]{1,80}$/.test(unique)||!Number.isFinite(Date.parse(at)))throw Error('Ungültige Clip-Daten');
 const ext=mime.startsWith('video/mp4')?'mp4':mime.startsWith('video/webm')?'webm':null;
 if(!ext)throw Error('Unbekanntes Videoformat');
 return 'darts-'+new Date(at).toISOString().replace(/[:.]/g,'-')+'-'+score+'pts-'+sessionId.slice(0,8)+'-'+visitId+'-'+unique+'.'+ext;
}
export async function saveClipToFolder(folder,name,blob){
 // No path traversal; selected directory only. Never intentionally overwrite a prior clip.
 if(!/^darts-[a-zA-Z0-9.-]+\.(?:webm|mp4)$/.test(name)||!(blob instanceof Blob)||blob.size===0)throw Error('Ungültige Videodatei');
 try{await folder.getFileHandle(name);throw Error('Dateiname bereits vorhanden. Bitte erneut speichern.');}
 catch(e){if(e.name!=='NotFoundError')throw e;}
 const handle=await folder.getFileHandle(name,{create:true});
 const writer=await handle.createWritable();
 try{await writer.write(blob);await writer.close();}
 catch(e){try{await writer.abort();}catch{}throw e;}
 return name;
}
// MediaRecorder wrapper, no microphone, bounded capture; callers decide save policy.
// Track ending/timeout/byte limit is explicitly partial, never a successful full replay.
export function recordVisit(stream,{Recorder=globalThis.MediaRecorder,limits=VIDEO_LIMITS,onDone=()=>{}}={}){
 if(typeof Recorder!=='function'||!stream||stream.getAudioTracks?.().length||!stream.getVideoTracks?.().some(t=>t.readyState==='live'))throw Error('Videoaufnahme benötigt einen aktiven stummen Kamerastream.');
 const mime=['video/webm;codecs=vp8','video/webm','video/mp4'].find(m=>Recorder.isTypeSupported?.(m));
 const rec=new Recorder(stream,{...(mime?{mimeType:mime}:{}),videoBitsPerSecond:1_500_000});
 let chunks=[],bytes=0,timer,reason=null,done=false;
 function finish(why='complete'){if(reason!==null)return;reason=why;clearTimeout(timer);if(rec.state!=='inactive')rec.stop();}
 rec.addEventListener('dataavailable',e=>{
  if(done||!e.data?.size)return;
  if(bytes+e.data.size>limits.clipBytes){chunks=[];bytes=0;reason='byte-limit';clearTimeout(timer);if(rec.state!=='inactive')rec.stop();return;}
  if(reason==='byte-limit'||reason==='recorder-error')return;
  chunks.push(e.data);bytes+=e.data.size;
 });
 rec.addEventListener('error',()=>{chunks=[];bytes=0;reason='recorder-error';clearTimeout(timer);if(rec.state!=='inactive')rec.stop();});
 rec.addEventListener('stop',()=>{
  if(done)return;done=true;clearTimeout(timer);
  const type=rec.mimeType||mime||chunks[0]?.type||'';
  const blob=bytes&&/^video\/(webm|mp4)(?:;|$)/.test(type)?new Blob(chunks,{type}):null;
  chunks=[];onDone({blob,reason:reason??'stream-ended'});
 });
 rec.start(1000);timer=setTimeout(()=>finish('duration-limit'),limits.clipMs);
 return {finish,state:()=>rec.state};
}
