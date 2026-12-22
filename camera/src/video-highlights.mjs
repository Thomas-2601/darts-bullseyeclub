import {createFolderStore,folderPermission} from './folder-preference.mjs';
import {VIDEO_LIMITS,scoreVisit,thresholdValue,clipName,recordVisit,saveClipToFolder} from './highlight-video.mjs';
// UI controller. Optional persistent browser directory handle; no video or path goes into normal diagnostics.
export function createVideoHighlights({getSession,getStreams,notify,folderStore=null}){
 const $=id=>document.getElementById(id);
 const persistent=!!folderStore||!!globalThis.indexedDB;folderStore??=createFolderStore();
 let folder=null,remembered=null,folderBusy=false,folderReadError=false,active=null,clips=[],previewUrl=null,sequence=0,stopping=false,enabled=false;
 const status=m=>{$('video-status').textContent=m;$('video-live-status').textContent=m;};
 function settings(){return {threshold:thresholdValue($('video-threshold').value),camera:Number($('video-camera').value),auto:$('video-auto').checked===true};}
 try{const p=JSON.parse(globalThis.localStorage?.getItem('darts-video-settings-v1')??'null');if(p){$('video-threshold').value=String(thresholdValue(p.threshold));if(Number.isInteger(p.camera)&&p.camera>=0&&p.camera<=3)$('video-camera').value=String(p.camera);}}catch{}
 for(const id of ['video-threshold','video-camera'])$(id).addEventListener('change',()=>{try{const p=settings();globalThis.localStorage?.setItem('darts-video-settings-v1',JSON.stringify({threshold:p.threshold,camera:p.camera}));}catch(e){status(e.message);}});
 function used(){return clips.reduce((n,c)=>n+c.blob.size,0);}
 function render(){
  $('video-toggle').textContent=enabled?'Videoaufnahme deaktivieren':'Videoaufnahme aktivieren';
  $('video-folder-label').textContent=folder?'Ordner: '+folder.name:'Kein Ordner gewählt · manueller Browserdownload';
  $('video-remember-label').textContent=remembered?'Gemerkter Ordner: '+remembered.name+' · Freigabe prüfen':(folderReadError?'Gemerkter Ordner konnte nicht gelesen werden · erneut auswählen':'Kein Ordner dauerhaft gemerkt');
  $('video-folder').disabled=folderBusy;$('video-folder-clear').disabled=folderBusy;$('video-folder-remember').disabled=folderBusy||!folder;$('video-folder-restore').disabled=folderBusy||!remembered;
  $('video-summary').textContent=clips.length+'/'+VIDEO_LIMITS.clips+' Clips · '+(used()/1048576).toFixed(1)+' MiB im Arbeitsspeicher';
  $('video-camera').disabled=enabled||!!active||stopping;$('video-threshold').disabled=enabled||!!active||stopping;$('video-auto').disabled=enabled||!!active||stopping;
  $('video-free-saved').disabled=!clips.some(c=>c.saved&&!c.saving);$('video-now').disabled=!active||stopping;$('video-next').disabled=!enabled||!!active||stopping;
  const list=$('video-clips');list.replaceChildren();
  for(const c of clips.slice().reverse()){
   const row=document.createElement('div');row.className='video-row';
   const label=document.createElement('span');label.textContent=c.score.points+' Punkte · '+c.score.darts+'/3 Darts · '+c.visitId+(c.reason==='complete'?'':' · Teilclip: '+c.reason)+(c.saved?' · gespeichert: '+c.savedFolder+'/'+c.savedName+(c.savedScore!==c.score.points?' (Dateiname enthält früheren Score)':''):c.downloaded?' · Download ausgelöst (Datei prüfen)':' · nicht gespeichert')+(c.originalScore!==c.score.points?' · Score nachträglich korrigiert':'');row.append(label);
   const button=(name,fn)=>{const b=document.createElement('button');b.textContent=name;b.addEventListener('click',fn);row.append(b);return b;};
   button('Vorschau',()=>{clearPreview();previewUrl=URL.createObjectURL(c.blob);$('video-preview').src=previewUrl;$('video-preview').hidden=false;});
   const storeButton=button(c.saved?'Weitere Kopie speichern':'Speichern',()=>{if(c.saved&&!window.confirm('Dieser Clip wurde bereits gespeichert. Wirklich eine weitere Kopie erstellen?'))return;return save(c,false);});storeButton.disabled=!!c.saving;
   const del=button('Clip entfernen',()=>{if(c.saving)return;if(!window.confirm('Clip aus dem Arbeitsspeicher entfernen? Bereits gespeicherte Dateien bleiben erhalten.'))return;clearPreview();clips=clips.filter(x=>x!==c);render();});del.disabled=!!c.saving;
   list.append(row);
  }
 }
 function clearPreview(){if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=null;$('video-preview').removeAttribute('src');$('video-preview').hidden=true;}
 async function save(c,automatic){
  if(c.saving||(automatic&&c.saved))return;const target=folder;c.saving=true;render();
  try{
   const savedScore=c.score.points;const name=clipName({score:savedScore,sessionId:c.sessionId,visitId:c.visitId,mime:c.blob.type,unique:crypto.randomUUID(),at:c.at});
   if(target){await saveClipToFolder(target,name,c.blob);c.saved=true;c.savedName=name;c.savedFolder=target.name;c.savedScore=savedScore;status('Gespeichert: '+name);}
   else if(!automatic){const url=URL.createObjectURL(c.blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30_000);status('Download ausgelöst. Bitte im Zielordner prüfen.');c.downloaded=true;}
   else status('Highscore-Clip bereit. Kein Zielordner – bitte manuell speichern.');
  }catch(e){status('Clip NICHT gespeichert: '+(e.name==='NotAllowedError'?'Ordnerzugriff verweigert. Ordner erneut auswählen.':e.message)+' · Clip bleibt verfügbar.');}
  finally{c.saving=false;render();}
 }
 function begin(){
  if(!enabled||active||stopping)return;
  const s=getSession();if(!s||s.phase!=='ready'||s.dartNo!==0)return;
  const cfg=settings();
  if(clips.length>=VIDEO_LIMITS.clips||used()+VIDEO_LIMITS.clipBytes>VIDEO_LIMITS.totalBytes){status('Videospeicher erreicht. Clips speichern und ausdrücklich entfernen; neue Aufnahme nicht gestartet.');return;}
  const stream=getStreams().find(c=>c.i===cfg.camera)?.stream;
  if(!stream){status('Video-Kamera nicht verbunden. Keine Aufnahme.');return;}
  const meta={sessionId:s.sessionId,visitId:'v'+s.visitNo,at:new Date().toISOString(),cfg,score:{points:0,darts:0},token:++sequence};
  try{
   active={...meta,record:null};
   active.record=recordVisit(stream,{onDone:({blob,reason})=>{
    if(active?.token===meta.token){meta.score=active.score;active=null;}
    stopping=false;
    if(blob){const current=getSession();if(current?.sessionId===meta.sessionId)meta.score=scoreVisit(current.entries,meta.visitId);
     const clip={...meta,blob,reason,originalScore:meta.score.points,saved:false};clips.push(clip);
     status((meta.score.points>=cfg.threshold?'Highscore! ':'')+meta.score.points+' Punkte · '+(reason==='complete'?'Clip bereit.':'Teilclip bereit ('+reason+').'));
     if(cfg.auto&&reason==='complete'&&meta.score.darts===3&&meta.score.points>=cfg.threshold)void save(clip,true);
    }else status('Video nicht verfügbar ('+reason+'). Score bleibt erhalten.');
    render();
    // A next visit may have started while recorder finalized. Only start before its first confirmed dart.
    const current=getSession();if(enabled&&current?.phase==='ready'&&current.dartNo===0&&(current.sessionId!==meta.sessionId||'v'+current.visitNo!==meta.visitId))begin();
   }});
   status('● Aufnahme läuft · Kamera '+(cfg.camera+1)+' · maximal 2 Minuten.');
  }catch(e){active=null;status('Videoaufnahme nicht gestartet: '+e.message);}
  render();
 }
 function end(reason='complete'){
  if(!active)return;
  const s=getSession();if(s?.sessionId===active.sessionId)active.score=scoreVisit(s.entries,active.visitId);
  stopping=true;active.record.finish(reason);render();
 }
 function corrected(){
  const s=getSession();if(!s)return;
  for(const c of clips)if(c.sessionId===s.sessionId)c.score=scoreVisit(s.entries,c.visitId);
  render();
 }
 $('video-toggle').addEventListener('click',()=>{
  if(enabled){enabled=false;end('manual-stop');status('Videoaufnahme deaktiviert.');render();return;}
  try{settings();if(typeof MediaRecorder!=='function')throw Error('Dieser Browser unterstützt keine Videoaufzeichnung.');
   if(!window.confirm('Lokale Videoaufnahme der ausgewählten Kamera aktivieren? Der gesamte Bildausschnitt kann sichtbar sein. Kein Ton, kein Upload.'))return;
   enabled=true;status('Bereit. Aufnahme startet am leeren Board vor dem ersten Dart.');begin();render();
  }catch(e){status(e.message);}
 });
 async function folderTask(fn){if(folderBusy)return;folderBusy=true;render();try{await fn();}catch(e){status(e.name==='AbortError'?'Ordnerwahl abgebrochen.':'Ordner: '+e.message);}finally{folderBusy=false;render();}}
 // Startup merely loads a remembered handle. It never prompts for permission or starts recording.
 if(persistent){folderBusy=true;void folderStore.read().then(h=>{remembered=h;}).catch(()=>{folderReadError=true;}).finally(()=>{folderBusy=false;render();});}
 $('video-folder').addEventListener('click',()=>folderTask(async()=>{
  if(typeof window.showDirectoryPicker!=='function')throw Error('Ordnerwahl nicht verfügbar. Browser-Downloadziel verwenden.');
  folder=await window.showDirectoryPicker({mode:'readwrite'});status('Zielordner ausgewählt. Optional dauerhaft merken.');
 }));
 $('video-folder-remember').addEventListener('click',()=>folderTask(async()=>{
  if(!folder)return;await folderStore.write(folder);remembered=folder;folderReadError=false;status('Ordner gemerkt. Aufnahme startet auch nach Neustart nur freiwillig.');
 }));
 $('video-folder-restore').addEventListener('click',()=>folderTask(async()=>{
  if(!remembered)return;
  // Called directly from a click, before any asynchronous query, for user activation.
  const permission=await folderPermission(remembered,{request:true});
  if(permission!=='granted')throw Error('Keine Schreibfreigabe. Bitte erneut Ordner auswählen.');
  folder=remembered;status('Gemerkter Ordner freigegeben.');
 }));
 $('video-folder-clear').addEventListener('click',()=>folderTask(async()=>{
  folder=null;
  try{await folderStore.clear();remembered=null;folderReadError=false;status('Ordner gelöst und gemerkte Freigabe entfernt. Dateien bleiben erhalten.');}
  catch(e){folderReadError=true;throw Error('Aktueller Ordner gelöst; dauerhafter Ordnerspeicher konnte nicht gelöscht werden. '+e.message);}
 }));
 $('video-free-saved').addEventListener('click',()=>{if(!window.confirm('Nur erfolgreich im Ordner gespeicherte Clips aus dem Arbeitsspeicher entfernen? Die Videodateien bleiben erhalten.'))return;clearPreview();clips=clips.filter(c=>!c.saved||c.saving);render();});
 $('video-now').addEventListener('click',()=>end('manual-stop'));
 $('video-next').addEventListener('click',()=>begin());
 render();
 return {begin,end,corrected,sourceLost(i){if(active?.cfg.camera===i||enabled&&Number($('video-camera').value)===i){enabled=false;end('interrupted');status('Videoquelle getrennt. Scoring bleibt unverändert.');render();}},disable(){enabled=false;end('interrupted');render();},hasUnsaved:()=>!!active||stopping||clips.some(c=>!c.saved)};
}
