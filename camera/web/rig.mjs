import {cameraError,rigReport} from '/src/rig-diagnostics.mjs';
const $=id=>document.getElementById(id);
let devices=[],streams=new Set(),generation=0,busy=false,report=null;
const sels=[];
for(let i=0;i<3;i++){const label=document.createElement('label');label.textContent='Kamera '+(i+1);const select=document.createElement('select');select.add(new Option('Nicht gewählt',''));label.append(select);$('choices').append(label);sels.push(select);}
const warnings={'low-resolution':'geringe Auflösung','fps-unavailable':'Frame-Messung nicht verfügbar','no-frames':'keine Frames','low-delivery-rate':'geringe Bildrate','frame-gap':'Bildaussetzer','track-ended':'Verbindung beendet'};
const status=s=>$('status').textContent=s;
const stopTracks=stream=>stream?.getTracks().forEach(t=>t.stop());
function stop(){generation++;for(const s of streams)stopTracks(s);streams.clear();busy=false;for(const s of sels)s.disabled=false;$('discover').disabled=false;$('run').disabled=!devices.length;}
function begin(){stop();busy=true;for(const s of sels)s.disabled=true;$('discover').disabled=true;$('run').disabled=true;report=null;$('save').disabled=true;return generation;}
async function acquire(options,g){
 // Late permission grants after cancel must not keep the camera alive.
 let expired=false;const pending=navigator.mediaDevices.getUserMedia(options).then(s=>{if(expired||g!==generation){stopTracks(s);throw new DOMException('Stopped','AbortError');}streams.add(s);return s;});
 let timer;
 try{return await Promise.race([pending,new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;reject(new DOMException('Timeout','TimeoutError'));},15000);})]);}
 finally{clearTimeout(timer);}
}
$('cancel').addEventListener('click',()=>{stop();status('Test gestoppt. Kamerastreams beendet.');});
window.addEventListener('pagehide',stop);
$('discover').addEventListener('click',async()=>{
 const g=begin();
 try{
  if(!navigator.mediaDevices?.getUserMedia)throw new DOMException('Camera unavailable','SecurityError');
  const probe=await acquire({video:true,audio:false},g);stopTracks(probe);streams.delete(probe);
  const list=await navigator.mediaDevices.enumerateDevices();if(g!==generation)return;
  devices=list.filter(d=>d.kind==='videoinput'&&d.deviceId);
  sels.forEach((s,i)=>{s.replaceChildren(new Option('Nicht gewählt',''));devices.forEach((d,j)=>s.add(new Option(d.label||'USB-Kamera '+(j+1),d.deviceId)));s.value=devices[i]?.deviceId??'';});
  status(devices.length+' Videogeräte gefunden. Jetzt Blickwinkel wählen.');
 }catch(e){if(g===generation)status(cameraError(e).hint);}
 finally{if(g===generation)stop();}
});
async function preview(device,index,g){
 const card=document.createElement('article');card.className='camera';const h=document.createElement('h3');h.textContent='Kamera '+(index+1);const note=document.createElement('p');note.textContent='Verbindung wird geöffnet…';const video=document.createElement('video');video.muted=true;video.playsInline=true;card.append(h,video,note);$('results').append(card);
 let s,timer;
 try{
  s=await acquire({video:{deviceId:{exact:device},width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30}},audio:false},g);
  video.srcObject=s;
  await Promise.race([video.play(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new DOMException('Timeout','TimeoutError')),5000);})]);clearTimeout(timer);
  if(g!==generation)throw new DOMException('Stopped','AbortError');
  note.textContent='Verbunden · Messung folgt';
  return {s,video,note};
 }catch(error){clearTimeout(timer);stopTracks(s);streams.delete(s);note.textContent=cameraError(error).hint;return {error};}
}
async function sample(p){
 if(p.error)return p;
 const {s,video,note}=p,track=s.getVideoTracks()[0],start=performance.now(),frameTimes=[];
 const supported=typeof video.requestVideoFrameCallback==='function';let callback,done=false;
 function frame(now){if(done)return;frameTimes.push(Math.max(0,now-start));callback=video.requestVideoFrameCallback(frame);}
 if(supported)callback=video.requestVideoFrameCallback(frame);
 await new Promise(r=>setTimeout(r,5000));done=true;video.cancelVideoFrameCallback?.(callback);
 const sample={width:video.videoWidth,height:video.videoHeight,reportedFps:track.getSettings().frameRate,elapsedMs:performance.now()-start,frameTimes,supported,ended:track.readyState==='ended'};
 note.textContent=sample.width+' × '+sample.height+' · '+(supported?(frameTimes.length*1000/sample.elapsedMs).toFixed(1)+' Frames/s':'Frame-Messung nicht verfügbar');
 return sample;
}
$('run').addEventListener('click',async()=>{
 const selected=sels.map(s=>s.value).filter(Boolean);
 if(!selected.length||new Set(selected).size!==selected.length){status('Bitte unterschiedliche Kameras auswählen.');return;}
 const g=begin();$('results').replaceChildren();status('Streams werden geöffnet. Bitte warten.');
 try{
  const previews=[];for(const [i,d] of selected.entries()){previews.push(await preview(d,i,g));if(g!==generation)return;}
  status('Gleichzeitige Messung läuft – Tab im Vordergrund lassen.');
  const results=await Promise.all(previews.map(sample));if(g!==generation)return;
  report=rigReport({detected:devices.length,requested:selected.length,results});$('save').disabled=false;
  for(const [i,c] of report.cameras.entries()){const note=$('results').children[i].querySelector('p');if(c.metrics?.warnings.length)note.textContent+=' · Hinweise: '+c.metrics.warnings.map(x=>warnings[x]??x).join(', ');}
  status(report.allStreamsObserved?'Alle ausgewählten Streams lieferten Frames. Bericht sichern, dann kalibrieren.':'Nicht alle Streams messbar. Bericht prüfen und Fehler beheben.');
 }catch(e){if(g===generation)status(cameraError(e).hint);}
 finally{if(g===generation)stop();}
});
$('save').addEventListener('click',()=>{if(!report)return;const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='darts-kamera-geraetecheck.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);});
