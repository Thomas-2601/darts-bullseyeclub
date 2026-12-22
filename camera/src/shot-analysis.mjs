// Descriptive statistics for operator-confirmed camera positions, not independently measured ground truth.
import {fieldAtPoint} from './fusion.mjs';
const FIELD=/^(?:[SDT](?:[1-9]|1\d|20)|SB|DB|MISS)$/;
const validField=f=>typeof f==='string'&&FIELD.test(f);
const SECTORS=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
const norm=p=>Math.hypot(p.x,p.y),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
const pct=(sorted,p)=>{const index=(sorted.length-1)*p,lo=Math.floor(index);return sorted[lo]+(sorted[Math.ceil(index)]-sorted[lo])*(index-lo);};
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&norm(p)<=250;
export function nominalAim(target,singleRegion='unspecified'){
 if(!['unspecified','inner','outer'].includes(singleRegion))throw Error('Ungültiger Single-Bereich');
 if(target===null||target===undefined||target==='SB'||target==='MISS')return null;
 if(!validField(target))throw Error('Ungültiges Zielfeld');
 if(target==='DB')return {x:0,y:0,definition:'double-bull-center'};
 const [type,...digits]=target,n=Number(digits.join(''));
 const r=type==='D'?166:type==='T'?103:singleRegion==='inner'?(15.9+99)/2:singleRegion==='outer'?(107+162)/2:null;
 if(r===null)return null;
 const theta=SECTORS.indexOf(n)*Math.PI/10;
 return {x:r*Math.sin(theta),y:-r*Math.cos(theta),definition:type==='S'?'single-'+singleRegion+'-center':type==='D'?'double-center':'triple-center'};
}
function dispersion(points){
 if(!points.length)return null;
 const center={x:mean(points.map(p=>p.x)),y:mean(points.map(p=>p.y))};
 const radii=points.map(p=>dist(p,center)).sort((a,b)=>a-b);
 const xx=mean(points.map(p=>(p.x-center.x)**2)),yy=mean(points.map(p=>(p.y-center.y)**2)),xy=mean(points.map(p=>(p.x-center.x)*(p.y-center.y)));
 const discriminant=Math.hypot(xx-yy,2*xy),major=Math.sqrt(Math.max(0,(xx+yy+discriminant)/2)),minor=Math.sqrt(Math.max(0,(xx+yy-discriminant)/2));
 return {center,count:points.length,rmsRadiusMm:Math.sqrt(xx+yy),medianRadiusMm:pct(radii,.5),r80Mm:pct(radii,.8),maxRadiusMm:radii.at(-1),sdHorizontalMm:Math.sqrt(xx),sdVerticalMm:Math.sqrt(yy),ellipse:points.length>=3?{majorMm:major,minorMm:minor,angleRad:.5*Math.atan2(2*xy,xx-yy),definition:'population covariance, 1 SD axes, not confidence interval'}:null};
}
export function analyzeShots(session,{singleRegion='unspecified'}={}){
 if(!session||!['darts-tracker.camera-workbench.v1','darts-tracker.capture-session.v2'].includes(session.schema))throw Error('Unbekannter Messsitzungstyp');
 if(session.schema==='darts-tracker.capture-session.v2'&&(session.source!=='measurement'||session.coordinates!=='board-mm-x-right-y-down'))throw Error('Keine kamerabasierte mm-Messsitzung');
 for(const k of ['sessionId','boardId','equipmentId','calibrationId'])if(typeof session[k]!=='string'||!session[k].trim()||session[k].length>128)throw Error('Ungültige Sitzungskennung: '+k);
 const entries=session.schema==='darts-tracker.camera-workbench.v1'?session.entries:session.darts;if(!Array.isArray(entries)||entries.length>1000)throw Error('Ungültige Dartliste');
 if(!['unspecified','inner','outer'].includes(singleRegion))throw Error('Ungültiger Single-Bereich');
 const ids=new Set(),points=[],targets=new Set(),visits=new Map();let unknownTarget=0,corrected=0;
 for(const d of entries){
  if(typeof d?.id!=='string'||!d.id||ids.has(d.id)||!validField(d.hit)||typeof d.visitId!=='string'||!d.visitId||!Number.isInteger(d.dartNo)||d.dartNo<1||d.dartNo>3)throw Error('Ungültiger oder doppelter Dart');
  ids.add(d.id);if(!visits.has(d.visitId))visits.set(d.visitId,{darts:new Set(),points:[]});
  const v=visits.get(d.visitId);if(v.darts.has(d.dartNo))throw Error('Doppelte Dartnummer einer Aufnahme');v.darts.add(d.dartNo);
  if(d.target!==null&&d.target!==undefined){if(!validField(d.target)||d.target==='MISS')throw Error('Ungültiges Ziel');targets.add(d.target);}else unknownTarget++;
  if(d.observation?.corrected)corrected++;
  // Validated measurement only. Retained position must agree with confirmed field.
  if(d.position!==null&&d.position!==undefined){
   if(!finite(d.position)||fieldAtPoint(d.position)!==d.hit||d.observation?.corrected||d.observation?.measured===false)throw Error('Nicht vertrauenswürdige Trefferkoordinate');
   const p={id:d.id,visitId:d.visitId,dartNo:d.dartNo,hit:d.hit,x:d.position.x,y:d.position.y};points.push(p);v.points.push(p);
  }
 }
 const target=entries.length&&targets.size===1&&unknownTarget===0?[...targets][0]:null;
 const aim=nominalAim(target,singleRegion);
 const confirmed=entries.length, measured=points.length, coverage=confirmed?measured/confirmed:null;
 const hits=target?entries.filter(d=>d.hit===target).length:null;
 const group=dispersion(points);
 // Free throws or mixed targets: global spread is descriptive only, never a precision inference.
 const targetStats=aim&&group?{aim,bias:{xMm:group.center.x-aim.x,yMm:group.center.y-aim.y,distanceMm:dist(group.center,aim)},meanErrorMm:mean(points.map(p=>dist(p,aim))),rmsErrorMm:Math.sqrt(mean(points.map(p=>dist(p,aim)**2))),medianErrorMm:pct(points.map(p=>dist(p,aim)).sort((a,b)=>a-b),.5)}:null;
 const completeVisits=[...visits.values()].filter(v=>v.darts.size===3&&v.points.length===3);
 const visitRms=completeVisits.map(v=>dispersion(v.points).rmsRadiusMm);
 const hints=[];
 if(!confirmed)hints.push('Noch keine bestätigten Darts.');
 if(confirmed&&!measured)hints.push('Keine behaltenen Messkoordinaten. Trefferfelder werden nicht in künstliche Punkte umgerechnet.');
 if(!target&&confirmed)hints.push('Freies Werfen oder gemischte Ziele: Gesamtstreuung ist keine Aussage zur Zielpräzision.');
 if(target&&!aim)hints.push('Kein eindeutiger nomineller Sollpunkt: Single-Bereich wählen oder Bull/anderes festes Ziel trainieren.');
 if(measured===1)hints.push('Ein Messpunkt: keine belastbare Gruppierung berechenbar.');
 if(measured>0&&measured<10)hints.push('Kleine Stichprobe (<10 Messpositionen); Werte nur zur Orientierung.');
 if(coverage!==null&&coverage<.6)hints.push('Weniger als 60 % der Darts mit Koordinate; mögliche Auswahlverzerrung.');
 if(measured>=10&&coverage>=.6&&targetStats){
  const {xMm,yMm,distanceMm}=targetStats.bias;
  if(distanceMm>=5)hints.push('Nominelle mittlere Abweichung ≥5 mm: '+(xMm>=0?'rechts':'links')+' '+Math.abs(xMm).toFixed(1)+' mm / '+(yMm>=0?'unten':'oben')+' '+Math.abs(yMm).toFixed(1)+' mm. Im nächsten Training erneut prüfen; keine Aussage zur Ursache.');
  else hints.push('Mittlere Position innerhalb 5 mm des nominellen Punkts. Gruppierung und Einzelabweichungen separat beobachten.');
 }
 return {schema:'darts-tracker.shot-analysis.v1',sessionId:session.sessionId,boardId:session.boardId,equipmentId:session.equipmentId,calibrationId:session.calibrationId,phase:session.phase??'finished',confirmed,measured,withoutPosition:confirmed-measured,coverage,corrected:session.entries?corrected:null,fixedTarget:target,singleRegion,targetHits:hits,targetRate:target?hits/confirmed:null,group,targetStats,completeMeasuredVisits:completeVisits.length,meanVisitRmsRadiusMm:visitRms.length?mean(visitRms):null,hints,points};
}
export function compareShotAnalyses(a,b){
 if(!a?.fixedTarget||a.fixedTarget!==b?.fixedTarget||a.singleRegion!==b.singleRegion||a.boardId!==b.boardId||a.equipmentId!==b.equipmentId)throw Error('Vergleich benötigt gleiches festes Ziel, Single-Bereich, Board und Setup');
 if(a.sessionId===b.sessionId)throw Error('Zwei unterschiedliche Sitzungen wählen');
 if(!a.group||!b.group||a.measured<2||b.measured<2)throw Error('Beide Sitzungen benötigen mindestens zwei Messpositionen');
 return {schema:'darts-tracker.shot-comparison.v1',a:a.sessionId,b:b.sessionId,coverageA:a.coverage,coverageB:b.coverage,measuredA:a.measured,measuredB:b.measured,deltaRmsRadiusMm:b.group.rmsRadiusMm-a.group.rmsRadiusMm,deltaTargetRate:b.targetRate-a.targetRate,deltaRmsErrorMm:a.targetStats&&b.targetStats?b.targetStats.rmsErrorMm-a.targetStats.rmsErrorMm:null,
 warnings:[...(a.calibrationId!==b.calibrationId?['Andere Kalibrierung: nicht als unabhängige Leistungsänderung interpretieren.']:[]),...(Math.min(a.measured,b.measured)<10?['Kleine Stichprobe']:[]),...(Math.min(a.coverage,b.coverage)<.6?['Niedrige Messabdeckung']:[]),'Deskriptiver Vergleich, keine statistische Signifikanz oder kausale Trainingsbewertung.']};
}
