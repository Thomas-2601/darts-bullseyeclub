// Planar projective mapping pixel -> board millimetres. No inferred lens correction.
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Math.abs(p.x)<1e6&&Math.abs(p.y)<1e6;
const mean=a=>a.reduce((s,n)=>s+n,0)/a.length;
function norm(points){
 const cx=mean(points.map(p=>p.x)),cy=mean(points.map(p=>p.y));
 const rms=Math.sqrt(mean(points.map(p=>(p.x-cx)**2+(p.y-cy)**2)));
 if(rms<1e-8)throw Error('Kalibrierpunkte liegen zusammen');
 return {cx,cy,s:Math.SQRT2/rms};
}
const normalize=(p,n)=>({x:(p.x-n.cx)*n.s,y:(p.y-n.cy)*n.s});
function solve(A,b){
 const n=b.length,M=A.map((row,i)=>[...row,b[i]]);
 for(let j=0;j<n;j++){
  let pivot=j;for(let i=j+1;i<n;i++)if(Math.abs(M[i][j])>Math.abs(M[pivot][j]))pivot=i;
  if(Math.abs(M[pivot][j])<1e-10)throw Error('Kalibrierung geometrisch nicht eindeutig');
  [M[j],M[pivot]]=[M[pivot],M[j]];
  const q=M[j][j];for(let k=j;k<=n;k++)M[j][k]/=q;
  for(let i=0;i<n;i++)if(i!==j){const q=M[i][j];for(let k=j;k<=n;k++)M[i][k]-=q*M[j][k];}
 }
 const x=M.map(r=>r[n]);if(x.some(v=>!Number.isFinite(v)))throw Error('Instabile Kalibrierung');return x;
}
function fit(rows){
 const pn=norm(rows.map(r=>r.pixel)),bn=norm(rows.map(r=>r.board)),A=[],b=[];
 for(const r of rows){
  const {x,y}=normalize(r.pixel,pn),{x:X,y:Y}=normalize(r.board,bn);
  A.push([x,y,1,0,0,0,-X*x,-X*y],[0,0,0,x,y,1,-Y*x,-Y*y]);b.push(X,Y);
 }
 const ata=Array.from({length:8},(_,i)=>Array.from({length:8},(_,j)=>A.reduce((s,r)=>s+r[i]*r[j],0)));
 const atb=Array.from({length:8},(_,i)=>A.reduce((s,r,j)=>s+r[i]*b[j],0));
 return {h:[...solve(ata,atb),1],pixelNorm:pn,boardNorm:bn};
}
export function pixelToBoard(cal,p){
 if(!finite(p)||!cal?.h||cal.h.length!==9)throw Error('Ungültiger Pixel/Perspektivmodell');
 const {x,y}=normalize(p,cal.pixelNorm),h=cal.h,w=h[6]*x+h[7]*y+h[8];
 if(!Number.isFinite(w)||Math.abs(w)<1e-8)throw Error('Pixel außerhalb stabiler Perspektive');
 const X=(h[0]*x+h[1]*y+h[2])/w/cal.boardNorm.s+cal.boardNorm.cx,Y=(h[3]*x+h[4]*y+h[5])/w/cal.boardNorm.s+cal.boardNorm.cy;
 if(!finite({x:X,y:Y}))throw Error('Ungültige Projektion');return {x:X,y:Y};
}
function errors(cal,rows){const e=rows.map(r=>{const p=pixelToBoard(cal,r.pixel);return Math.hypot(p.x-r.board.x,p.y-r.board.y);});return {count:e.length,rms:Math.sqrt(mean(e.map(x=>x*x))),max:Math.max(...e)};}
export function calibrateCamera({cameraId,width,height,training,validation},{maxValidationMm=3,maxTrainingMm=3}={}){
 if(typeof cameraId!=='string'||!cameraId||!Number.isInteger(width)||!Number.isInteger(height)||width<32||height<32||width>4096||height>4096||!Array.isArray(training)||training.length<4||training.length>32||!Array.isArray(validation)||validation.length<2||validation.length>16||![maxValidationMm,maxTrainingMm].every(x=>Number.isFinite(x)&&x>0&&x<=10))throw Error('Kalibrierung: mindestens vier Lern- und zwei unabhängige Prüfpunkte');
 const all=[...training,...validation];
 for(const r of all)if(!finite(r?.pixel)||!finite(r?.board)||r.pixel.x<0||r.pixel.x>=width||r.pixel.y<0||r.pixel.y>=height||Math.hypot(r.board.x,r.board.y)>200)throw Error('Kalibrierpunkt außerhalb der Fläche');
 for(let i=0;i<all.length;i++)for(let j=0;j<i;j++)if(Math.hypot(all[i].pixel.x-all[j].pixel.x,all[i].pixel.y-all[j].pixel.y)<1||Math.hypot(all[i].board.x-all[j].board.x,all[i].board.y-all[j].board.y)<1)throw Error('Kalibrierpunkte nicht unabhängig');
 const model=fit(training),train=errors(model,training),check=errors(model,validation);
 // Reject calibration whose board reference points do not span much of the board.
 const spread=(k)=>Math.max(...training.map(r=>r.board[k]))-Math.min(...training.map(r=>r.board[k]));
 const passed=train.max<=maxTrainingMm&&check.max<=maxValidationMm&&spread('x')>=200&&spread('y')>=200;
 return {schema:'darts-tracker.camera-calibration.v1',cameraId,width,height,...model,train,validation:check,passed,limits:{maxTrainingMm,maxValidationMm}};
}
