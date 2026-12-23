// Spielansicht: alle kalibrierten Kameras zu einer Draufsicht des Boards zusammengesetzt, die 20 liegt oben.
// Läuft im Kamera-Origin (hier liegen die gespeicherten Kalibrierprofile) und wird von der App eingebettet.
import {readProfiles,restoreProfile} from '/src/calibration-profile.mjs';
import {buildLookup,compose} from '/src/topview.mjs';
const $=id=>document.getElementById(id);
const SIZE=560,RADIUS=200,MS=110;
const cams=[];let timer=null,gen=0,show=true;
const msg=t=>{$('msg').textContent=t;};
function stop(){gen++;clearTimeout(timer);for(const c of cams){c.stream?.getTracks().forEach(t=>t.stop());}cams.length=0;}
window.addEventListener('pagehide',stop);
$('grid').addEventListener('change',e=>{show=e.target.checked;});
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
  cams.push({stream,video,ctx:canvas.getContext('2d',{willReadFrequently:true}),w:p.width,h:p.height,lookup:buildLookup(r.report.model,{size:SIZE,radiusMm:RADIUS,width:p.width,height:p.height})});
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
function frame(g){
 if(g!==gen)return;
 const canvas=$('top'),ctx=canvas.getContext('2d');
 try{
  const frames=cams.map(c=>{c.ctx.drawImage(c.video,0,0,c.w,c.h);return c.ctx.getImageData(0,0,c.w,c.h).data;});
  const img=ctx.createImageData(SIZE,SIZE);compose(img.data,cams.map(c=>c.lookup),frames);ctx.putImageData(img,0,0);
  if(show)drawGrid(ctx);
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
 frame(g);
}
start();
