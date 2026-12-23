// Einrichtungsassistent: Board wählen, gespeicherte Kalibrierung laden, neue Kameras mit automatischem Vorschlag einrichten.
// Der Vorschlag ist nie endgültig: der Nutzer sieht die Ringe im großen Bild und bestätigt oder zieht Punkte nach.
import {createProfile,saveProfile,readProfiles,deleteProfile,PROFILE_REFS} from '/src/calibration-profile.mjs';
import {calibrateCamera} from '/src/calibration.mjs';
import {boardOverlay,boardToPixel,suggestOuterEdge} from '/src/board-geometry.mjs';
import {findBoard,pixelFromEllipse,thetaFromPoint,estimateTheta,refineFromRing} from '/src/boardfinder.mjs';
import {refPixels,pickRotation} from '/src/boardfit.mjs';
import {cameraError} from '/src/rig-diagnostics.mjs';
const $=id=>document.getElementById(id);
const BOARD_KEY='darts-wizard-board',LABELS=['Bull','20','6','3','11','18','16'];
const msg=t=>{$('msg').textContent=t||'';};
let devices=[],boardId=localStorage.getItem(BOARD_KEY)||'';
function profiles(){try{return readProfiles(localStorage);}catch(e){msg('Gespeicherte Kalibrierung nicht lesbar: '+e.message);return [];}}
function fillBoards(){const l=$('boards');l.textContent='';for(const b of [...new Set(profiles().map(p=>p.boardId))]){const o=document.createElement('option');o.value=b;l.appendChild(o);}}
function curBoard(){const b=$('board').value.trim();if(!b){msg('Bitte zuerst einen Board-Namen eintragen.');return null;}localStorage.setItem(BOARD_KEY,b);boardId=b;return b;}
// Nach dem Speichern: Sind alle gefundenen Kameras (mindestens 2) kalibriert, geht es automatisch weiter zum Testdurchlauf der Erkennung.
let nextTimer=null;
function afterSave(){
 const b=$('board').value.trim(),ps=profiles().filter(p=>p.boardId===b),todo=devices.filter(d=>!ps.some(p=>p.deviceId===d.deviceId));
 clearTimeout(nextTimer);
 const go=()=>{try{parent.postMessage({bc:'wizard',next:'testlauf'},'*');}catch(e){}};
 const old=$('nextStep');if(old)old.remove();
 const box=document.createElement('div');box.id='nextStep';box.className='next-step';
 if(ps.length>=2&&!todo.length){
  box.innerHTML='<strong>Alle Kameras sind kalibriert.</strong> Nächster Schritt: Erkennung testen. Du wirfst Darts auf vorgegebene Felder und siehst, was erkannt wurde.';
  const go1=document.createElement('button');go1.className='primary';go1.textContent='Jetzt Erkennung testen';go1.addEventListener('click',()=>{clearTimeout(nextTimer);go();});
  const stay=document.createElement('button');stay.textContent='Noch hier bleiben';stay.addEventListener('click',()=>{clearTimeout(nextTimer);box.querySelector('small').textContent='';});
  const sm=document.createElement('small');sm.className='muted';sm.textContent=' Es geht in 6 Sekunden automatisch weiter.';
  box.append(document.createElement('br'),go1,stay,sm);
  nextTimer=setTimeout(go,6000);
 }else if(ps.length>=2){
  box.innerHTML='<strong>Gespeichert.</strong> Noch nicht kalibriert: '+todo.map(d=>String(d.label||'Kamera').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c])).join(', ')+'. Danach geht es zum Testdurchlauf der Erkennung. Mit '+ps.length+' Kameras kannst du schon jetzt testen.';
  const go1=document.createElement('button');go1.textContent='Jetzt schon Erkennung testen';go1.addEventListener('click',go);box.append(document.createElement('br'),go1);
 }else{
  box.innerHTML='<strong>Gespeichert.</strong> Für die Erkennung braucht es mindestens 2 kalibrierte Kameras. Kalibriere jetzt die nächste Kamera.';
 }
 $('cams').before(box);
}
function renderCams(){
 const root=$('cams');root.textContent='';
 const b=$('board').value.trim(),ps=profiles().filter(p=>p.boardId===b);
 $('boardInfo').textContent=b?(ps.length?ps.length+' Kamera(s) für „'+b+'“ gespeichert. Die Kalibrierung ist geladen und wird im Spiel benutzt.':'Für „'+b+'“ ist noch nichts gespeichert.'):'';
 if(!devices.length){root.innerHTML='<p class="muted">Noch keine Kameras gesucht. „Kameras suchen“ drücken.</p>';return;}
 devices.forEach((d,i)=>{
  const p=ps.find(x=>x.deviceId===d.deviceId),row=document.createElement('div');row.className='cam';
  const info=document.createElement('div');
  const name=document.createElement('strong');name.textContent=(d.label||'Kamera '+(i+1));
  const badge=document.createElement('span');badge.className='badge '+(p?'ok':'no');badge.textContent=p?'Kalibriert ('+p.width+'×'+p.height+', '+new Date(p.savedAt).toLocaleDateString('de-DE')+')':'Nicht kalibriert';
  info.append(name,document.createTextNode(' '),badge);
  const acts=document.createElement('div');acts.className='row';
  const go=document.createElement('button');go.textContent=p?'Prüfen / neu kalibrieren':'Kalibrieren';go.className=p?'':'primary';go.addEventListener('click',()=>calibrate(d,p));
  acts.appendChild(go);
  if(p){const del=document.createElement('button');del.textContent='Löschen';del.addEventListener('click',()=>{if(!window.confirm('Gespeicherte Kalibrierung dieser Kamera für „'+b+'“ löschen?'))return;deleteProfile(localStorage,{deviceId:p.deviceId,boardId:b});renderCams();});acts.appendChild(del);}
  row.append(info,acts);root.appendChild(row);
 });
}
async function findDevices(){
 if(!curBoard())return;msg('Suche Kameras …');
 try{
  const s=await navigator.mediaDevices.getUserMedia({video:true,audio:false});s.getTracks().forEach(t=>t.stop());
  devices=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput'&&d.deviceId);
  msg(devices.length?'':'Keine Kamera gefunden.');
 }catch(e){msg(cameraError(e).hint);devices=[];}
 fillBoards();renderCams();
}
async function grab(device){
 const tries=[{width:1280,height:720,frameRate:30},{width:1280,height:720,frameRate:15},{width:640,height:480,frameRate:15}];
 let last;
 for(const t of tries){
  try{
   const stream=await navigator.mediaDevices.getUserMedia({video:{deviceId:{exact:device.deviceId},width:{ideal:t.width},height:{ideal:t.height},frameRate:{ideal:t.frameRate}},audio:false});
   const v=document.createElement('video');v.muted=true;v.playsInline=true;v.srcObject=stream;await v.play();
   await new Promise(r=>setTimeout(r,700));
   const c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(v,0,0);
   stream.getTracks().forEach(tr=>tr.stop());
   return {canvas:c,width:c.width,height:c.height,data:x.getImageData(0,0,c.width,c.height).data};
  }catch(e){last=e;}
 }
 throw last;
}
// ---------- Editor ----------
const ed={frame:null,pts:[],theta:0,found:null,device:null,board:null,drag:-1,set20:false,scale:1,job:0,fit:null,k:0};
const tellParent=open=>{document.documentElement.style.overflow=open?'hidden':'';try{parent.postMessage({bc:'editor',open},'*');}catch{}}; // im großen Editor keine Bildlaufleiste dahinter
function runFit(){
 return new Promise(resolve=>{
  const f=ed.frame,id=++ed.job;
  let w;try{w=new Worker('/fitworker.mjs',{type:'module'});}catch{resolve(null);return;}
  const copy=f.data.slice().buffer,t=setTimeout(()=>{w.terminate();resolve(null);},45000);
  w.onmessage=e=>{clearTimeout(t);w.terminate();resolve(id===ed.job&&e.data.ok?e.data.fit:null);};
  w.onerror=()=>{clearTimeout(t);w.terminate();resolve(null);};
  w.postMessage({buffer:copy,width:f.width,height:f.height},[copy]);
 });
}
function placeFromFit(){
 const px=refPixels(ed.fit,PROFILE_REFS,ed.k);
 if(px.some(p=>!p)){return false;}
 ed.pts=px;clampPts();return true;
}
async function suggestFit(){
 $('edHint').textContent='Berechne Vorschlag aus dem Bild … (einige Sekunden)';ed.fit=null;draw();
 const fit=await runFit();
 if(fit&&fit.status==='suggestion'){
  ed.fit=fit;ed.found=null;
  ed.k=pickRotation(fit,{x:fit.params.cx,y:fit.params.cy-200});
  if(placeFromFit()){
   $('edHint').textContent='Vorschlag aus dem Boardmuster (Übereinstimmung '+Math.round(Math.min(1,fit.score)*100)+' %)'+(fit.refined?', an den Feldkanten nachgezogen (Kantenwert '+Math.round(fit.edge.before)+' → '+Math.round(fit.edge.after)+(Math.abs(fit.k)>.02?', Linsenverzeichnung '+(fit.k<0?'tonnenförmig':'kissenförmig')+' ausgeglichen':'')+')':'')+'. Prüfe die 20: liegt sie falsch, auf die 20 im Bild klicken („20 anklicken“) oder mit ↺ ↻ weiterschalten.';
   draw();return true;
  }
 }
 return false;
}
function noSuggestion(){
 ed.fit=null;ed.found=null;ed.pts=defaultPts();
 $('edHint').textContent='Kein automatischer Vorschlag möglich (Bull oder Boardmuster nicht sicher erkannt: Licht prüfen, Board ganz im Bild). Die Punkte sitzen als Grundstellung. Bitte Bull und äußere Punkte selbst setzen.';
 draw();
}
function suggest(){
 const f=ed.frame,found=findBoard(f.data,f.width,f.height);ed.found=found;
 if(found.status!=='suggestion'){ed.pts=defaultPts();$('edHint').textContent='Kein automatischer Vorschlag: '+found.reason+'. Bitte die Punkte selbst setzen.';return;}
 try{ed.theta=estimateTheta(f.data,f.width,f.height,found,{x:found.center.x,y:found.center.y-100}).theta;}catch{ed.theta=0;}
 placeFromFound();
 $('edHint').textContent='Vorschlag: '+found.note+(ed.ring?' (aus '+ed.ring+' Ringübergängen genau berechnet)':ed.refined?' ('+ed.refined+' Randpunkte auf die Kante eingerastet)':'')+'. Liegt die 20 nicht oben, „20 anklicken“ oder drehen.';
}
function placeFromFound(){
 ed.pts=PROFILE_REFS.map(r=>pixelFromEllipse(ed.found,ed.theta,r.x,r.y));ed.ring=0;
 try{const f=ed.frame,r=refineFromRing(f.data,f.width,f.height,ed.found,ed.theta,PROFILE_REFS);if(r){ed.pts=r.pixels;ed.ring=r.count;}}catch{}
 clampPts();if(!ed.ring)refineEdges();
}
// Äußere Punkte auf die echte Außenkante des Doppelrings einrasten lassen (nur wenn die Kante eindeutig ist)
function grayFrame(){
 if(ed.gray&&ed.gray.src===ed.frame)return ed.gray;
 const f=ed.frame,g=new Uint8Array(f.width*f.height);
 for(let i=0;i<g.length;i++)g[i]=(f.data[i*4]*0.3+f.data[i*4+1]*0.59+f.data[i*4+2]*0.11)|0;
 return ed.gray={src:f,width:f.width,height:f.height,data:g};
}
function refineEdges(){
 try{
  const g=grayFrame(),bull=ed.pts[0];let moved=0;
  for(let i=1;i<7;i++){
   const r=suggestOuterEdge(g,bull,ed.pts[i]);
   if(r.status==='suggestion'&&Math.abs(r.shiftPx)<=6){ed.pts[i]=r.pixel;moved++;}
  }
  ed.refined=moved;
 }catch(e){ed.refined=0;}
}
function defaultPts(){const f=ed.frame,cx=f.width/2,cy=f.height/2,r=Math.min(f.width,f.height)*0.38;return PROFILE_REFS.map(q=>({x:cx+q.x/170*r,y:cy+q.y/170*r}));}
const clampPts=()=>{const f=ed.frame;ed.pts=ed.pts.map(p=>({x:Math.min(f.width-1,Math.max(0,p.x)),y:Math.min(f.height-1,Math.max(0,p.y))}));};
function model(){
 const rows=ed.pts.map((pixel,i)=>({pixel,board:{...PROFILE_REFS[i]}}));
 try{const m=calibrateCamera({cameraId:'wizard',width:ed.frame.width,height:ed.frame.height,training:rows.slice(0,5),validation:rows.slice(5)},{maxTrainingMm:10,maxValidationMm:10});
  let ov=null;try{ov=boardOverlay(m);}catch{}return {m,ov};}catch(e){return {error:e.message};}
}
function draw(){
 const cv=$('edCanvas'),f=ed.frame,ctx=cv.getContext('2d');
 ctx.drawImage(f.canvas,0,0);
 const {m,ov,error}=model(),lw=Math.max(1.5,f.width/640);
 if(ov){
  ctx.lineWidth=lw;
  ov.rings.forEach((r,i)=>{ctx.strokeStyle=i===5||i===4?'rgba(255,230,80,.95)':'rgba(120,255,160,.85)';ctx.beginPath();r.points.forEach((p,k)=>k?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();});
  ctx.strokeStyle='rgba(255,255,255,.45)';ctx.beginPath();ov.spokes.forEach(s=>{ctx.moveTo(s[0].x,s[0].y);ctx.lineTo(s[1].x,s[1].y);});ctx.stroke();
  try{const t=boardToPixel(m,{x:0,y:-186});ctx.fillStyle='#fff';ctx.font='bold '+Math.round(f.width/40)+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('20',t.x,t.y);}catch{}
 }
 const r=Math.max(3.5,f.width/300);
 ed.pts.forEach((p,i)=>{
  ctx.beginPath();ctx.arc(p.x,p.y,r,0,7);ctx.fillStyle=i===ed.drag?'#ff5a5a':'rgba(255,90,60,.9)';ctx.fill();ctx.lineWidth=Math.max(1,lw*0.6);ctx.strokeStyle='#fff';ctx.stroke();
  ctx.fillStyle='#fff';ctx.font='bold '+Math.round(r*3)+'px system-ui';ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillText(LABELS[i],p.x+r+2,p.y-r);
 });
 const st=$('edStatus');
 if(error)st.textContent='Punkte passen nicht zusammen: '+error;
 else{const e=Math.max(m.train.max,m.validation.max);st.textContent='Abweichung der Punkte: '+e.toFixed(1)+' mm · '+(e<=3?'gut, speichern möglich.':'zu groß (über 3 mm). Punkte genauer an den äußeren Rand des Doppelrings setzen.')+(ov&&!ov.fullyVisible?' · Board ragt aus dem Bild.':'');}
}
function fitCanvas(){
 const f=ed.frame,cv=$('edCanvas');cv.width=f.width;cv.height=f.height;
 const st=document.querySelector('.ed-stage').getBoundingClientRect(),k=Math.min((st.width-12)/f.width,(st.height-12)/f.height);
 ed.scale=k;cv.style.width=Math.floor(f.width*k)+'px';cv.style.height=Math.floor(f.height*k)+'px';
}
function pos(e){const r=$('edCanvas').getBoundingClientRect();return {x:(e.clientX-r.left)/r.width*ed.frame.width,y:(e.clientY-r.top)/r.height*ed.frame.height};}
function loupe(p){
 const l=$('loupe'),c=l.getContext('2d'),f=ed.frame,s=32;l.hidden=false;
 c.fillStyle='#000';c.fillRect(0,0,160,160);c.drawImage($('edCanvas'),p.x-s/2,p.y-s/2,s,s,0,0,160,160);
 c.strokeStyle='#ff0';c.beginPath();c.moveTo(80,60);c.lineTo(80,100);c.moveTo(60,80);c.lineTo(100,80);c.stroke();void f;
}
$('edCanvas').addEventListener('pointerdown',e=>{
 const p=pos(e);
 if(ed.set20){ed.set20=false;$('edSet20').textContent='20 anklicken';if(ed.fit?.status==='suggestion'){ed.k=pickRotation(ed.fit,p);placeFromFit();}else if(ed.found?.status==='suggestion'){ed.theta=thetaFromPoint(ed.found,p);const bull=ed.pts[0];placeFromFound();ed.pts[0]=bull;}else ed.pts[1]=p;draw();return;}
 const lim=20/ed.scale;let best=-1,bd=lim;ed.pts.forEach((q,i)=>{const d=Math.hypot(q.x-p.x,q.y-p.y);if(d<bd){bd=d;best=i;}});
 ed.drag=best;if(best>=0){$('edCanvas').setPointerCapture(e.pointerId);loupe(p);}draw();
});
$('edCanvas').addEventListener('pointermove',e=>{if(ed.drag<0)return;const p=pos(e);ed.pts[ed.drag]=p;clampPts();draw();loupe(p);});
const endDrag=()=>{ed.drag=-1;$('loupe').hidden=true;draw();};
$('edCanvas').addEventListener('pointerup',endDrag);$('edCanvas').addEventListener('pointercancel',endDrag);
$('edSuggest').addEventListener('click',async()=>{if(!(await suggestFit()))noSuggestion();});
$('edSet20').addEventListener('click',()=>{ed.set20=!ed.set20;$('edSet20').textContent=ed.set20?'Jetzt die 20 im Bild anklicken':'20 anklicken';});
const rot=d=>{if(ed.fit?.status==='suggestion'){ed.k=(ed.k+(d>0?1:9))%10;placeFromFit();draw();return;}if(ed.found?.status!=='suggestion')return;ed.theta+=d*Math.PI/180;const bull=ed.pts[0];placeFromFound();ed.pts[0]=bull;draw();};
$('edRotL').addEventListener('click',()=>rot(-36));$('edRotR').addEventListener('click',()=>rot(36));
$('edCancel').addEventListener('click',()=>{$('editor').hidden=true;ed.job=0;tellParent(false);});
$('edSave').addEventListener('click',()=>{
 try{
  const {m,error}=model();if(error)throw Error(error);
  const verified=[0,90,180,270].map(a=>boardToPixel(m,{x:107*Math.sin(a*Math.PI/180),y:-107*Math.cos(a*Math.PI/180)}));
  const p=createProfile({deviceId:ed.device.deviceId,boardId:ed.board,width:ed.frame.width,height:ed.frame.height,pixels:ed.pts,verifiedPixels:verified,savedAt:new Date().toISOString()});
  saveProfile(localStorage,p);
  $('editor').hidden=true;ed.job=0;tellParent(false);msg('Gespeichert. Diese Kamera ist jetzt für „'+ed.board+'“ kalibriert.');fillBoards();renderCams();afterSave();
 }catch(e){$('edStatus').textContent='Speichern nicht möglich: '+(/Modell ungültig|nicht eindeutig|Prüfpunkte/.test(e.message)?'Die Punkte passen nicht zu einer ebenen Perspektive (über 3 mm Abweichung). Bitte einzelne Punkte nachziehen oder „Vorschlag neu“ drücken.':e.message);}
});
async function calibrate(device,saved){
 const b=curBoard();if(!b)return;msg('Öffne Kamera …');
 try{ed.frame=await grab(device);}catch(e){msg(cameraError(e).hint+' (Autodarts beendet? Kamera nicht von anderem Programm belegt?)');return;}
 msg('');ed.device=device;ed.board=b;ed.theta=0;ed.set20=false;
 $('edTitle').textContent='Kalibrieren: '+(device.label||'Kamera');
 $('editor').hidden=false;tellParent(true);fitCanvas();
 if(saved&&saved.width===ed.frame.width&&saved.height===ed.frame.height){ed.found=null;ed.fit=null;ed.pts=saved.pixels.map(p=>({...p}));$('edHint').textContent='Gespeicherte Kalibrierung geladen. Passen die Ringe noch? Dann einfach speichern, sonst nachziehen.';}
 else{ed.fit=null;ed.pts=defaultPts();draw();
  const ok=await suggestFit();
  if(!ok)noSuggestion();}
 draw();
}
window.addEventListener('resize',()=>{if(!$('editor').hidden&&ed.frame){fitCanvas();draw();}});
$('find').addEventListener('click',findDevices);
$('board').addEventListener('input',renderCams);
$('board').value=boardId||(profiles().at(-1)?.boardId??'');
fillBoards();renderCams();
if($('board').value&&profiles().some(p=>p.boardId===$('board').value))findDevices();
