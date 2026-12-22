// Assisted calibration and independent verification, never an automatic fit from an image.
import {pixelToBoard} from './calibration.mjs';
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const validFrame=f=>f&&Number.isInteger(f.width)&&Number.isInteger(f.height)&&f.width>=32&&f.height>=32&&f.width<=1920&&f.height<=1080&&f.data instanceof Uint8Array&&f.data.length===f.width*f.height;
const polar=(r,a)=>({x:r*Math.sin(a),y:-r*Math.cos(a)});
export const GEOMETRY_REFS=Object.freeze([0,90,180,270].map((a,i)=>Object.freeze({label:['T20','T6','T3','T11'][i]+' · Außenkante mittig',board:Object.freeze(polar(107,a*Math.PI/180))})));
export function boardToPixel(cal,p){
 if(!finite(p)||!cal?.h||cal.h.length!==9||!cal.h.every(Number.isFinite)||!finite({x:cal.pixelNorm?.cx,y:cal.pixelNorm?.cy})||!finite({x:cal.boardNorm?.cx,y:cal.boardNorm?.cy})||!Number.isFinite(cal.pixelNorm.s)||cal.pixelNorm.s<=0||!Number.isFinite(cal.boardNorm.s)||cal.boardNorm.s<=0)throw Error('Ungültiges Perspektivmodell');
 const h=cal.h,X=(p.x-cal.boardNorm.cx)*cal.boardNorm.s,Y=(p.y-cal.boardNorm.cy)*cal.boardNorm.s;
 const a=h[0]-X*h[6],b=h[1]-X*h[7],c=X*h[8]-h[2],d=h[3]-Y*h[6],e=h[4]-Y*h[7],f=Y*h[8]-h[5];
 const det=a*e-b*d;if(Math.abs(det)<1e-10)throw Error('Board außerhalb stabiler Projektion');
 const x=(c*e-b*f)/det/cal.pixelNorm.s+cal.pixelNorm.cx,y=(a*f-c*d)/det/cal.pixelNorm.s+cal.pixelNorm.cy;
 if(!finite({x,y})||Math.max(Math.abs(x),Math.abs(y))>1e6)throw Error('Ungültige Rückprojektion');
 return {x,y};
}
export function boardOverlay(cal){
 if(!cal?.passed)throw Error('Kalibrierung zuerst abschließen');
 // Inverse homography determinant is affine in normalized board coordinates.
 // A pole within r=170 would make projected rings meaningless even if clicks fit.
 const h=cal.h,detAt=p=>{const X=(p.x-cal.boardNorm.cx)*cal.boardNorm.s,Y=(p.y-cal.boardNorm.cy)*cal.boardNorm.s;return (h[0]-X*h[6])*(h[4]-Y*h[7])-(h[1]-X*h[7])*(h[3]-Y*h[6]);};
 const d0=detAt({x:0,y:0}),dx=detAt({x:1,y:0})-d0,dy=detAt({x:0,y:1})-d0;
 if(!Number.isFinite(d0)||Math.abs(d0)<=170*Math.hypot(dx,dy)+1e-8)throw Error('Perspektivmodell instabil im Boardbereich');
 const rings=[6.35,15.9,99,107,162,170].map(r=>({radius:r,points:Array.from({length:145},(_,i)=>boardToPixel(cal,polar(r,i*Math.PI*2/144)))}));
 const spokes=Array.from({length:20},(_,i)=>{const a=(i*18-9)*Math.PI/180;return [boardToPixel(cal,polar(15.9,a)),boardToPixel(cal,polar(170,a))];});
 const outer=rings.at(-1).points,margin=Math.min(...outer.map(p=>Math.min(p.x,p.y,cal.width-1-p.x,cal.height-1-p.y)));
 return {rings,spokes,center:boardToPixel(cal,{x:0,y:0}),marginPx:margin,fullyVisible:margin>=0};
}
// User supplies a rough outer-ring click and bull. Search only a local radial transect.
// Candidates are distinct peak clusters, not an automatic correction; polarity is unknown.
export function suggestOuterEdge(frame,bull,rough){
 if(!validFrame(frame)||!finite(bull)||!finite(rough))throw Error('Ungültige Bild-/Punktdaten');
 const {width:w,height:h,data}=frame;
 const inFrame=p=>p.x>=0&&p.x<w&&p.y>=0&&p.y<h;
 if(!inFrame(bull)||!inFrame(rough))throw Error('Punkt außerhalb Bild');
 const radius=Math.hypot(rough.x-bull.x,rough.y-bull.y);
 const fail=reason=>({status:'none',reason,pixel:null});
 if(radius<30)return fail('too-short');
 const ux=(rough.x-bull.x)/radius,uy=(rough.y-bull.y)/radius;
 const sample=(d,t)=>{
  const x=rough.x+d*ux-t*uy,y=rough.y+d*uy+t*ux;
  if(x<0||y<0||x>=w-1||y>=h-1)return null;
  const X=Math.floor(x),Y=Math.floor(y),a=x-X,b=y-Y;
  return (1-a)*(1-b)*data[Y*w+X]+a*(1-b)*data[Y*w+X+1]+(1-a)*b*data[(Y+1)*w+X]+a*b*data[(Y+1)*w+X+1];
 };
 const candidates=[];
 for(let d=-8;d<=8;d++){
  const diffs=[];for(let t=-2;t<=2;t++){const a=sample(d-1.5,t),b=sample(d+1.5,t);if(a===null||b===null)return fail('image-border');diffs.push(b-a);}
  diffs.sort((a,b)=>a-b);const signed=diffs[2];
  if(diffs.filter(v=>Math.sign(v)===Math.sign(signed)&&Math.abs(v)>=15).length>=4)candidates.push({d,strength:Math.abs(signed)});
 }
 if(!candidates.length)return fail('weak-edge');
 candidates.sort((a,b)=>b.strength-a.strength||Math.abs(a.d)-Math.abs(b.d)||a.d-b.d);
 const best=candidates[0];
 if(best.strength<25)return fail('weak-edge');
 if(candidates.some(c=>Math.abs(c.d-best.d)>=4&&c.strength>=best.strength*.7))return fail('ambiguous-edge');
 if(Math.abs(best.d)===8)return fail('search-limit');
 return {status:'suggestion',reason:null,pixel:{x:rough.x+best.d*ux,y:rough.y+best.d*uy},shiftPx:best.d,contrast:best.strength};
}
// Four predetermined interior references; independent actual clicks, no projected guesses.
export function inspectGeometry(cal,points){
 if(!cal?.passed||!Array.isArray(points)||points.length!==GEOMETRY_REFS.length)throw Error('Vier neue unabhängige Prüfpunkte nötig');
 const report=points.map((pixel,i)=>{
  if(!finite(pixel)||pixel.x<0||pixel.x>=cal.width||pixel.y<0||pixel.y>=cal.height)throw Error('Prüfpunkt außerhalb Bild');
  const actual=pixelToBoard(cal,pixel),expected=GEOMETRY_REFS[i].board;
  const dx=actual.x-expected.x,dy=actual.y-expected.y;
  return {label:GEOMETRY_REFS[i].label,pixel:{...pixel},dxMm:dx,dyMm:dy,errorMm:Math.hypot(dx,dy)};
 });
 const max=Math.max(...report.map(p=>p.errorMm)),rms=Math.sqrt(report.reduce((a,p)=>a+p.errorMm**2,0)/report.length);
 return {schema:'darts-tracker.independent-geometry.v1',points:report,maxMm:max,rmsMm:rms,passed:max<=3,limitMm:3,interpretation:'Unabhängige Klickabweichung; mögliche Perspektiv-/Linsen-/Montage- oder Bedienfehler, keine eindeutige Ursachenbestimmung'};
}
