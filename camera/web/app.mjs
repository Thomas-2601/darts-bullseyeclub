import {checkpointStore,CHECKPOINT_KEY} from '/src/session-checkpoint.mjs';
import {createTechniqueCamera} from '/src/technique-camera.mjs';
import {createProfile,restoreProfile,saveProfile,findProfile,deleteProfile,PROFILE_KEY} from '/src/calibration-profile.mjs';
import {createVideoHighlights} from '/src/video-highlights.mjs';
import {analyzeShots,compareShotAnalyses} from '/src/shot-analysis.mjs';
import {createEvidenceSet,addEvidence,relabelEvidence,previewEvidenceFrame,LIMITS} from '/src/evidence-set.mjs';
import {boardOverlay,suggestOuterEdge,inspectGeometry,GEOMETRY_REFS} from '/src/board-geometry.mjs';
import {inspectCalibration} from '/src/calibration-assistant.mjs';
import {createScanJournal,addScan,resolveScan,scanSummary} from '/src/scan-journal.mjs';
import {assessRobustScene} from '/src/robust-recognition.mjs';
import {inspectCamera} from '/src/camera-quality.mjs';
import {DEVICE_CHECKS,deviceReport} from '/src/device-test.mjs';
import {cameraError} from '/src/rig-diagnostics.mjs';
import {grayscaleRGBA} from '/src/detect.mjs';
import {recognize} from '/src/fusion.mjs';
import {assessScene,stablePair} from '/src/scene-state.mjs';
import {createVisitSession,confirmEmpty,flagRemoval,confirmDart,correctDart,finishSession,exportLabSession,sessionStats} from '/src/visit-session.mjs';
import {makeViews} from '/tools/synthetic.mjs';
const $=id=>document.getElementById(id);
let recoveryError=null,restoredSession=false,emptySuggested=false,strictThree=false;
const recovery=checkpointStore(localStorage);
let sendingToApp=false,liveClaim=null,liveSending=false,liveClaiming=false,liveOwner=null;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const text=(el,message)=>el.textContent=message;
const refs=[
 ['Bull-Mitte',0,0],['D20 · Außenkante mittig',0,-170],['D6 · Außenkante mittig',170,0],['D3 · Außenkante mittig',0,170],['D11 · Außenkante mittig',-170,0],
 ['D18 · Außenkante mittig (Prüfpunkt)',170*Math.sin(36*Math.PI/180),-170*Math.cos(36*Math.PI/180)],
 ['D16 · Außenkante mittig (Prüfpunkt)',170*Math.sin(234*Math.PI/180),-170*Math.cos(234*Math.PI/180)]
];
const cams=[];let devices=[],busy=false,last=null,pending=null,generation=0,session=null,calibrationId=null,auto=false,autoTimer=null,interrupted=false,exported=false,sessionRig=null,experimental=false,journal=createScanJournal(),evidence=createEvidenceSet(),evidenceEnabled=false,analysisCache=null,analysisSession=null,analysisRegion=null;
const checks={};
const technique=createTechniqueCamera({getDevices:()=>devices,getScoringDevices:()=>cams.flatMap(c=>[c.device,c.requested].filter(Boolean)),onLost:()=>videoHighlights.sourceLost(3)});
const videoHighlights=createVideoHighlights({getSession:()=>session,getStreams:()=>[...cams,technique.source()]});
const rigReport=()=>cams.map(c=>({id:c.id,quality:c.quality??null,calibration:c.calReport??null,geometry:c.geoReport??null,outline:c.overlay?{fullyVisible:c.overlay.fullyVisible,marginPx:c.overlay.marginPx}:null}));
for(const [id,label] of DEVICE_CHECKS){const row=document.createElement('label');row.className='history-row';const name=document.createElement('span');text(name,label);const sel=document.createElement('select');for(const [v,t] of [['open','Offen'],['pass','Bestanden'],['fail','Fehler']])sel.add(new Option(t,v));sel.value='open';sel.setAttribute('aria-label',label);sel.addEventListener('change',()=>{checks[id]=sel.value;refresh();});row.append(name,sel);$('device-checks').append(row);}
const fields=[...Array.from({length:20},(_,i)=>['S'+(i+1),'D'+(i+1),'T'+(i+1)]).flat(),'SB','DB','MISS'];
for(const f of fields){$('actual').add(new Option(f,f));if(f!=='MISS')$('target').add(new Option(f,f));}
$('actual').add(new Option('Feld auswählen',''),0);$('actual').value='';$('target').add(new Option('Unbekannt / freies Werfen',''),0);$('target').value='';
const now=()=>new Date().toISOString(),uid=()=>crypto.randomUUID();
const sessionOpen=()=>session&&session.phase!=='finished';
const note=m=>text($('status'),m);
function persist(next,options={experimental,strictThree}){
 try{recovery.save(next,options);session=next;text($('recovery-status'),'Bestätigter Stand lokal gesichert · '+next.entries.length+' Darts.');}
 catch(e){stopAuto();throw Error('Sicherung fehlgeschlagen: '+e.message+' · Wurf nicht übernommen. Original sichern, Speicher prüfen.');}
}
function restoreSaved(){
 try{const r=recovery.load();if(!r)return;
  session=r.session;experimental=r.experimental;strictThree=r.strictThree;interrupted=session.phase!=='finished';restoredSession=true;exported=false;
  $('board-id').value=session.boardId;$('equipment-id').value=session.equipmentId;$('target').value=session.target??'';$('robust').checked=experimental;$('strict-three').checked=strictThree;
  text($('recovery-status'),'Wiederhergestellt: '+session.entries.length+' bestätigte Darts. Keine Bilder, Videos, Live-Freigaben oder offenen Vorschläge übernommen.');
  note(interrupted?'Sitzung nach Neustart gesichert. Abschließen und exportieren, dann neue kalibrierte Sitzung starten.':'Abgeschlossene Sitzung wiederhergestellt. Exportieren oder neue Sitzung starten.');
 }catch(e){recoveryError=e.message;text($('recovery-status'),'Lokale Sicherung nicht lesbar. Original bleibt erhalten. '+e.message);note('Kamera-Sicherung prüfen; Rohdatei sichern.');}
}
function closeScan(disposition,actual=null,eventId=null){if(pending?.scanId)journal=resolveScan(journal,pending.scanId,{at:now(),disposition,actual,eventId});}
function clearPending(){closeScan('interrupted');pending=null;$('evidence-mark').checked=false;last=null;text($('result'),'Noch kein Test.');drawBoard(null);refresh();}
function stopCam(c){
 if(c.stream)for(const t of c.stream.getTracks())t.stop();
 c.stream=null;c.device='';c.video.srcObject=null;c.cal=null;c.before=null;c.empty=null;c.points=[];c.quality=null;c.calReport=null;c.calImage=null;c.calGray=null;c.edge=null;c.overlay=null;c.overlayVisible=false;c.geoPoints=[];c.geoReport=null;c.checking=false;c.restoredBoard=null;c.frozen=false;c.canvas.hidden=true;c.video.hidden=false;text(c.note,'Nicht verbunden');c.calBtn.disabled=true;c.retry.disabled=true;text(c.qualityNote,'');
}
function stopAuto(){auto=false;emptySuggested=false;clearTimeout(autoTimer);}
function stopAll(){liveClaim=null;videoHighlights.disable();technique.stop({notify:false});stopAuto();if(sessionOpen())interrupted=true;generation++;for(const c of cams)stopCam(c);clearPending();note('Alle eigenen Streams beendet.');}
function active(){return cams.filter(c=>c.stream);}
function ready(){const a=active();return a.length>=2&&a.every(c=>c.cal?.passed&&c.overlay?.fullyVisible&&!c.checking&&c.geoReport?.passed!==false&&(!c.restoredBoard||c.restoredBoard===$('board-id').value.trim()&&c.geoReport?.passed===true));}
function refresh(){
 if($('live-claim'))$('live-claim').disabled=busy||liveSending||liveClaiming||!!liveClaim||!sessionOpen()||interrupted||session?.phase!=='ready'||!!pending;
 if($('live-cancel'))$('live-cancel').disabled=!liveClaim||liveSending;
 const a=active(),valid=ready(),open=sessionOpen(),live=open&&!interrupted&&valid;
 $('evidence-mark').disabled=busy||!pending?.evidenceViews||evidence.examples.length>=LIMITS.examples||evidence.rawBytes>=LIMITS.rawBytes;
 $('evidence-preview').disabled=busy||!evidence.examples.length;$('evidence-export').disabled=busy||!evidence.examples.length;$('evidence-clear').disabled=busy||!evidence.examples.length;
 text($('evidence-summary'),evidence.examples.length+'/'+LIMITS.examples+' Beispiele · '+(evidence.rawBytes/1048576).toFixed(2)+' MiB Rohbilddaten · '+evidence.examples.filter(e=>e.actual!==null).length+' mit bestätigtem Feld');
 $('recovery-raw').disabled=!recoveryError;$('recovery-reset').disabled=!recoveryError;
 $('profiles-clear').disabled=busy||!!open;$('baseline').disabled=busy||!valid||!!session||!!recoveryError||($('strict-three').checked===true&&a.length<3);$('recognize').disabled=busy||!live||session.phase!=='ready'||!a.every(c=>c.before)||!!pending;
 $('auto').disabled=!live||(!auto&&(busy||session.phase!=='ready'||!!pending));text($('auto'),auto?'Automatische Vorschläge stoppen':'Automatische Vorschläge starten');
 $('empty').disabled=busy||!live||!!pending;$('actual').disabled=busy||!pending||!['candidate','unchanged'].includes(pending.scene.kind);
 $('accept').disabled=busy||!pending||!['candidate','unchanged'].includes(pending.scene.kind)||!$('actual').value;
 $('discard').disabled=busy||!pending;$('download').disabled=!last&&!session&&!cams.some(c=>c.quality||c.calReport)&&!Object.keys(checks).length; const d=deviceReport(checks,session),j=scanSummary(journal);text($('scan-summary'),j.recorded+' protokollierte Scans · '+j.discarded+' verworfen · '+j.stale+' veraltet · '+j.dropped+' ältere Einträge nicht mehr enthalten');text($('device-summary'),d.checks.filter(c=>c.status==='pass').length+'/'+d.checks.length+' manuell bestanden · '+d.fieldAccuracy.correct+'/'+d.fieldAccuracy.proposals+' korrekte Vorschläge');
 $('finish').disabled=busy||!open||!session.entries.length||!!pending;$('lab-export').disabled=busy||session?.phase!=='finished';if($('send-app'))$('send-app').disabled=busy||sendingToApp||session?.phase!=='finished';
 $('new-session').disabled=sendingToApp||busy||!session||(session.phase!=='finished'&&session.entries.length>0);
 for(const id of ['board-id','equipment-id','target','robust','strict-three','evidence-opt-in'])$(id).disabled=!!session||busy;
 $('permission').disabled=busy||!!open;$('demo').disabled=busy||!!open;$('stop').disabled=false;
 for(const c of cams){c.connect.disabled=busy||!!open||!c.select.value;c.select.disabled=busy||!!open;c.calBtn.disabled=busy||!!open||!c.stream;c.retry.disabled=busy||!!open||!c.stream||!c.frozen;c.back.disabled=busy||!!open||!c.frozen||!(c.checking?c.geoPoints.length:c.points.length);c.edgeBtn.disabled=busy||!!open||!c.edge||c.checking;c.outlineBtn.disabled=busy||!!open||!c.overlay||c.checking||!c.frozen;c.geometryBtn.disabled=busy||!!open||!c.stream||!c.cal?.passed;c.qualityBtn.disabled=busy||!!open||!c.stream;c.saveProfileBtn.disabled=busy||!!open||!c.stream||!c.cal?.passed||!c.geoReport?.passed||c.checking||(!!c.restoredBoard&&c.restoredBoard!==$('board-id').value.trim());c.loadProfileBtn.disabled=busy||!!open||!c.stream;c.forgetProfileBtn.disabled=busy||!!open||!c.stream;}
 technique.refresh();renderSession();renderAnalysis();
}
function renderSession(){
 const chips=$('visit-chips');chips.replaceChildren();let v=session?session.entries.filter(e=>e.visitId==='v'+session.visitNo):[];
 for(let i=0;i<3;i++){const el=document.createElement('span');text(el,v[i]?.hit??'–');if(session?.phase==='ready'&&i===session.dartNo)el.className='current';chips.append(el);}
 const status=session?(interrupted&&session.phase!=='finished'?(restoredSession?'Wiederhergestellt · abschließen und sichern':'Verbindung unterbrochen · vorhandene Darts sichern'):({'ready':'Aufnahme '+session.visitNo+' · Dart '+(session.dartNo+1)+'/3','await-removal':emptySuggested?'Board leer erkannt · bitte bestätigen':'Drei Darts bestätigt · Board leeren','review-removal':'Mögliche Entnahme · Board kontrollieren','await-empty':'Leeres Board bestätigen','finished':'Sitzung abgeschlossen'})[session.phase]):'Keine Sitzung gestartet.';
 text($('visit-status'),status);
 const metrics=$('metrics');metrics.replaceChildren();const h=$('history');h.replaceChildren();
 if(!session)return;const stats=sessionStats(session);
 text(metrics,stats.darts+' Darts · '+stats.visits+' Aufnahmen · '+stats.measured+' gemessene Positionen · '+stats.corrected+' Korrekturen · '+stats.agrees+'/'+stats.proposals+' Feldvorschläge stimmen mit Bestätigung überein');
 for(const e of session.entries.slice(-12).reverse()){
  const row=document.createElement('div');row.className='history-row';const label=document.createElement('span');text(label,e.visitId+' / '+e.dartNo+' · '+e.hit+(e.position?' · Messung':' · Manuell/ohne Position'));row.append(label);
  if(sessionOpen()){
   const sel=document.createElement('select');sel.setAttribute('aria-label','Korrektur '+e.visitId+' Dart '+e.dartNo);for(const f of fields)sel.add(new Option(f,f));sel.value=e.hit;sel.disabled=busy;
   sel.addEventListener('change',()=>{try{const at=now();const next=correctDart(session,{at,eventId:e.id,actual:sel.value,operatorConfirmed:true});const updatedEvidence=relabelEvidence(evidence,{at,eventId:e.id,actual:sel.value});persist(next);evidence=updatedEvidence;videoHighlights.corrected();note('Korrektur gespeichert; strittige Koordinate verworfen.');refresh();}catch(err){note(err.message);refresh();}});row.append(sel);
  }h.append(row);
 }
}
function hydrate(){
 for(const c of cams){const prev=c.select.value;c.select.replaceChildren(new Option('Kamera auswählen',''));for(const d of devices)c.select.add(new Option(d.label||'Kamera '+(devices.indexOf(d)+1),d.deviceId));if(devices.some(d=>d.deviceId===prev))c.select.value=prev;else if(devices[c.i])c.select.value=devices[c.i].deviceId;}
 refresh();
}
for(let i=0;i<3;i++){
 const section=document.createElement('article');section.className='camera';section.innerHTML='<h3>Kamera '+(i+1)+(i===2?' (optional)':'')+'</h3><select aria-label="Kamera '+(i+1)+' wählen"></select><button class="connect">Verbinden</button><button class="cal">Kalibrierbild</button><button class="retry">Neu kalibrieren</button><button class="back">Punkt zurück</button><button class="quality">Bildqualität prüfen</button><button class="edge">Kantenvorschlag übernehmen</button><button class="outline">Boardkontur ein/aus</button><button class="geometry">Innengeometrie prüfen</button><button class="profile-save">Kalibrierung merken</button><button class="profile-load">Profil laden &amp; prüfen</button><button class="profile-forget">Profil vergessen</button><video autoplay muted playsinline></video><canvas hidden></canvas><p class="note">Nicht verbunden</p><p class="quality-note muted"></p>';
 $('cameras').append(section);
 const c={i,id:'camera-'+(i+1),select:section.querySelector('select'),connect:section.querySelector('.connect'),calBtn:section.querySelector('.cal'),retry:section.querySelector('.retry'),back:section.querySelector('.back'),qualityBtn:section.querySelector('.quality'),edgeBtn:section.querySelector('.edge'),outlineBtn:section.querySelector('.outline'),geometryBtn:section.querySelector('.geometry'),saveProfileBtn:section.querySelector('.profile-save'),loadProfileBtn:section.querySelector('.profile-load'),forgetProfileBtn:section.querySelector('.profile-forget'),qualityNote:section.querySelector('.quality-note'),video:section.querySelector('video'),canvas:section.querySelector('canvas'),note:section.querySelector('.note'),stream:null,device:'',points:[],cal:null,before:null,frozen:false};
 cams.push(c);c.select.addEventListener('change',()=>refresh());c.connect.addEventListener('click',()=>guard(()=>connect(c)));c.calBtn.addEventListener('click',()=>guard(()=>freeze(c)));c.retry.addEventListener('click',()=>guard(()=>freeze(c)));
 c.saveProfileBtn.addEventListener('click',()=>guard(()=>{
  if(!c.cal?.passed||!c.geoReport?.passed||c.checking)throw Error('Zuerst Innengeometrie erfolgreich prüfen');
  const boardId=$('board-id').value.trim();if(c.restoredBoard&&c.restoredBoard!==boardId)throw Error('Anderes Board: neu kalibrieren');
  const p=createProfile({deviceId:c.device,boardId,width:c.cal.width,height:c.cal.height,pixels:c.points.map(p=>p.pixel),verifiedPixels:c.geoPoints,savedAt:now()});
  saveProfile(localStorage,p);text(c.note,'Kalibrierprofil lokal gespeichert. Beim Laden sind vier frische Prüfpunkte nötig.');
 }));
 c.loadProfileBtn.addEventListener('click',()=>guard(()=>{
  if(sessionOpen())throw Error('Sitzung zuerst abschließen');
  const boardId=$('board-id').value.trim(),p=findProfile(localStorage,{deviceId:c.device,boardId});
  if(!p)throw Error('Kein Profil für diese Kamera und Board-ID');
  // Block before capture and load. A failed restore cannot continue on the previous model.
  calibrationId=null;c.cal=null;c.calReport=null;c.overlay=null;c.geoReport=null;c.geoPoints=[];c.points=[];c.checking=false;c.restoredBoard=null;c.frozen=false;c.canvas.hidden=true;c.video.hidden=false;for(const x of cams)x.before=null;
  c.calGray=capture(c,true);const r=restoreProfile(p,{deviceId:c.device,boardId,width:c.calGray.width,height:c.calGray.height,cameraId:c.id});
  c.cal=r.report.model;c.calReport=r.report;c.overlay=r.overlay;c.points=r.rows;c.calImage=c.canvas.getContext('2d').getImageData(0,0,c.canvas.width,c.canvas.height);
  c.restoredBoard=boardId;c.geoPoints=[];c.checking=true;c.overlayVisible=false;c.edge=null;c.frozen=true;c.canvas.hidden=false;c.video.hidden=true;redrawMarks(c);
  text(c.note,'Profil geladen, NICHT freigegeben · leeres Board prüfen · 1/4: '+GEOMETRY_REFS[0].label+' · tatsächliche Kante anklicken');
 }));
 c.forgetProfileBtn.addEventListener('click',()=>guard(()=>{if(!window.confirm('Gespeichertes Kalibrierprofil dieser Kamera und Board-ID löschen?'))return;deleteProfile(localStorage,{deviceId:c.device,boardId:$('board-id').value.trim()});text(c.note,'Lokales Profil gelöscht. Aktuelle Kalibrierung bleibt bis zur Trennung erhalten.');}));
 c.back.addEventListener('click',()=>guard(()=>{if(c.checking){c.geoPoints.pop();redrawMarks(c);text(c.note,'Innenprüfung '+(c.geoPoints.length+1)+'/4: '+GEOMETRY_REFS[c.geoPoints.length].label);return;}c.points.pop();c.cal=null;c.calReport=null;c.overlay=null;c.overlayVisible=false;c.geoReport=null;c.edge=null;redrawMarks(c);text(c.note,'Punkt '+(c.points.length+1)+'/7: '+refs[c.points.length][0]);}));
 c.edgeBtn.addEventListener('click',()=>guard(()=>{if(!c.edge||c.checking)return;const idx=c.points.length-1;c.points[idx]={...c.points[idx],pixel:c.edge.pixel};c.edge=null;redrawMarks(c);text(c.note,'Kantenpunkt übernommen. Punkt '+(c.points.length+1)+'/7: '+refs[c.points.length][0]);}));
 c.outlineBtn.addEventListener('click',()=>guard(()=>{c.overlayVisible=!c.overlayVisible;redrawMarks(c);}));
 c.geometryBtn.addEventListener('click',()=>guard(()=>{if(!c.cal?.passed)return;c.calGray=capture(c,true);if(c.calGray.width!==c.cal.width||c.calGray.height!==c.cal.height){c.cal=null;c.overlay=null;throw Error('Auflösung geändert · neu kalibrieren');}c.calImage=c.canvas.getContext('2d').getImageData(0,0,c.canvas.width,c.canvas.height);c.video.hidden=true;c.canvas.hidden=false;c.frozen=true;c.geoPoints=[];c.geoReport=null;c.checking=true;c.overlayVisible=false;c.edge=null;text(c.note,'Innenprüfung 1/4: '+GEOMETRY_REFS[0].label+' · tatsächliche Kante anklicken');}));
 c.qualityBtn.addEventListener('click',()=>guard(async g=>{const f=capture(c);await wait(400);if(g!==generation)return;c.quality=inspectCamera(f,capture(c));const labels={'dark':'dunkel','bright':'hell','black-clipping':'Schwarz abgeschnitten','white-clipping':'Weiß abgeschnitten','low-contrast':'wenig Kontrast','low-detail':'wenig Details','unstable':'Bewegung','low-resolution':'kleine Auflösung'};text(c.qualityNote,c.quality.width+' × '+c.quality.height+' · Helligkeit '+c.quality.mean.toFixed(0)+'/255 · Kontrast '+c.quality.contrast+' · '+(c.quality.warnings.map(x=>labels[x]).join(', ')||'keine heuristischen Warnungen'));}));
 c.canvas.addEventListener('click',e=>{
  if(!c.frozen||busy||sessionOpen()||(!c.checking&&c.points.length>=refs.length))return;
  try{
   const rect=c.canvas.getBoundingClientRect(),pixel={x:(e.clientX-rect.left)*c.canvas.width/rect.width,y:(e.clientY-rect.top)*c.canvas.height/rect.height};
   if(pixel.x<0||pixel.y<0||pixel.x>=c.canvas.width||pixel.y>=c.canvas.height)return;
   if(c.checking){
    if(c.geoPoints.length>=GEOMETRY_REFS.length)return;
    c.geoPoints.push(pixel);redrawMarks(c);
    if(c.geoPoints.length===GEOMETRY_REFS.length){c.geoReport=inspectGeometry(c.cal,c.geoPoints);c.checking=false;if(c.restoredBoard&&!c.geoReport.passed){c.cal=null;c.overlay=null;c.restoredBoard=null;c.calReport=null;c.points=[];c.frozen=false;c.canvas.hidden=true;c.video.hidden=false;calibrationId=null;}text(c.note,(c.geoReport.passed?'Innenprüfung bestanden':'Innenprüfung fehlgeschlagen · keine Freigabe')+' · max. '+c.geoReport.maxMm.toFixed(2)+' mm · RMS '+c.geoReport.rmsMm.toFixed(2)+' mm');}
    else text(c.note,'Innenprüfung '+(c.geoPoints.length+1)+'/4: '+GEOMETRY_REFS[c.geoPoints.length].label);
    refresh();return;
   }
   c.edge=null;const [name,x,y]=refs[c.points.length];c.points.push({pixel,board:{x,y}});
   if(c.points.length>=2&&c.points.length<=5){const r=suggestOuterEdge(c.calGray,c.points[0].pixel,pixel);if(r.status==='suggestion'&&Math.abs(r.shiftPx)>0)c.edge=r;}
   redrawMarks(c);
   if(c.points.length===refs.length){
    c.calReport=inspectCalibration({cameraId:c.id,width:c.canvas.width,height:c.canvas.height,training:c.points.slice(0,5),validation:c.points.slice(5)});
    c.cal=c.calReport.model;c.overlay=c.cal.passed?boardOverlay(c.cal):null;
    text(c.note,(c.cal.passed?'Kalibrierung bestanden':'Kalibrierung fehlgeschlagen')+' · maximale Prüfabweichung '+c.cal.validation.max.toFixed(2)+' mm. '+(c.overlay&&!c.overlay.fullyVisible?'Boardkontur teilweise außerhalb des Bildes. Kamera neu ausrichten. ':'')+(c.calReport.suggestedReclick?'Möglicherweise Punkt '+c.calReport.suggestedReclick+' falsch. ':'')+c.calReport.points.map(p=>p.point+': '+p.errorMm.toFixed(1)+' mm').join(' · '));
   }else text(c.note,'Punkt '+(c.points.length+1)+'/7: '+refs[c.points.length][0]+(c.edge?' · Gelber Kantenvorschlag für letzten Lernpunkt (optional übernehmen, sonst weiterklicken).':''));
   refresh();
  }catch(e){if(!c.checking){c.cal=null;c.calReport=null;c.overlay=null;}text(c.note,e.message+' · Neu kalibrieren.');refresh();}
 });

}
async function guard(fn){if(busy)return;busy=true;const g=generation;refresh();try{await fn(g);}catch(e){if(g===generation)note(e.message);}finally{busy=false;refresh();}}
function media(){if(!navigator.mediaDevices?.getUserMedia)throw Error('Kamera-Freigabe benötigt einen geeigneten lokalen Browser. Öffne den Windows-Starter.');return navigator.mediaDevices;}
$('permission').addEventListener('click',()=>guard(async g=>{
 const m=media();let stream;try{stream=await m.getUserMedia({video:true,audio:false});}finally{stream?.getTracks().forEach(t=>t.stop());}
 if(g!==generation)return;devices=(await m.enumerateDevices()).filter(d=>d.kind==='videoinput'&&d.deviceId);hydrate();note(devices.length+' Videoquellen gefunden. Wähle unterschiedliche Kameras.');
}));
// Bei Fehlschlag mit anderen Werten neu versuchen.
// Wie im Gerätecheck (dort laufen drei Kameras): 1280x720 liefern die Kameras komprimiert (MJPEG), kleine Auflösungen unkomprimiert und damit mit mehr USB-Last.
const CAM_TRIES=[{w:1280,h:720,fps:30},{w:1280,h:720,fps:15},{w:640,h:480,fps:15},{w:640,h:480,fps:10}];
async function openCamera(id,n){
 let last;
 for(const t of CAM_TRIES){
  try{return await media().getUserMedia({video:{deviceId:{exact:id},width:{ideal:t.w},height:{ideal:t.h},frameRate:{ideal:t.fps}},audio:false});}
  catch(e){last=e;if(e?.name!=='NotReadableError'&&e?.name!=='AbortError')break;await new Promise(r=>setTimeout(r,400));}
 }
 const msg=last?.name==='NotReadableError'
  ?'Kamera '+n+' lässt sich nicht öffnen. Mögliche Ursachen: Autodarts oder ein anderes Programm hält die Kamera. Mehrere Kameras hängen am selben USB-Anschluss oder Hub (jede Kamera an einen eigenen Anschluss direkt am PC, vorne und hinten mischen). Oder die USB-Bandbreite reicht nicht.'
  :cameraError(last).hint;
 const err=new Error(msg);err.name=last?.name||'Error';throw err;
}
async function connect(c){
 const g=generation,id=c.select.value;calibrationId=null;if(!id)throw Error('Kamera auswählen');
 if(technique.device()===id)throw Error('Kamera wird für Wurftechnik verwendet. Zusatzkamera zuerst trennen.');
 if(cams.some(x=>x!==c&&x.device===id))throw Error('Kamera bereits verwendet');
 stopCam(c);for(const x of cams)x.before=null;clearPending();
 c.requested=id;technique.refresh();let stream;try{stream=await openCamera(id,cams.indexOf(c)+1);}finally{c.requested=null;}
 if(g!==generation){stream.getTracks().forEach(t=>t.stop());return;}
 c.stream=stream;c.device=id;c.video.srcObject=stream;
 try{await c.video.play();if(g!==generation)return;for(const t of stream.getVideoTracks())t.addEventListener('ended',()=>{if(c.stream!==stream)return;videoHighlights.disable();generation++;stopAuto();if(sessionOpen())interrupted=true;stopCam(c);for(const x of cams)x.before=null;clearPending();note('Kamera getrennt. Bitte neu verbinden und kalibrieren.');});text(c.note,'Verbunden · Kalibrierbild aufnehmen.');}
 catch(e){stopCam(c);throw e;}
}
function capture(c,visible=false){
 const v=c.video;if(!c.stream||v.readyState<2||!v.videoWidth||!v.videoHeight)throw Error('Kamera liefert noch kein Bild');
 const sc=Math.min(1,1920/v.videoWidth,1080/v.videoHeight),w=Math.floor(v.videoWidth*sc),h=Math.floor(v.videoHeight*sc);
 const cv=visible?c.canvas:document.createElement('canvas');cv.width=w;cv.height=h;const ctx=cv.getContext('2d',{willReadFrequently:true});ctx.drawImage(v,0,0,w,h);
 return grayscaleRGBA(w,h,ctx.getImageData(0,0,w,h).data);
}
function redrawMarks(c){
 const ctx=c.canvas.getContext('2d');ctx.putImageData(c.calImage,0,0);ctx.strokeStyle='#d1ff80';ctx.fillStyle='#d1ff80';ctx.lineWidth=2;
 if(c.overlayVisible&&!c.checking&&c.overlay){ctx.strokeStyle='#59d7ff';ctx.lineWidth=1;for(const line of [...c.overlay.rings.map(r=>r.points),...c.overlay.spokes]){ctx.beginPath();line.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();}ctx.strokeStyle='#d1ff80';ctx.lineWidth=2;}
 const points=c.checking?c.geoPoints:c.points.map(p=>p.pixel);
 points.forEach((pixel,i)=>{ctx.beginPath();ctx.arc(pixel.x,pixel.y,5,0,Math.PI*2);ctx.stroke();ctx.fillText(String(i+1),pixel.x+7,pixel.y-8);});
 if(c.edge&&!c.checking){ctx.strokeStyle='#ffd166';ctx.beginPath();ctx.arc(c.edge.pixel.x,c.edge.pixel.y,7,0,Math.PI*2);ctx.stroke();}
}
function freeze(c){
 calibrationId=null;c.restoredBoard=null;
 for(const x of cams)x.before=null;clearPending();c.cal=null;c.points=[];c.frozen=false;c.calReport=null;c.edge=null;c.overlay=null;c.overlayVisible=false;c.geoReport=null;c.geoPoints=[];c.checking=false;c.calGray=capture(c,true);c.calImage=c.canvas.getContext('2d').getImageData(0,0,c.canvas.width,c.canvas.height);c.canvas.hidden=false;c.video.hidden=true;c.frozen=true;text(c.note,'Punkt 1/7: '+refs[0][0]);
}
async function paired(a,g){
 const first=a.map(c=>capture(c));await wait(400);if(g!==generation)throw Error('Kamera unterbrochen');const settled=a.map(c=>capture(c));
 if(settled.some((f,i)=>f.width!==a[i].cal.width||f.height!==a[i].cal.height))throw Error('Neue Bildgröße: separate Sitzung und neu kalibrieren');
 return {first,settled};
}
$('baseline').addEventListener('click',()=>guard(async g=>{
 if(!ready()||session)throw Error('Mindestens zwei gültige Kalibrierungen, neue Sitzung nötig');
 const a=active(),{first,settled}=await paired(a,g);
 if(!first.every((f,i)=>stablePair(f,settled[i])))throw Error('Board/Kamera bewegt sich. Leeres Board erneut bestätigen.');
 calibrationId??=uid();
 const s=createVisitSession({sessionId:uid(),calibrationId,boardId:$('board-id').value,equipmentId:$('equipment-id').value,target:$('target').value||null,startedAt:now()});
 const mode=$('robust').checked===true,strict=$('strict-three').checked===true;if(strict&&a.length<3)throw Error('Strenger Modus benötigt drei Kameras');persist(confirmEmpty(s,{at:now(),scene:{kind:'empty-board'},operatorConfirmed:true}),{experimental:mode,strictThree:strict});
 journal=createScanJournal();experimental=mode;strictThree=strict;evidenceEnabled=$('evidence-opt-in').checked===true;sessionRig=rigReport();interrupted=false;restoredSession=false;exported=false;
 for(let i=0;i<a.length;i++){a[i].before=settled[i];a[i].empty=settled[i];a[i].video.hidden=false;a[i].canvas.hidden=true;a[i].frozen=false;}
 clearPending();videoHighlights.begin();note('Leeres Board als Referenz übernommen. Genau einen Dart werfen.');
}));
async function scan(g,automatic=false){
 const a=active();if(!sessionOpen()||interrupted||session.phase!=='ready'||!ready()||!a.every(c=>c.before&&c.empty)||pending)return;
 const {first,settled}=await paired(a,g);
 if(automatic&&!auto)return;
 const views=a.map((c,i)=>({cameraId:c.id,calibration:c.cal,empty:c.empty,before:c.before,after:first[i],settled:settled[i]}));const scene=(experimental?assessRobustScene:assessScene)(views,{requireThree:strictThree});
 if(!(automatic&&['unchanged','motion'].includes(scene.kind)))journal=addScan(journal,{at:now(),source:automatic?'automatic':'manual',scene});
 if(scene.kind==='motion'){if(!automatic)note('Bewegung erkannt. Bitte stillstehen und erneut versuchen.');return;}
 if(scene.kind==='empty-board'||scene.kind==='possible-removal'){
  persist(flagRemoval(session,{at:now(),scene}));stopAuto();note('Mögliche Dartentnahme erkannt. Board kontrollieren und leer bestätigen. Kein Wurf gespeichert.');return;
 }
 if(scene.kind==='unchanged'&&automatic)return;
 if(!['candidate','unchanged'].includes(scene.kind))return;
 pending={scene,a,settled,at:now(),scanId:journal.next-1,evidenceViews:evidenceEnabled?views:null};$('evidence-mark').checked=false;$('actual').value=scene.report?.status==='proposal'?scene.report.field:'';
 showReport(scene.report??{status:'review',reason:'unverändertes Bild',position:null,field:null},'measurement',scene);
 note(scene.kind==='unchanged'?'Keine Bildänderung. Nur einen tatsächlich geworfenen Dart manuell bestätigen (z.B. Rückpraller MISS).':'Überprüfe das tatsächliche Feld. Bei einer Korrektur wird keine Position gespeichert.');
}
$('recognize').addEventListener('click',()=>guard(g=>scan(g)));
async function scanRemoval(g){
 if(!auto||!sessionOpen()||session.phase!=='await-removal'||interrupted||!ready())return;
 const a=active(),{first,settled}=await paired(a,g);
 if(!auto||g!==generation)return;
 const scene=assessScene(a.map((c,i)=>({cameraId:c.id,calibration:c.cal,empty:c.empty,before:c.before,after:first[i],settled:settled[i]})),{awaitingRemoval:true});
 if(scene.kind==='empty-board'){
  journal=addScan(journal,{at:now(),source:'empty-check',scene});
  emptySuggested=true;note('Board leer erkannt. Kontrolliere das Board und bestätige „Board leer“. Kein Wurf gebucht.');
 }
}
async function autoTick(){
 if(!auto)return;
 if(!busy&&!pending&&sessionOpen()&&!interrupted){
  if(session.phase==='ready')await guard(g=>scan(g,true));
  else if(session.phase==='await-removal'&&!emptySuggested)await guard(g=>scanRemoval(g));
 }
 if(auto)autoTimer=setTimeout(autoTick,650);
}
$('auto').addEventListener('click',()=>{if(auto){stopAuto();note('Automatik gestoppt.');refresh();return;}auto=true;note('Automatik sucht nur nach Vorschlägen; jeder Dart muss bestätigt werden.');refresh();autoTick();});
$('strict-three').addEventListener('change',()=>refresh());$('actual').addEventListener('change',()=>refresh());$('board-id').addEventListener('input',()=>refresh());$('profiles-clear').addEventListener('click',()=>{if(sessionOpen())return;if(window.confirm('Alle lokal gemerkten Kalibrierprofile löschen?')){try{localStorage.removeItem(PROFILE_KEY);note('Alle gespeicherten Kalibrierprofile gelöscht. Aktuell verbundene Kameras bleiben unverändert.');}catch(e){note('Profile konnten nicht gelöscht werden: '+e.message);}}});
function saveMarked(disposition,actual=null,eventId=null){
 if(!pending?.evidenceViews||!$('evidence-mark').checked)return '';
 try{evidence=addEvidence(evidence,{sessionId:session.sessionId,scanId:pending.scanId,at:pending.at,mode:experimental?'experimental-v1':'baseline',disposition,actual,eventId,scene:pending.scene,views:pending.evidenceViews});return ' · Lernbild gemerkt.';}
 catch(err){return ' · Lernbild NICHT gespeichert: '+err.message;}
}
function showReport(r,source,scene=null){last={schema:'darts-tracker.recognition-diagnostic.v1',source,at:now(),report:r,scene:scene?{kind:scene.kind,diagnostics:scene.diagnostics}:null};const p=r.position;text($('result'),r.field?(r.status==='proposal'?'Vorschlag: ':'Manuell prüfen: ')+r.field+' · '+p.x.toFixed(1)+' / '+p.y.toFixed(1)+' mm'+(r.nearWire?' · Drahtnähe':'')+(r.cameras?' · '+r.cameras+'/'+(r.diagnostics?.length??r.cameras)+' Kameras':''):'Kein sicherer Vorschlag · '+r.reason);drawBoard(p);refresh();}
$('accept').addEventListener('click',()=>guard(()=>{
 if(!pending||!$('actual').value)throw Error('Tatsächliches Feld auswählen');
 const {a,settled,scene}=pending;
 const current=a.map(c=>capture(c));
 if(!current.every((f,i)=>stablePair(f,settled[i]))){const msg=saveMarked('stale');closeScan('stale');pending=null;$('evidence-mark').checked=false;stopAuto();throw Error('Board hat sich seit Erkennung verändert. Bitte erneut prüfen.'+msg);}
 const actual=$('actual').value;
 const next=confirmDart(session,{at:now(),scene,actual,operatorConfirmed:true});
 persist(next);
 for(let i=0;i<a.length;i++)a[i].before=settled[i];
 const evMsg=saveMarked('accepted',actual,next.entries.at(-1).id);closeScan('accepted',actual,next.entries.at(-1).id);pending=null;sendLiveConfirmed(next.entries.at(-1));$('evidence-mark').checked=false;last={...last,operatorConfirmedField:actual===scene.report?.field,actualField:actual,acceptedAsReference:true};
 if(session.phase==='await-removal'){videoHighlights.end('complete');emptySuggested=false;note('Aufnahme vollständig. Darts entfernen, dann leeres Board bestätigen.'+evMsg);}else note('Wurf bestätigt. Nächsten Dart werfen.'+evMsg);
 $('actual').value='';refresh();
}));
$('discard').addEventListener('click',()=>{const evMsg=saveMarked('discarded');closeScan('discarded');pending=null;$('evidence-mark').checked=false;stopAuto();$('actual').value='';note('Vorschlag verworfen. Referenz unverändert. Board kontrollieren und erneut prüfen.'+evMsg);refresh();});
$('empty').addEventListener('click',()=>guard(async g=>{liveClaim=null;
 const a=active(),{first,settled}=await paired(a,g);
 const scene=assessScene(a.map((c,i)=>({cameraId:c.id,calibration:c.cal,empty:c.empty,before:c.before,after:first[i],settled:settled[i]})),{awaitingRemoval:true});
 journal=addScan(journal,{at:now(),source:'empty-check',scene});
 if(scene.kind!=='empty-board'){emptySuggested=false;note('Leeres Board nicht sicher erkannt ('+scene.kind+'). Darts/Beleuchtung kontrollieren, nicht einfach neu referenzieren.');return;}
 const hadDarts=session.dartNo>0;persist(confirmEmpty(session,{at:now(),scene,operatorConfirmed:true}));emptySuggested=false;if(hadDarts)videoHighlights.end('partial-visit');for(let i=0;i<a.length;i++)a[i].before=settled[i];clearPending();videoHighlights.begin();note('Board leer bestätigt · nächste Aufnahme.');
}));
$('finish').addEventListener('click',()=>guard(()=>{liveClaim=null;stopAuto();videoHighlights.end('partial-visit');persist(finishSession(session,{at:now(),operatorConfirmed:true}));note('Sitzung abgeschlossen. Diagnose und Messsitzung jetzt sichern.');refresh();}));
$('new-session').addEventListener('click',()=>{if((session?.entries.length||journal.entries.length)&&!window.confirm(exported?'Hast du die exportierte Datei geprüft? Diese Sitzung wird jetzt aus dem Arbeitsspeicher entfernt.':'Sitzung noch nicht exportiert. Wirklich verwerfen?'))return;try{recovery.clear();text($('recovery-status'),'Lokale Sitzungssicherung entfernt.');}catch(e){note(e.message);return;}videoHighlights.end('interrupted');stopAuto();closeScan('interrupted');pending=null;session=null;restoredSession=false;liveClaim=null;liveOwner=null;sessionRig=null;journal=createScanJournal();evidenceEnabled=false;$('evidence-opt-in').checked=false;interrupted=false;exported=false;for(const c of cams){c.before=null;c.empty=null;}clearPending();note('Neue Sitzung möglich. Leeres Board bestätigen.');});
$('demo').addEventListener('click',()=>guard(()=>{if(active().length)stopAll();const report=recognize(makeViews({x:0,y:-103}));showReport(report,'synthetic-demo');note('Synthetisches Testbild, kein Kameratreffer.');}));
function download(data,name){const u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
$('recovery-raw').addEventListener('click',()=>{try{const raw=recovery.raw();if(raw===null)return;const u=URL.createObjectURL(new Blob([raw],{type:'text/plain'}));const a=document.createElement('a');a.href=u;a.download='darts-camera-rohsicherung.txt';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}catch(e){note(e.message);}});
$('recovery-reset').addEventListener('click',()=>{if(!recoveryError||!window.confirm('Beschädigte lokale Kamera-Sicherung ausdrücklich entfernen? Rohdatei vorher sichern.'))return;try{recovery.clear();recoveryError=null;text($('recovery-status'),'Lokale Sicherung entfernt.');refresh();}catch(e){note(e.message);}});
$('download').addEventListener('click',()=>{download({schema:'darts-tracker.workbench-diagnostic.v4',last,session,stats:session?sessionStats(session):null,deviceTest:deviceReport(checks,session),scanJournal:journal,scanSummary:scanSummary(journal),detectorMode:experimental?'experimental-v1':'baseline',requireThree:strictThree,cameras:sessionRig??rigReport()},'darts-camera-diagnose.json');});
$('evidence-export').addEventListener('click',()=>{if(evidence.examples.length)download(evidence,'darts-lernbilder-'+new Date().toISOString().slice(0,10)+'.json');});
$('evidence-preview').addEventListener('click',()=>guard(()=>{
 const p=previewEvidenceFrame(evidence,Number($('evidence-example').value)-1,Number($('evidence-camera').value)-1,$('evidence-role').value);
 const canvas=$('evidence-image');canvas.width=p.width;canvas.height=p.height;const ctx=canvas.getContext('2d'),img=ctx.createImageData(p.width,p.height);
 p.data.forEach((v,i)=>{img.data[i*4]=v;img.data[i*4+1]=v;img.data[i*4+2]=v;img.data[i*4+3]=255;});ctx.putImageData(img,0,0);canvas.hidden=false;text($('evidence-preview-note'),'Lokal · '+p.width+' × '+p.height+' · '+(p.actual??'kein bestätigtes Trefferfeld'));
}));
$('evidence-clear').addEventListener('click',()=>{if(evidence.examples.length&&window.confirm('Alle gemerkten Lernbilder aus dem Arbeitsspeicher löschen? Bereits exportierte Dateien bleiben erhalten.')){evidence=createEvidenceSet();$('evidence-image').width=1;$('evidence-image').height=1;$('evidence-image').hidden=true;text($('evidence-preview-note'),'');note('Gemerkte Lernbilder gelöscht.');refresh();}});
$('lab-export').addEventListener('click',()=>{try{download(exportLabSession(session),'darts-kamera-sitzung-'+session.sessionId+'.json');exported=true;note('Messsitzung zum manuellen Import bereit.');}catch(e){note(e.message);}});
async function liveRequest(action,data){
 const r=await fetch('/api/live-camera/'+action,data===undefined?{cache:'no-store',credentials:'same-origin'}:{method:'POST',headers:{'Content-Type':'application/json','X-Darts-Live':'confirmed-dart'},body:JSON.stringify(data),credentials:'same-origin',redirect:'error'});
 const body=await r.json();if(!r.ok)throw Error(body.error??'Live-Verbindung nicht erreichbar');return body.ticket;
}
const liveNote=t=>{if($('live-status'))text($('live-status'),t);};
$('live-claim')?.addEventListener('click',async()=>{
 if(liveClaim||liveClaiming||liveSending||busy||pending||!sessionOpen()||interrupted||session.phase!=='ready')return;
 const before=session;liveClaiming=true;refresh();
 try{
  const t=await liveRequest('status');
  if(t?.state!=='armed')throw Error('Zuerst in der Darts-App nächsten Dart freigeben.');
  if(liveOwner&&liveOwner!==t.context.playerId)throw Error('Diese Messsitzung gehört einem anderen Werfer. Erst Sitzung abschließen, sichern und neue Sitzung starten.');
  if(!window.confirm('Nächster Wurf für '+t.context.playerName+' · Rest '+t.context.rest+' · Dart '+t.context.dartNo+'?'))return;
  const c=await liveRequest('claim',{ticketId:t.id,sessionId:before.sessionId});
  if(session!==before||busy||pending||interrupted)throw Error('Sitzung hat sich geändert. Anfrage in App abbrechen.');
  liveOwner=c.context.playerId;liveClaim={...c,sessionId:before.sessionId};liveNote('Gekoppelt: '+c.context.playerName+' · jetzt einen Dart werfen und bestätigen.');
 }catch(e){liveNote(e.message);}
 finally{liveClaiming=false;refresh();}
});
$('live-cancel')?.addEventListener('click',()=>{liveClaim=null;liveNote('Kopplung gelöst. In der App Anfrage abbrechen.');refresh();});
async function sendLiveConfirmed(entry){
 const c=liveClaim;liveClaim=null;if(!c)return;
 if(c.sessionId!==session.sessionId){liveNote('Sitzung geändert. Nicht gesendet.');return;}
 liveSending=true;refresh();
 try{
  await liveRequest('submit',{ticketId:c.id,claimId:c.claimId,sessionId:c.sessionId,eventId:entry.id,hit:entry.hit,source:'measurement',operatorConfirmed:true});
  liveNote('Dart '+entry.hit+' an App gesendet. Scorer kontrollieren; erst danach nächsten Dart koppeln.');
 }catch(e){liveNote('Nicht bestätigt übertragen: '+e.message+' · Scorer prüfen, ggf. manuell korrigieren.');}
 finally{liveSending=false;refresh();}
}
$('send-app')?.addEventListener('click',async()=>{
 if(sendingToApp||busy||session?.phase!=='finished')return;
 sendingToApp=true;refresh();
 try{
  const response=await fetch('/api/transfer/session',{method:'POST',headers:{'Content-Type':'application/json','X-Darts-Transfer':'confirmed-session'},body:JSON.stringify(exportLabSession(session)),credentials:'same-origin',redirect:'error'});
  const r=await response.json();if(!response.ok||!r.ok)throw Error(r.error??'Übertragung fehlgeschlagen');
  note((r.duplicate?'Bereits im Eingang.':'An lokalen App-Eingang gesendet.')+' In der App gewünschtes Spielerprofil wählen → Performance Lab → Aktualisieren → Prüfen → Journal übernehmen. Original zusätzlich sichern.');
 }catch(e){note('Nicht übertragen: '+e.message+' · Messsitzung als JSON speichern.');}
 finally{sendingToApp=false;refresh();}
});
$('stop').addEventListener('click',stopAll);window.addEventListener('pagehide',stopAll);window.addEventListener('storage',e=>{if(e.key===CHECKPOINT_KEY||e.key===null){stopAll();recoveryError='Sicherung in anderem Tab geändert. Seite neu öffnen.';text($('recovery-status'),recoveryError);refresh();}});window.addEventListener('beforeunload',e=>{if(session?.entries.length||journal.entries.length||evidence.examples.length||videoHighlights.hasUnsaved()){e.preventDefault();e.returnValue='';}});
function drawBoard(p,cv=$('board'),span=390){
 const ctx=cv.getContext('2d'),s=cv.width/span;ctx.setTransform(s,0,0,s,cv.width/2,cv.height/2);ctx.clearRect(-span/2,-span/2,span,span);const seq=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
 for(let i=0;i<20;i++){const a=(i*18-9)*Math.PI/180-Math.PI/2,b=a+Math.PI/10;
  for(const [inner,outer,color] of [[15.9,99,i%2?'#ded2ad':'#202521'],[99,107,i%2?'#20894d':'#ac332b'],[107,162,i%2?'#ded2ad':'#202521'],[162,170,i%2?'#20894d':'#ac332b']]){ctx.beginPath();ctx.arc(0,0,outer,a,b);ctx.arc(0,0,inner,b,a,true);ctx.closePath();ctx.fillStyle=color;ctx.fill();}
  const t=(i*18)*Math.PI/180;ctx.fillStyle='#f0f3ef';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='14px system-ui';ctx.fillText(seq[i],185*Math.sin(t),-185*Math.cos(t));
 }
 for(const [r,color] of [[15.9,'#20894d'],[6.35,'#ac332b']]){ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();}
 if(p&&Math.abs(p.x)<195&&Math.abs(p.y)<195){ctx.beginPath();ctx.arc(p.x,p.y,5,0,2*Math.PI);ctx.fillStyle='#d1ff80';ctx.fill();ctx.strokeStyle='#101713';ctx.stroke();}
}
function renderAnalysis(){
 const region=$('analysis-region').value||'unspecified';
 $('analysis-export').disabled=busy||!session?.entries.length;
 if(analysisSession===session&&analysisRegion===region)return;
 analysisSession=session;analysisRegion=region;const summary=$('analysis-summary'),hints=$('analysis-hints'),cv=$('analysis-board');summary.replaceChildren();hints.replaceChildren();drawBoard(null,cv,540);
 const add=(label,value)=>{const a=document.createElement('div'),b=document.createElement('span'),c=document.createElement('strong');text(b,label);text(c,value);a.append(b,c);summary.append(a);};
 if(!session){analysisCache=null;add('Messung','Noch keine Sitzung');return;}
 const a=analyzeShots(session,{singleRegion:region});analysisCache=a;
 const mm=v=>v==null?'–':v.toFixed(1)+' mm',percent=v=>v==null?'–':(100*v).toFixed(0)+' %';
 add('Messabdeckung',a.measured+'/'+a.confirmed+' · '+percent(a.coverage));add('Zielfeld',a.fixedTarget??'Frei / gemischt');add('Zielfeldquote',percent(a.targetRate));add('RMS-Gruppierungsradius',a.measured>=2?mm(a.group.rmsRadiusMm):'–');add('80%-Radius',a.measured>=2?mm(a.group.r80Mm):'–');add('Abweichung Sollpunkt (RMS)',mm(a.targetStats?.rmsErrorMm));add('Mittlere Aufnahme-Streuung',mm(a.meanVisitRmsRadiusMm));add('Vollständig gemessene Aufnahmen',String(a.completeMeasuredVisits));
 if(a.targetStats){add('Mittlere Abweichung X',mm(a.targetStats.bias.xMm));add('Mittlere Abweichung Y',mm(a.targetStats.bias.yMm));}
 for(const h of a.hints){const p=document.createElement('p');text(p,h);hints.append(p);}
 const ctx=cv.getContext('2d');ctx.lineWidth=1.5;
 for(const p of a.points){ctx.fillStyle=a.fixedTarget&&p.hit===a.fixedTarget?'#d1ff80':'#69bbff';ctx.strokeStyle='#101713';ctx.beginPath();ctx.arc(p.x,p.y,3.8,0,Math.PI*2);ctx.fill();ctx.stroke();}
 if(a.group){const {center,ellipse}=a.group;ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(center.x,center.y,6,0,Math.PI*2);ctx.stroke();if(ellipse){ctx.strokeStyle='#fff';ctx.setLineDash([4,3]);ctx.beginPath();for(let i=0;i<=72;i++){const t=i*Math.PI*2/72,x=ellipse.majorMm*Math.cos(t),y=ellipse.minorMm*Math.sin(t),X=center.x+x*Math.cos(ellipse.angleRad)-y*Math.sin(ellipse.angleRad),Y=center.y+x*Math.sin(ellipse.angleRad)+y*Math.cos(ellipse.angleRad);if(i===0)ctx.moveTo(X,Y);else ctx.lineTo(X,Y);}ctx.stroke();ctx.setLineDash([]);}}
 const aim=a.targetStats?.aim;if(aim){ctx.strokeStyle='#ffd166';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(aim.x-8,aim.y);ctx.lineTo(aim.x+8,aim.y);ctx.moveTo(aim.x,aim.y-8);ctx.lineTo(aim.x,aim.y+8);ctx.stroke();}
}
$('analysis-region').addEventListener('change',()=>refresh());
$('analysis-export').addEventListener('click',()=>{if(analysisCache?.confirmed)download(analysisCache,'darts-trefferbild-'+analysisCache.sessionId+'.json');});
let lastComparison=null;
function resetComparison(){lastComparison=null;$('compare-export').disabled=true;$('compare-results').replaceChildren();$('compare-warnings').replaceChildren();text($('compare-status'),'');}
for(const id of ['compare-a','compare-b','analysis-region'])$(id).addEventListener('change',resetComparison);
$('compare-run').addEventListener('click',()=>guard(async()=>{
 resetComparison();
 try{
  const files=[$('compare-a').files?.[0],$('compare-b').files?.[0]],region=$('analysis-region').value||'unspecified';
  if(files.some(f=>!f||f.size>4*1024*1024))throw Error('Zwei Messsitzungsdateien bis 4 MiB auswählen');
  const reports=await Promise.all(files.map(async f=>{const d=JSON.parse(await f.text());if(d.schema!=='darts-tracker.capture-session.v2')throw Error('Nur abgeschlossene Messsitzungen im v2-Format verwenden');return analyzeShots(d,{singleRegion:region});}));
  // A file selection may change during asynchronous reading; never show an outdated pair.
  if(files[0]!==$('compare-a').files?.[0]||files[1]!==$('compare-b').files?.[0]||region!==($('analysis-region').value||'unspecified'))return;
  const [a,b]=reports,c=compareShotAnalyses(a,b);lastComparison={reports,comparison:c};
  const add=(label,value)=>{const item=document.createElement('div'),l=document.createElement('span'),v=document.createElement('strong');text(l,label);text(v,value);item.append(l,v);$('compare-results').append(item);};
  const mm=n=>n==null?'–':(n>0?'+':'')+n.toFixed(1)+' mm';
  add('Messpositionen A → B',a.measured+' → '+b.measured);add('Messabdeckung A → B',(a.coverage*100).toFixed(0)+' % → '+(b.coverage*100).toFixed(0)+' %');add('Gruppierungsradius A → B',a.group.rmsRadiusMm.toFixed(1)+' → '+b.group.rmsRadiusMm.toFixed(1)+' mm');add('Delta Gruppierung',mm(c.deltaRmsRadiusMm));add('Delta Zielfeldquote',(c.deltaTargetRate>0?'+':'')+(100*c.deltaTargetRate).toFixed(1)+' Prozentpunkte');add('Delta Zielabweichung',mm(c.deltaRmsErrorMm));
  for(const w of c.warnings){const p=document.createElement('p');text(p,w);$('compare-warnings').append(p);}text($('compare-status'),'Verglichen: '+a.fixedTarget+' · B minus A. Negative Streuungsdifferenz bedeutet engere Gruppierung.');$('compare-export').disabled=false;
 }catch(e){text($('compare-status'),'Vergleich nicht möglich: '+e.message);}
}));
$('compare-export').addEventListener('click',()=>{if(lastComparison)download(lastComparison,'darts-trainingsvergleich.json');});
restoreSaved();drawBoard(null);hydrate();
