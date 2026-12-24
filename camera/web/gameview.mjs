// Spielansicht: alle kalibrierten Kameras zu einer Draufsicht des Boards zusammengesetzt, die 20 liegt oben.
// Läuft im Kamera-Origin (hier liegen die gespeicherten Kalibrierprofile) und wird von der App eingebettet.
import {readProfiles,restoreProfile} from '/src/calibration-profile.mjs';
import {buildLookup,compose} from '/src/topview.mjs';
import {createEngine} from '/src/livedetect.mjs';
import {grayscaleRGBA} from '/src/detect.mjs';
const $=id=>document.getElementById(id);
const SIZE=560,RADIUS=200,MS=110;
const cams=[];let lastFrames=null,refFrames=null,timer=null,gen=0,show=true,engine=null,marks=[],epoch=Date.now().toString(36),sent=0,lastState='',recent=[];
const DETECT=new URLSearchParams(location.search).get('detect')==='1';
const parentOrigin=(()=>{try{return location.ancestorOrigins?.[0]||new URL(document.referrer).origin;}catch(e){return '';}})();
const tell=o=>{try{if(parentOrigin&&parent!==window)parent.postMessage({bc:'cam',epoch,...o},parentOrigin);}catch(e){}};
const msg=t=>{$('msg').textContent=t;};
function stop(){gen++;engine=null;marks=[];clearTimeout(timer);for(const c of cams){c.stream?.getTracks().forEach(t=>t.stop());}cams.length=0;}
window.addEventListener('pagehide',stop);
$('grid').addEventListener('change',e=>{show=e.target.checked;});
let viewSel='0';const vs=$('view');if(vs)vs.addEventListener('change',e=>{viewSel=e.target.value;});
// Aufnahmen für die Fehlersuche: leeres Board merken, dann Wurf stecken lassen und Aufnahme speichern.
// Die Datei enthält die Kamerabilder als PNG und die Kalibrierung, damit der Erkennung offline nachgegangen werden kann.
function pngOf(frame,w,h){const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(frame),w,h),0,0);return c.toDataURL('image/png');}
function shot(frames){return frames?cams.map((c,i)=>({id:c.id,w:c.w,h:c.h,png:pngOf(frames[i],c.w,c.h),model:c.model})):null;}
$('save-ref').addEventListener('click',()=>{if(!lastFrames){msg('Noch kein Kamerabild da.');return;}refFrames=lastFrames;msg('Leeres Board gemerkt. Jetzt Darts stecken und „Aufnahme für Fehlersuche speichern“ drücken.');});
// Schnappschuss für das Fehlerpaket: aktuelle Bilder aller Kameras als JPEG, nur auf Anfrage der App
function jpgOf(frame,w,h){const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(frame),w,h),0,0);return c.toDataURL('image/jpeg',0.85);}
window.addEventListener('message',e=>{
 if(e.source!==parent||(parentOrigin&&e.origin!==parentOrigin)||e.data?.bc!=='cam-cmd'||e.data.cmd!=='snapshot')return;
 const now=lastFrames?cams.map((c,i)=>({id:c.id,w:c.w,h:c.h,jpeg:jpgOf(lastFrames[i],c.w,c.h)})):null;
 tell({type:'snapshot',id:String(e.data.id??''),at:new Date().toISOString(),now});
});
$('save-now').addEventListener('click',()=>{
 if(!lastFrames){msg('Noch kein Kamerabild da.');return;}
 const data={schema:'bullseyeclub.aufnahme.v1',createdAt:new Date().toISOString(),note:'Erkennung im Kamera-Origin, offline prüfbar',ref:shot(refFrames),now:shot(lastFrames)};
 const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='bullseyeclub-aufnahme-'+Date.now()+'.json';a.click();
 setTimeout(()=>URL.revokeObjectURL(url),2000);
 msg(refFrames?'Aufnahme gespeichert (mit leerem Board als Vergleich).':'Aufnahme gespeichert, aber ohne „Leeres Board“ gemerkt.');
});
function newestBoard(list){return [...list].sort((a,b)=>Date.parse(b.savedAt)-Date.parse(a.savedAt))[0]?.boardId;}
async function open(p,i,g,notes){
 const label='Kamera '+(i+1);
 try{
  const stream=await navigator.mediaDevices.getUserMedia({video:{deviceId:{exact:p.deviceId},width:{ideal:p.width},height:{ideal:p.height},frameRate:{ideal:15}},audio:false});
  if(g!==gen){stream.getTracks().forEach(t=>t.stop());return;}
  const video=document.createElement('video');video.muted=true;video.playsInline=true;video.srcObject=stream;
  await video.play();
  if(video.videoWidth!==p.width||video.videoHeight!==p.height){stream.getTracks().forEach(t=>t.stop());notes.push(label+': Auflösung '+video.videoWidth+'×'+video.videoHeight+' passt nicht zur Kalibrierung ('+p.width+'×'+p.height+'). Neu kalibrieren.');return;}
  const r=restoreProfile(p,{deviceId:p.deviceId,boardId:p.boardId,width:p.width,height:p.height,cameraId:'gv'+i});
  const canvas=document.createElement('canvas');canvas.width=p.width;canvas.height=p.height;
  cams.push({id:'gv'+i,model:r.report.model,stream,video,ctx:canvas.getContext('2d',{willReadFrequently:true}),w:p.width,h:p.height,lookup:buildLookup(r.report.model,{size:SIZE,radiusMm:RADIUS,width:p.width,height:p.height})});
 }catch(e){notes.push(label+': '+(e?.name==='NotReadableError'?'lässt sich nicht öffnen (belegt?)':String(e?.message??e).slice(0,80)));}
}
function drawGrid(ctx){
 const k=SIZE/(2*RADIUS),c=SIZE/2;
 ctx.save();ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=1;
 for(const r of [6.35,15.9,99,107,162,170]){ctx.beginPath();ctx.arc(c,c,r*k,0,Math.PI*2);ctx.stroke();}
 ctx.beginPath();for(let i=0;i<20;i++){const a=(i*18-9)*Math.PI/180;ctx.moveTo(c+15.9*k*Math.sin(a),c-15.9*k*Math.cos(a));ctx.lineTo(c+170*k*Math.sin(a),c-170*k*Math.cos(a));}ctx.stroke();
 ctx.fillStyle='rgba(255,255,255,.9)';ctx.font='bold 18px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('20',c,c-184*k);
 ctx.restore();
}
function drawMarks(ctx){
 const k=SIZE/(2*RADIUS),c=SIZE/2;
 ctx.save();
 marks.forEach((m,i)=>{const x=c+m.x*k,y=c+m.y*k;ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fillStyle=m.nearWire?'#ffb020':'#ff3b30';ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle='#fff';ctx.stroke();ctx.fillStyle='#fff';ctx.font='bold 13px system-ui';ctx.textAlign='left';ctx.fillText(String(i+1),x+8,y-6);});
 ctx.restore();
}
const REASONS={'too-few-cameras':'zu wenige Kameras sahen den Dart','disagreement':'Kameras widersprechen sich','parallel-lines':'Kameras zu ähnlich ausgerichtet','unstable-or-ambiguous':'Bild unruhig oder mehrdeutig','outside-calibrated-area':'außerhalb des Boards','calibration':'Kalibrierung ungültig','error':'Fehler'};
function detect(ctx,frames){
 try{
  const grays=frames.map((d,i)=>grayscaleRGBA(cams[i].w,cams[i].h,d));
  const ev=engine.push(grays);
  if(ev?.type==='dart'||ev?.type==='darts'){for(const d of ev.type==='darts'?ev.list:[ev]){marks.push({x:d.position.x,y:d.position.y,nearWire:d.nearWire});tell({type:'dart',n:++sent,hit:d.field,pos:{x:d.position.x,y:-d.position.y},nearWire:d.nearWire,cameras:d.cameras,guardMm:d.guardMm,at:new Date().toISOString()});recent.unshift('Dart '+d.field+' ('+d.cameras+' Kameras)');}}
  else if(ev?.type==='review'){const t=REASONS[ev.reason]||ev.reason;tell({type:'review',reason:ev.reason,text:t,perCam:ev.perCam});recent.unshift('Unsicher: '+t+' ['+ev.perCam.map(p=>p.id.slice(2)*1+1+':'+p.reason).join(' ')+']');}
  else if(ev?.type==='removed'){marks=[];tell({type:'removed'});recent.unshift('Darts entfernt');}
  if(recent.length>3)recent.length=3;
  const st=engine.state;
  if(ev||st!==lastState){lastState=st;$('det').textContent='Erkennung: '+st+(recent.length?' · '+recent[0]:'');}
  drawMarks(ctx);
 }catch(e){$('det').textContent='Erkennung gestört: '+String(e.message??e).slice(0,80);engine=null;}
}
function frame(g){
 if(g!==gen)return;
 const canvas=$('top'),ctx=canvas.getContext('2d');
 try{
  const frames=cams.map(c=>{c.ctx.drawImage(c.video,0,0,c.w,c.h);return c.ctx.getImageData(0,0,c.w,c.h).data;});
  // Standard: nur Kamera 1 (von oben auf das Board umgerechnet, die 20 liegt oben). „alle“ setzt alle Kameras zusammen.
  const sel=viewSel==='all'?cams.map((_,i)=>i):[Math.min(cams.length-1,+viewSel||0)];
  const img=ctx.createImageData(SIZE,SIZE);compose(img.data,sel.map(i=>cams[i].lookup),sel.map(i=>frames[i]));ctx.putImageData(img,0,0);
  lastFrames=frames;
  if(show)drawGrid(ctx);
  if(engine)detect(ctx,frames);
 }catch(e){msg('Anzeige gestört: '+String(e.message??e).slice(0,80));}
 timer=setTimeout(()=>frame(g),MS);
}
async function start(){
 stop();const g=gen;
 let profiles;
 try{profiles=readProfiles(localStorage);}catch(e){msg('Gespeicherte Kalibrierung nicht lesbar: '+e.message);return;}
 const boardId=new URLSearchParams(location.search).get('board')||newestBoard(profiles);
 const list=profiles.filter(p=>p.boardId===boardId).slice(0,3);
 if(!list.length){msg('Noch keine gespeicherte Kalibrierung. Erst Kameras kalibrieren und „Kalibrierung merken“ drücken.');return;}
 if(!navigator.mediaDevices?.getUserMedia){msg('Kamerazugriff nicht verfügbar.');return;}
 msg('Öffne '+list.length+' Kamera(s) …');
 const notes=[];
 for(const [i,p] of list.entries())await open(p,i,g,notes);
 if(g!==gen)return;
 $('info').textContent='Board '+boardId+' · '+cams.length+' von '+list.length+' Kameras';
 if(!cams.length){msg(notes.join(' ')||'Keine Kamera geöffnet.');return;}
 msg(notes.join(' '));
 if(DETECT){
  if(cams.length<2)$('det').textContent='Erkennung aus: Es braucht mindestens 2 geöffnete, kalibrierte Kameras.';
  else{engine=createEngine({cameras:cams.map(c=>({id:c.id,calibration:{...c.model,cameraId:c.id}})),settings:{stableFrames:2}});$('det').textContent='Erkennung: startet … Board bitte ruhig lassen.';tell({type:'ready',cameras:cams.length});}
 }
 frame(g);
}
start();
