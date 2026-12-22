// Device diagnostics only: throughput is delivered video-frame callbacks, not sensor FPS.
const errors={
 NotAllowedError:'Kamerazugriff verweigert. Browser- und Windows-Datenschutzeinstellungen prüfen.',
 NotFoundError:'Keine passende Kamera gefunden. USB-Verbindung und Geräteauswahl prüfen.',
 NotReadableError:'Kamera nicht lesbar. Andere Kamera-Programme regulär schließen; USB und Treiber prüfen.',
 OverconstrainedError:'Gewünschte Kamera oder Bildparameter sind nicht verfügbar. Geräteauswahl erneuern.',
 AbortError:'Kamerastart abgebrochen. Verbindung prüfen und erneut versuchen.',
 SecurityError:'Kamerazugriff durch Sicherheitsrichtlinie blockiert. Lokale Adresse verwenden.',
 TimeoutError:'Kein laufendes Videobild innerhalb der Wartezeit.'
};
export function cameraError(error){const name=typeof error?.name==='string'&&Object.hasOwn(errors,error.name)?error.name:'Unknown';return {code:name,hint:errors[name]??'Kamera konnte nicht geprüft werden. Browser, Kabel und Treiber prüfen.'};}
export function summarizeFrames({width,height,reportedFps=null,elapsedMs,frameTimes=[],supported=true,ended=false}){
 if(!Number.isInteger(width)||width<0||!Number.isInteger(height)||height<0||!Number.isFinite(elapsedMs)||elapsedMs<0||!Array.isArray(frameTimes)||frameTimes.length>10000||frameTimes.some((x,i)=>!Number.isFinite(x)||x<0||x>elapsedMs||(i>0&&x<frameTimes[i-1])))throw Error('Ungültige Frame-Messung');
 const fps=supported&&elapsedMs>0?frameTimes.length*1000/elapsedMs:null;
 const intervals=frameTimes.slice(1).map((t,i)=>t-frameTimes[i]);
 const maxGap=intervals.length?Math.max(...intervals):null;
 const warnings=[];
 if(width<640||height<480)warnings.push('low-resolution');
 if(!supported)warnings.push('fps-unavailable');
 if(supported&&frameTimes.length===0)warnings.push('no-frames');
 if(fps!==null&&fps<15)warnings.push('low-delivery-rate');
 if(maxGap!==null&&maxGap>500)warnings.push('frame-gap');
 if(ended)warnings.push('track-ended');
 return {width,height,reportedFps:Number.isFinite(reportedFps)&&reportedFps>0?reportedFps:null,elapsedMs,frames:supported?frameTimes.length:null,deliveredFps:fps,maxGapMs:maxGap,warnings};
}
export function rigReport({detected,requested,results}){
 if(!Number.isSafeInteger(detected)||detected<0||!Number.isInteger(requested)||requested<1||requested>3||!Array.isArray(results)||results.length!==requested)throw Error('Ungültiger Gerätebericht');
 // Reconstruct all output fields; never spread browser device IDs, labels, or exception messages.
 const cameras=results.map((r,i)=>({camera:i+1,...(r.error?{error:cameraError(r.error)}:{metrics:summarizeFrames(r)})}));
 return {schema:'darts-tracker.rig-diagnostics.v1',detected,requested,cameras,allStreamsObserved:cameras.every(c=>c.metrics&&c.metrics.frames>0&&!c.metrics.warnings.includes('track-ended')),imagesStored:false,deviceIdsStored:false};
}
