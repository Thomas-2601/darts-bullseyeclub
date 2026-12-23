import {calibrateCamera} from './calibration.mjs';
import {boardToPixel} from './board-geometry.mjs';
// Automatischer Vorschlag für Boardlage im Kamerabild. Nur ein Vorschlag: der Nutzer bestätigt oder zieht die Punkte nach.
// Prinzip: die roten und grünen Felder (Doppel, Triple, Bull) liegen in Ringen um die Mitte. Ihre äußere Kante ergibt eine Ellipse.
const isRed=(r,g,b)=>r>110&&r>1.7*g&&r>1.7*b;
const isGreen=(r,g,b)=>g>80&&g>1.35*r&&g>1.15*b;
const median=a=>{const s=[...a].sort((x,y)=>x-y);return s.length?s[s.length>>1]:NaN;};
function solveLin(A,b){
 const n=b.length,M=A.map((r,i)=>[...r,b[i]]);
 for(let j=0;j<n;j++){
  let p=j;for(let i=j+1;i<n;i++)if(Math.abs(M[i][j])>Math.abs(M[p][j]))p=i;
  if(Math.abs(M[p][j])<1e-12)return null;
  [M[j],M[p]]=[M[p],M[j]];
  const q=M[j][j];for(let k=j;k<=n;k++)M[j][k]/=q;
  for(let i=0;i<n;i++)if(i!==j){const f=M[i][j];for(let k=j;k<=n;k++)M[i][k]-=f*M[j][k];}
 }
 return M.map(r=>r[n]);
}
// Ellipse (p-c)^T Q (p-c) = 1 aus Punkten, kleinste Quadrate. Rückgabe {c, A} mit p = c + A u, |u| = 1.
export function fitEllipse(pts){
 if(pts.length<8)return null;
 const mx=pts.reduce((s,p)=>s+p.x,0)/pts.length,my=pts.reduce((s,p)=>s+p.y,0)/pts.length;
 const sc=Math.sqrt(pts.reduce((s,p)=>s+(p.x-mx)**2+(p.y-my)**2,0)/pts.length)||1;
 const rows=pts.map(p=>{const x=(p.x-mx)/sc,y=(p.y-my)/sc;return [x*x,x*y,y*y,x,y];});
 const N=Array.from({length:5},(_,i)=>Array.from({length:5},(_,j)=>rows.reduce((s,r)=>s+r[i]*r[j],0)));
 const t=Array.from({length:5},(_,i)=>rows.reduce((s,r)=>s+r[i],0));
 const s=solveLin(N,t);if(!s)return null;
 const [a,b,c,d,e]=s,det=a*c-b*b/4;
 if(!(a>0&&det>0))return null;
 // Mittelpunkt: Gradient = 0
 const cx=(-(c*d)+(b*e)/2)/(2*det)*1,cy=(-(a*e)+(b*d)/2)/(2*det)*1;
 const k2=1+(a*cx*cx+b*cx*cy+c*cy*cy);
 const q11=a/k2,q12=b/2/k2,q22=c/k2;
 const tr=q11+q22,dt=q11*q22-q12*q12,disc=Math.sqrt(Math.max(0,tr*tr/4-dt));
 const l1=tr/2+disc,l2=tr/2-disc;
 if(!(l2>0))return null;
 const ang=0.5*Math.atan2(2*q12,q11-q22),ca=Math.cos(ang),sa=Math.sin(ang);
 const r1=1/Math.sqrt(l1),r2=1/Math.sqrt(l2);
 // A = V diag(r1,r2) V^T
 const A=[[ca*ca*r1+sa*sa*r2,ca*sa*(r1-r2)],[ca*sa*(r1-r2),sa*sa*r1+ca*ca*r2]].map(r=>r.map(v=>v*sc));
 return {c:{x:mx+cx*sc,y:my+cy*sc},A,axes:[r1*sc,r2*sc]};
}
export function findBoard(rgba,width,height,{step=2,bins=120}={}){
 if(!(rgba?.length>=width*height*4)||width<32||height<32)throw Error('Ungültiges Bild');
 let xs=[],ys=[];
 for(let y=0;y<height;y+=step)for(let x=0;x<width;x+=step){const o=(y*width+x)*4,r=rgba[o],g=rgba[o+1],b=rgba[o+2];if(isRed(r,g,b)||isGreen(r,g,b)){xs.push(x);ys.push(y);}}
 if(xs.length<80)return {status:'none',reason:'Zu wenig rote/grüne Felder im Bild gefunden'};
 let cx=median(xs),cy=median(ys);
 let keep=xs.map((_,i)=>i);
 for(let it=0;it<5;it++){
  const d=keep.map(i=>Math.hypot(xs[i]-cx,ys[i]-cy)),m=median(d);
  const next=keep.filter((i,j)=>d[j]<=1.7*m);
  if(next.length<60)break;
  keep=next;cx=median(keep.map(i=>xs[i]));cy=median(keep.map(i=>ys[i]));
 }
 // äußerste farbige Kante je Richtung
 const far=new Array(bins).fill(null);
 for(const i of keep){
  const dx=xs[i]-cx,dy=ys[i]-cy,d=Math.hypot(dx,dy),k=Math.floor(((Math.atan2(dy,dx)+Math.PI)/(2*Math.PI))*bins)%bins;
  if(!far[k]||d>far[k].d)far[k]={x:xs[i],y:ys[i],d};
 }
 const have=far.filter(Boolean);
 if(have.length<bins*0.6)return {status:'none',reason:'Das Board ist nicht vollständig im Bild oder nicht erkennbar'};
 // Ausreißer: Kante deutlich weiter weg als Nachbarn
 const good=[];
 for(let k=0;k<bins;k++){
  const p=far[k];if(!p)continue;
  const nb=[];for(let o=-4;o<=4;o++){const q=far[(k+o+bins)%bins];if(q&&o!==0)nb.push(q.d);}
  if(p.d<=1.12*median(nb)&&p.d>=0.8*median(nb))good.push(p);
 }
 let fit=fitEllipse(good);
 if(!fit)return {status:'none',reason:'Boardform konnte nicht berechnet werden'};
 // einmal Ausreißer entfernen und neu anpassen
 const resid=p=>{const dx=p.x-fit.c.x,dy=p.y-fit.c.y,det=fit.A[0][0]*fit.A[1][1]-fit.A[0][1]*fit.A[1][0];const ux=(fit.A[1][1]*dx-fit.A[0][1]*dy)/det,uy=(-fit.A[1][0]*dx+fit.A[0][0]*dy)/det;return Math.hypot(ux,uy)-1;};
 const inl=good.filter(p=>Math.abs(resid(p))<0.06);
 if(inl.length>=bins*0.5){const f2=fitEllipse(inl);if(f2)fit=f2;}
 const res=inl.length?Math.sqrt(inl.reduce((s,p)=>s+resid(p)**2,0)/inl.length):1;
 const ratio=fit.axes[1]/fit.axes[0],cover=inl.length/bins;
 const maxAxis=Math.max(...fit.axes);
 if(maxAxis>Math.max(width,height)*0.9||maxAxis<Math.min(width,height)*0.08)return {status:'none',reason:'Die gefundene Form ist für ein Board unplausibel'};
 // Bull: rote Fläche nahe der Mitte (ist bei Perspektive nicht die Ellipsenmitte)
 let bull=null;{const lim=0.16*Math.min(...fit.axes);let sx=0,sy=0,n=0;for(let y=Math.max(0,Math.floor(fit.c.y-lim));y<Math.min(height,fit.c.y+lim);y++)for(let x=Math.max(0,Math.floor(fit.c.x-lim));x<Math.min(width,fit.c.x+lim);x++){const o=(y*width+x)*4;if(isRed(rgba[o],rgba[o+1],rgba[o+2])&&Math.hypot(x-fit.c.x,y-fit.c.y)<lim){sx+=x;sy+=y;n++;}}if(n>=12)bull={x:sx/n,y:sy/n};}
 const confidence=Math.max(0,Math.min(1,cover*(1-Math.min(1,res*10))));
 return {status:'suggestion',center:fit.c,bull,A:fit.A,axes:fit.axes,axisRatio:Math.min(ratio,1/ratio),confidence,residual:res,coverage:cover,
  note:confidence>=0.6?'Gute Übereinstimmung':'Unsicher – bitte genau prüfen'};
}
// Pixelposition eines Boardpunktes (mm, y nach unten, 20 oben) aus der Ellipse, Drehung theta in Radiant (die 20 liegt in Bildrichtung theta).
export function pixelFromEllipse(found,theta,X,Y,outerMm=170){
 if(X===0&&Y===0&&found.bull)return {...found.bull};
 const c=Math.cos(theta),s=Math.sin(theta),u={x:(c*X-s*Y)/outerMm,y:(s*X+c*Y)/outerMm};
 return {x:found.center.x+found.A[0][0]*u.x+found.A[0][1]*u.y,y:found.center.y+found.A[1][0]*u.x+found.A[1][1]*u.y};
}
// Drehung so, dass die 20 (oben im Brett) in Richtung des angeklickten Bildpunktes liegt.
export function thetaFromPoint(found,pixel){
 const dx=pixel.x-found.center.x,dy=pixel.y-found.center.y,det=found.A[0][0]*found.A[1][1]-found.A[0][1]*found.A[1][0];
 const ux=(found.A[1][1]*dx-found.A[0][1]*dy)/det,uy=(-found.A[1][0]*dx+found.A[0][0]*dy)/det;
 return Math.atan2(ux,-uy);
}
// Feine Drehung aus dem Rot/Grün-Wechsel des Doppelrings (Periode 36°). Wählt unter den möglichen Drehungen die,
// bei der die 20 dem Bild-Oben am nächsten liegt (Kamera hängt/steht normalerweise aufrecht), der Nutzer kann umstellen.
export function estimateTheta(rgba,width,height,found,upPixel){
 const k=10,ratio=166/170;let sc=0,ss=0,n=0;
 for(let d=0;d<720;d++){
  const psi=d/720*2*Math.PI,ux=Math.sin(psi)*ratio,uy=-Math.cos(psi)*ratio;
  const x=Math.round(found.center.x+found.A[0][0]*ux+found.A[0][1]*uy),y=Math.round(found.center.y+found.A[1][0]*ux+found.A[1][1]*uy);
  if(x<0||y<0||x>=width||y>=height)continue;
  const o=(y*width+x)*4,r=rgba[o],g=rgba[o+1],b=rgba[o+2],v=isRed(r,g,b)?1:isGreen(r,g,b)?-1:0;
  if(!v)continue;sc+=v*Math.cos(k*psi);ss+=v*Math.sin(k*psi);n++;
 }
 const base=thetaFromPoint(found,upPixel);
 if(n<200)return {theta:base,fine:false};
 const t36=Math.atan2(ss,sc)/k,step=2*Math.PI/10;
 let best=t36,bd=1e9;
 for(let m=-6;m<=6;m++){const cand=t36+m*step,diff=Math.abs(((cand-base+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI);if(diff<bd){bd=diff;best=cand;}}
 return {theta:best,fine:true};
}

// Genauere Lage aus den Rot/Grün-Wechseln des Doppelrings: 18°-genaue Soll-Winkel ergeben viele Passpunkte, daraus eine echte Perspektive.
// Liefert die sieben Referenzpixel (wie PROFILE_REFS) oder null, wenn zu wenige Wechsel erkannt wurden.
export function refineFromRing(rgba,width,height,found,theta,refs){
 const N=1440,ratio=166/170,vals=[];
 for(let d=0;d<N;d++){
  const psi=d/N*2*Math.PI,ux=Math.sin(psi)*ratio,uy=-Math.cos(psi)*ratio;
  const x=found.center.x+found.A[0][0]*ux+found.A[0][1]*uy,y=found.center.y+found.A[1][0]*ux+found.A[1][1]*uy,xi=Math.round(x),yi=Math.round(y);
  let v=0;
  if(xi>=0&&yi>=0&&xi<width&&yi<height){const o=(yi*width+xi)*4;v=isRed(rgba[o],rgba[o+1],rgba[o+2])?1:isGreen(rgba[o],rgba[o+1],rgba[o+2])?-1:0;}
  vals.push({psi,x,y,v,in:xi>=0&&yi>=0&&xi<width&&yi<height});
 }
 // Wechsel suchen: letzter farbiger Wert vor einer Lücke zählt
 const pts=[];let last=null;
 const start=vals.findIndex(p=>p.v!==0);if(start<0)return null;
 for(let k=0;k<=N;k++){
  const p=vals[(start+k)%N];if(p.v===0)continue;
  if(last&&p.v!==last.v){
   // Wechsel liegt zwischen last und p; Mittelpunkt, nur wenn die Lücke klein ist (sonst unsicher)
   let dpsi=((p.psi-last.psi)%(2*Math.PI)+2*Math.PI)%(2*Math.PI);
   if(dpsi<0.08){pts.push({psi:last.psi+dpsi/2,x:(p.x+last.x)/2,y:(p.y+last.y)/2});}
  }
  last=p;
 }
 const rows=[],used=new Set(),g=Math.PI/180;
 for(const t of pts){
  const beta=Math.round(((t.psi-theta)/g-9)/18)*18+9,key=((beta%360)+360)%360;
  const exact=((t.psi-theta)/g-9)/18;if(Math.abs(exact-Math.round(exact))>0.28)continue; // zu weit von einem erwarteten Wechsel
  if(used.has(key))continue;used.add(key);
  const b=beta*g;rows.push({pixel:{x:t.x,y:t.y},board:{x:166*Math.sin(b),y:-166*Math.cos(b)}});
 }
 if(rows.length<14)return null;
 rows.push({pixel:{...(found.bull??found.center)},board:{x:0,y:0}});
 const val=[rows[2],rows[7]],train=rows.filter(r=>!val.includes(r));
 let cal;
 try{cal=calibrateCamera({cameraId:'ring',width,height,training:train,validation:val},{maxTrainingMm:10,maxValidationMm:10});}catch{return null;}
 if(!cal.passed)return null;
 try{return {pixels:refs.map(r=>boardToPixel(cal,r)),count:rows.length,rmsMm:cal.train.rms};}catch{return null;}
}
