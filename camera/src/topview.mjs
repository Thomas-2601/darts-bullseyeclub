// Draufsicht: rechnet Kamerabilder mit der gespeicherten Kalibrierung auf die Boardebene um.
// Brettkoordinaten wie in der Kalibrierung: Millimeter, Mitte = Bull, x nach rechts, y nach unten, die 20 liegt oben (y < 0).
export function invert3(h){
 if(!Array.isArray(h)||h.length!==9||h.some(v=>!Number.isFinite(v)))throw Error('Ungültige Matrix');
 const [a,b,c,d,e,f,g,i,j]=h;
 const A=e*j-f*i,B=-(d*j-f*g),C=d*i-e*g,det=a*A+b*B+c*C;
 if(Math.abs(det)<1e-14)throw Error('Matrix nicht umkehrbar');
 return [A,-(b*j-c*i),b*f-c*e,B,a*j-c*g,-(a*f-c*d),C,-(a*i-b*g),a*e-b*d].map(v=>v/det);
}
// Brettpunkt (mm) -> Bildpixel der Kamera. Gegenstück zu pixelToBoard.
export function boardToPixelFn(model){
 const {h,pixelNorm:pn,boardNorm:bn}=model??{};
 if(!h||!pn||!bn)throw Error('Unvollständiges Kameramodell');
 const inv=invert3(h);
 return (X,Y)=>{
  const bx=(X-bn.cx)*bn.s,by=(Y-bn.cy)*bn.s,w=inv[6]*bx+inv[7]*by+inv[8];
  if(!Number.isFinite(w)||Math.abs(w)<1e-12)return null;
  const x=(inv[0]*bx+inv[1]*by+inv[2])/w/pn.s+pn.cx,y=(inv[3]*bx+inv[4]*by+inv[5])/w/pn.s+pn.cy;
  return Number.isFinite(x)&&Number.isFinite(y)?{x,y}:null;
 };
}
// Zuordnungstabelle: für jeden Ausgabepixel der Draufsicht der Index im Kamerabild (oder -1). Nächster Nachbar.
export function buildLookup(model,{size=560,radiusMm=200,width,height}){
 if(!Number.isInteger(size)||size<32||size>2048||!Number.isInteger(width)||!Number.isInteger(height))throw Error('Ungültige Größe');
 const toPx=boardToPixelFn(model),idx=new Int32Array(size*size).fill(-1),mm=2*radiusMm/size;
 for(let v=0;v<size;v++)for(let u=0;u<size;u++){
  const X=(u+.5-size/2)*mm,Y=(v+.5-size/2)*mm;
  if(X*X+Y*Y>radiusMm*radiusMm)continue;
  const p=toPx(X,Y);if(!p)continue;
  const x=Math.round(p.x),y=Math.round(p.y);
  if(x>=0&&x<width&&y>=0&&y<height)idx[v*size+u]=y*width+x;
 }
 return {size,idx,width,height};
}
// Mischt die Kamerabilder (RGBA-Daten) in ein Ausgabebild. Wo mehrere Kameras das Feld sehen, wird gemittelt.
export function compose(out,lookups,frames,{background=[16,23,20]}={}){
 const n=lookups.length;
 if(!n||frames.length!==n)throw Error('Anzahl Kameras passt nicht');
 const size=lookups[0].size;
 if(out.length!==size*size*4)throw Error('Ausgabegröße passt nicht');
 for(let i=0;i<size*size;i++){
  let r=0,g=0,b=0,c=0;
  for(let k=0;k<n;k++){const s=lookups[k].idx[i];if(s>=0){const d=frames[k],o=s*4;r+=d[o];g+=d[o+1];b+=d[o+2];c++;}}
  const o=i*4;
  if(c){out[o]=r/c;out[o+1]=g/c;out[o+2]=b/c;}else{out[o]=background[0];out[o+1]=background[1];out[o+2]=background[2];}
  out[o+3]=255;
 }
 return out;
}
