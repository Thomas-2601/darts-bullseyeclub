// Auxiliary video source, never included in scoring calibration or recognition.
export function createTechniqueCamera({getDevices,getScoringDevices,onLost=()=>{},media=()=>navigator.mediaDevices}){
 const $=id=>document.getElementById(id);
 let stream=null,device='',generation=0,busy=false;
 const status=m=>$('tech-note').textContent=m;
 function refresh(){
  const sel=$('tech-device'),prev=sel.value,used=new Set(getScoringDevices());sel.replaceChildren(new Option('Zusatzkamera auswählen',''));
  for(const [i,d] of getDevices().entries())if(!used.has(d.deviceId))sel.add(new Option(d.label||'Videogerät '+(i+1),d.deviceId));
  sel.value=getDevices().some(d=>d.deviceId===prev&&!used.has(prev))?prev:'';
  sel.disabled=busy||!!stream;$('tech-connect').disabled=busy||!!stream||!sel.value;$('tech-stop').disabled=!busy&&!stream;
 }
 function stop({notify=true}={}){
  generation++;busy=false;const old=stream;stream=null;device='';if(old)for(const t of old.getTracks())t.stop();
  $('tech-preview').srcObject=null;status('Zusatzkamera getrennt.');refresh();if(notify&&old)onLost();
 }
 async function connect(){
  if(busy||stream)return;const chosen=$('tech-device').value;
  if(!chosen||getScoringDevices().includes(chosen)){status('Bitte eine andere, freie Kamera auswählen.');return;}
  if(!window.confirm('Zusatzkamera für die Wurftechnik aktivieren? Der gesamte Bildausschnitt kann sichtbar sein. Kein Mikrofon und kein Upload.'))return;
  const g=++generation;busy=true;device=chosen;refresh();let s,expired=false,timer;
  try{
   const pending=media().getUserMedia({video:{deviceId:{exact:chosen},width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30}},audio:false}).then(value=>{if(expired||g!==generation){value.getTracks().forEach(t=>t.stop());throw Error('Verbindungsversuch beendet');}return value;});
   s=await Promise.race([pending,new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;reject(Error('Keine Kamerafreigabe innerhalb von 15 Sekunden'));},15000);})]);clearTimeout(timer);
   if(g!==generation)return;if(getScoringDevices().includes(chosen))throw Error('Kamera inzwischen für Scoring belegt');
   stream=s;$('tech-preview').srcObject=s;await Promise.race([$('tech-preview').play(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Kein Videobild innerhalb von 5 Sekunden')),5000);})]);clearTimeout(timer);
   if(g!==generation)return;
   for(const t of s.getVideoTracks())t.addEventListener('ended',()=>{if(stream===s){stop();status('Zusatzkamera unterbrochen. Scoring-Kameras bleiben unverändert.');}});
   status('Zusatzkamera verbunden · als Videoquelle „Wurftechnik“ wählen.');
  }catch(e){if(s)s.getTracks().forEach(t=>t.stop());if(g===generation){stream=null;device='';$('tech-preview').srcObject=null;status(e.message);}}
  finally{clearTimeout(timer);if(g===generation){busy=false;refresh();}}
 }
 $('tech-device').addEventListener('change',()=>refresh());$('tech-connect').addEventListener('click',connect);$('tech-stop').addEventListener('click',()=>stop());
 refresh();return {refresh,stop,device:()=>device,source:()=>({i:3,stream})};
}
