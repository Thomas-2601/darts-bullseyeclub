import {pixelToBoard} from './calibration.mjs';
import {detectNewLine} from './detect.mjs';
const order=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
export function fieldAtPoint({x,y}){
 if(!Number.isFinite(x)||!Number.isFinite(y))throw Error('Ungültiger Boardpunkt');
 const r=Math.hypot(x,y);if(r>170)return 'MISS';if(r<=6.35)return 'DB';if(r<=15.9)return 'SB';
 const a=(Math.atan2(x,-y)*180/Math.PI+360)%360;
 return (r>=162?'D':r>=99&&r<107?'T':'S')+order[Math.floor(((a+9)%360)/18)];
}
function lineFor(cal,line){
 const p=pixelToBoard(cal,line.a),q=pixelToBoard(cal,line.b),dx=q.x-p.x,dy=q.y-p.y,n=Math.hypot(dx,dy);
 if(n<1e-6)throw Error('Projizierte Linie zu kurz');
 const a=-dy/n,b=dx/n;return {a,b,c:a*p.x+b*p.y};
}
function intersection(a,b){const d=a.a*b.b-a.b*b.a;return {det:Math.abs(d),x:(a.c*b.b-b.c*a.b)/d,y:(a.a*b.c-b.a*a.c)/d};}
function leastSquares(lines){
 const aa=lines.reduce((s,l)=>s+l.a*l.a,0),ab=lines.reduce((s,l)=>s+l.a*l.b,0),bb=lines.reduce((s,l)=>s+l.b*l.b,0),ac=lines.reduce((s,l)=>s+l.a*l.c,0),bc=lines.reduce((s,l)=>s+l.b*l.c,0),det=aa*bb-ab*ab;
 if(det<1e-7)return null;return {x:(ac*bb-bc*ab)/det,y:(aa*bc-ab*ac)/det};
}
// Estimate conservatively; radius is an engineering guard band, not a probability.
export function classifyUncertainty(position,radius=3){
 if(!Number.isFinite(radius)||radius<0||radius>30)throw Error('Ungültiger Sicherheitsradius');
 const field=fieldAtPoint(position),r=Math.hypot(position.x,position.y);
 const boundaries=[6.35,15.9,99,107,162,170];
 if(boundaries.some(b=>Math.abs(b-r)<=radius))return {field,nearWire:true};
 if(r>170||r<15.9)return {field,nearWire:false};
 const theta=(Math.atan2(position.x,-position.y)*180/Math.PI+360)%360;
 const offset=(((theta+9)%18)-9),dist=r*Math.sin((9-Math.abs(offset))*Math.PI/180);
 return {field,nearWire:dist<=radius};
}
export function fuseObservations(observations,{minAngleDeg=20,maxResidualMm=3,maxSpreadMm=6,minCameras=2,wireGuardMm=3}={}){
 if(!Array.isArray(observations)||observations.length<2||observations.length>4||new Set(observations.map(o=>o.cameraId)).size!==observations.length||!Number.isInteger(minCameras)||minCameras<2||minCameras>4||![minAngleDeg,maxResidualMm,maxSpreadMm,wireGuardMm].every(v=>Number.isFinite(v)&&v>0)||minAngleDeg>=90)throw Error('Ungültige Kamerafusion');
 const fail=(reason,diagnostics=[])=>({status:'review',reason,position:null,field:null,autoCommit:false,diagnostics});
 // A camera with motion/conflicting shape is a veto, not silently discarded.
 const diagnostics=observations.map(o=>({cameraId:o.cameraId,valid:!!o.calibration?.passed,reason:o.detection?.reason??null}));
 if(observations.some(o=>o.calibration?.cameraId!==o.cameraId||!o.calibration?.passed))return fail('calibration',diagnostics);
 if(observations.some(o=>o.detection?.ok!==true&&o.detection?.reason!=='no-change'))return fail('unstable-or-ambiguous',diagnostics);
 const usable=observations.filter(o=>o.detection?.ok);
 if(usable.length<minCameras)return fail('too-few-cameras',diagnostics);
 const lines=usable.map(o=>lineFor(o.calibration,o.detection.line));
 const pairs=[];for(let i=0;i<lines.length;i++)for(let j=i+1;j<lines.length;j++){
  const p=intersection(lines[i],lines[j]);if(p.det>=Math.sin(minAngleDeg*Math.PI/180))pairs.push(p);
 }
 if(!pairs.length)return fail('parallel-lines',diagnostics);
 const point=leastSquares(lines);if(!point||Math.hypot(point.x,point.y)>250)return fail('outside-calibrated-area',diagnostics);
 const residual=Math.max(...lines.map(l=>Math.abs(l.a*point.x+l.b*point.y-l.c)));
 const spread=Math.max(...pairs.map(p=>Math.hypot(p.x-point.x,p.y-point.y)));
 if(residual>maxResidualMm||spread>maxSpreadMm)return fail('disagreement',diagnostics);
 const calError=Math.max(...usable.map(o=>o.calibration.validation.max)),guard=Math.min(30,Math.max(wireGuardMm,calError+residual+spread));
 const {field,nearWire}=classifyUncertainty(point,guard);
 return {status:nearWire?'review':'proposal',reason:nearWire?'near-wire':null,position:point,field,nearWire,guardMm:guard,residualMm:residual,spreadMm:spread,cameras:usable.length,autoCommit:false,diagnostics};
}
export function recognize(frames,options={}){
 return fuseObservations(frames.map(f=>{
  const c=f.calibration;
  if(f.before?.width!==c?.width||f.before?.height!==c?.height)throw Error('Bildgröße anders als Kalibrierung');
  return {cameraId:f.cameraId,calibration:c,detection:detectNewLine(f.before,f.after,f.settled,options.detector)};
 }),options.fusion);
}
