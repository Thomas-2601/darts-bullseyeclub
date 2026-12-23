// Automatische Boardlage: das bekannte Boardmuster (Bull, Triple, Doppel, Felder) wird per Suche an das Kamerabild angepasst.
// Die Perspektive wird nicht geschätzt, sondern gesucht: ein Modell mit acht Parametern, bewertet an vielen Mustervergleichen.
// Ergebnis ist ein Vorschlag. Die Drehung ist nur bis auf 36° bestimmbar (Rot/Grün wiederholt sich), die 20 wählt der Nutzer.
const ORDER_PARITY=i=>i%2===0; // Feld i (20 = 0): gerade -> Doppel/Triple rot, Einzelfeld schwarz
export const CLASS={U:0,G:1,R:2,K:3,C:4};
export function classify(r,g,b){
 const mx=Math.max(r,g,b),mn=Math.min(r,g,b),v=mx/255,s=mx?(mx-mn)/mx:0;
 if(mx===mn)return v<0.3?CLASS.K:v>0.7?CLASS.C:CLASS.U;
 let h;const d=mx-mn;
 if(mx===r)h=((g-b)/d+6)%6;else if(mx===g)h=(b-r)/d+2;else h=(r-g)/d+4;h*=60;
 if(s>0.28&&v>0.25&&h>=75&&h<=175)return CLASS.G;
 if(s>0.38&&v>0.35&&(h<=30||h>=340))return CLASS.R;
 if(v<0.3&&s<0.5)return CLASS.K;
 if(s<0.3&&v>0.62)return CLASS.C;
 return CLASS.U;
}
function maps(rgba,w,h){
 const lab=new Uint8Array(w*h);
 for(let i=0;i<w*h;i++)lab[i]=classify(rgba[i*4],rgba[i*4+1],rgba[i*4+2]);
 const W1=w+1,integ=[null,1,2,3,4].map(c=>{if(!c)return null;const t=new Int32Array(W1*(h+1));for(let y=0;y<h;y++){let run=0;for(let x=0;x<w;x++){run+=lab[y*w+x]===c?1:0;t[(y+1)*W1+x+1]=t[y*W1+x+1]+run;}}return t;});
 return {w,h,lab,integ,W1};
}
function density(M,c,x,y,r){
 const x0=Math.max(0,Math.round(x)-r),x1=Math.min(M.w,Math.round(x)+r+1),y0=Math.max(0,Math.round(y)-r),y1=Math.min(M.h,Math.round(y)+r+1);
 if(x1<=x0||y1<=y0)return 0;
 const t=M.integ[c],W1=M.W1;
 return (t[y1*W1+x1]-t[y0*W1+x1]-t[y1*W1+x0]+t[y0*W1+x0])/((x1-x0)*(y1-y0));
}
// Mustermodell: Punkte in Brett-mm mit erwarteter Klasse und Gewicht
const SECTOR_COUNT=20;
function template(){
 const pts=[],add=(r,a,cls,wt)=>pts.push({X:r*Math.sin(a),Y:-r*Math.cos(a),cls,wt});
 for(let k=0;k<6;k++){add(3,k/6*2*Math.PI,CLASS.R,1.5);}
 for(let k=0;k<8;k++){add(11,k/8*2*Math.PI,CLASS.G,1.5);}
 for(let i=0;i<SECTOR_COUNT;i++){
  const a0=i*18*Math.PI/180,even=ORDER_PARITY(i),col=even?CLASS.R:CLASS.G,single=even?CLASS.K:CLASS.C;
  for(const d of [-4,0,4]){
   const a=a0+d*Math.PI/180;
   add(103,a,col,2);add(166,a,col,2);add(60,a,single,1);add(134,a,single,1);add(30,a,single,0.7);
  }
 }
 return pts;
}
const TPL=template();
// Parameter: cx,cy (Bull), s (px/mm), t (Neigung 0.25..1), psi (Neigungsachse), th (Drehung), gx,gy (Perspektive 1/mm)
function project(p,X,Y){
 const ct=Math.cos(p.th),st=Math.sin(p.th),vx=ct*X-st*Y,vy=st*X+ct*Y;
 const cp=Math.cos(p.psi),sp=Math.sin(p.psi),ux=cp*vx+sp*vy,uy=-sp*vx+cp*vy; // in Neigungsachsen
 const ax=p.s*ux,ay=p.s*p.t*uy;
 const w=1+p.gx*vx+p.gy*vy;
 if(w<0.2)return null;
 return {x:p.cx+(cp*ax-sp*ay)/w,y:p.cy+(sp*ax+cp*ay)/w};
}
export const projectPoint=project;
function score(M,p,r,tpl=TPL){
 let sc=0,wsum=0;
 for(const q of tpl){
  const pt=project(p,q.X,q.Y);wsum+=q.wt;
  if(!pt)continue;
  if(pt.x<0||pt.y<0||pt.x>=M.w||pt.y>=M.h){sc-=0.1*q.wt;continue;}
  const e=density(M,q.cls,pt.x,pt.y,r);
  let other=0;for(let c=1;c<=4;c++)if(c!==q.cls)other+=density(M,c,pt.x,pt.y,r);
  sc+=q.wt*(e-other);
 }
 return sc/wsum;
}
// Bull-Kandidaten: ein geschlossener grüner Ring um die Mitte (der Kern kann rot, hell oder überbelichtet sein)
function bullCandidates(M){
 const {w,h,lab}=M,found=[],DIRS=12;
 const dirs=Array.from({length:DIRS},(_,k)=>[Math.cos(k/DIRS*2*Math.PI),Math.sin(k/DIRS*2*Math.PI)]);
 for(const a of [3,4,6,9,13,18]){
  const lo=Math.round(a*0.9),hi=Math.round(a*3.4),pad=hi+1;
  for(let y=pad;y<h-pad;y+=2)for(let x=pad;x<w-pad;x+=2){
   if(lab[y*w+x]===CLASS.G)continue;
   if(density(M,CLASS.G,x,y,hi)<0.12||density(M,CLASS.G,x,y,Math.max(1,lo-1))>0.25)continue;
   let n=0,sum=0,sq=0;
   for(const [dx,dy] of dirs){
    for(let d=lo;d<=hi;d++){const px=Math.round(x+dx*d),py=Math.round(y+dy*d);if(lab[py*w+px]===CLASS.G){n++;sum+=d;sq+=d*d;break;}}
   }
   if(n<DIRS-2)continue;
   const m=sum/n,cv=Math.sqrt(Math.max(0,sq/n-m*m))/m;
   if(cv>0.5)continue;
   const red=density(M,CLASS.R,x,y,Math.max(1,Math.round(a*0.8)));
   found.push({cx:x,cy:y,a:m/2,v:n/DIRS*2-cv*2+red*0.8,bw:m*2,bh:m*2});
  }
 }
 found.sort((p,q)=>q.v-p.v);
 const out=[];
 for(const f of found){if(out.every(o=>Math.hypot(o.cx-f.cx,o.cy-f.cy)>Math.max(o.a,f.a)*3))out.push(f);if(out.length>=6)break;}
 return out;
}
function climb(M,p0,rad,steps){
 let p={...p0},best=score(M,p,rad);
 const keys=['cx','cy','s','t','psi','th','gx','gy'];
 let sc=1;
 for(let round=0;round<steps;round++){
  let improved=false;
  const d={cx:1.2*sc,cy:1.2*sc,s:p.s*0.02*sc,t:0.025*sc,psi:0.05*sc,th:0.02*sc,gx:0.00018*sc,gy:0.00018*sc};
  for(const k of keys)for(const sg of [1,-1]){
   const q={...p,[k]:p[k]+sg*d[k]};if(q.t>1)q.t=1;if(q.t<0.2)continue;
   const v=score(M,q,rad);if(v>best+1e-6){best=v;p=q;improved=true;}
  }
  if(!improved){sc*=0.5;if(sc<0.06)break;}
 }
 return {p,score:best};
}
// Zufallssuche um die beste Lage (vermeidet Hänger in lokalen Maxima); deterministisch mit festem Startwert
function jitter(M,p0,rad,iters,seed=12345){
 let s=seed>>>0;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;},gauss=()=>{let u=0;for(let i=0;i<4;i++)u+=rnd();return (u-2)*1.7;};
 let p={...p0},best=score(M,p,rad);
 for(let i=0;i<iters;i++){
  const f=1-i/iters*0.85;
  const q={cx:p.cx+gauss()*2.5*f,cy:p.cy+gauss()*2.5*f,s:p.s*(1+gauss()*0.025*f),t:Math.min(1,Math.max(0.2,p.t+gauss()*0.03*f)),psi:p.psi+gauss()*0.05*f,th:p.th+gauss()*0.02*f,gx:p.gx+gauss()*0.0002*f,gy:p.gy+gauss()*0.0002*f};
  const v=score(M,q,rad);if(v>best){best=v;p=q;}
 }
 return {p,score:best};
}
export function fitBoard(rgba,w,h){
 if(!(rgba?.length>=w*h*4)||w<64||h<64)throw Error('Ungültiges Bild');
 const M=maps(rgba,w,h),cands=bullCandidates(M);
 if(!cands.length)return {status:'none',reason:'Der Bull wurde im Bild nicht gefunden (grüner Ring mit rotem Kern)'};
 const results=[];
 for(const c of cands.slice(0,6)){
  const sEst=c.a*2/6.35;
  const starts=[];
  for(const sf of [0.5,0.65,0.8,1,1.25])for(const t of [0.4,0.55,0.7,0.85,1])for(let psi=0;psi<Math.PI;psi+=Math.PI/12)for(let th=0;th<Math.PI/5;th+=Math.PI/45)for(const gm of [-0.5,0,0.5]){
   const g=gm/170;starts.push({cx:c.cx,cy:c.cy,s:sEst*sf,t,psi,th,gx:-Math.sin(psi)*g,gy:Math.cos(psi)*g});
  }
  const scored=starts.map(p=>({p,v:score(M,p,5)})).sort((a,b)=>b.v-a.v).slice(0,12);
  for(const s0 of scored){
   let r=climb(M,s0.p,5,120);r=climb(M,r.p,3,120);r=climb(M,r.p,1,120);
   results.push({...r,cand:c});
  }
 }
 results.sort((a,b)=>b.score-a.score);
 // die besten drei nochmals per Zufallssuche und feinem Maß verbessern
 for(const r of results.slice(0,3)){let q=jitter(M,r.p,3,700,7);q=jitter(M,q.p,2,700,11);q=climb(M,q.p,1,150);if(q.score>r.score){r.p=q.p;r.score=q.score;}}
 results.sort((a,b)=>b.score-a.score);
 const best=results[0];
 if(!best||best.score<0.12)return {status:'none',reason:'Das Boardmuster passt nirgends gut genug zum Bild',score:best?.score??0};
 return {status:'suggestion',params:best.p,score:best.score,bull:{x:best.p.cx,y:best.p.cy}};
}
// Pixel eines Brettpunktes (mm) für die Drehung k·36° (k ganzzahlig) zusätzlich zur gefundenen Lage
export function refPixels(fit,refs,k=0){
 const p={...fit.params,th:fit.params.th+k*Math.PI/5};
 return refs.map(r=>project(p,r.x,r.y));
}
// Welche der zehn Drehungen legt die 20 am ehesten in Richtung des Bildpunktes `toward`
export function pickRotation(fit,toward){
 let best=0,bd=1e9;
 for(let k=0;k<10;k++){const p=project({...fit.params,th:fit.params.th+k*Math.PI/5},0,-170);if(!p)continue;
  const a=Math.atan2(p.x-fit.params.cx,-(p.y-fit.params.cy)),b=Math.atan2(toward.x-fit.params.cx,-(toward.y-fit.params.cy));
  const d=Math.abs(((a-b+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI);if(d<bd){bd=d;best=k;}}
 return best;
}
