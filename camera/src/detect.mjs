// A deliberately conservative detector of one new narrow component in grayscale frames.
export const DEFAULTS=Object.freeze({threshold:24,motionThreshold:12,maxMotionFraction:.004,maxChangedFraction:.035,minPixels:20,minLength:18,minElongation:5,maxComponents:1,mergeRadius:0,dominance:0,multi:false});
function frame(f){
 if(!f||!Number.isInteger(f.width)||!Number.isInteger(f.height)||f.width<32||f.height<32||f.width>1920||f.height>1080||!(f.data instanceof Uint8Array||f.data instanceof Uint8ClampedArray)||f.data.length!==f.width*f.height)throw Error('Graustufenbild 32x32 bis 1920x1080 erwartet');
 return f;
}
export function grayscaleRGBA(width,height,rgba){
 if(!Number.isInteger(width)||!Number.isInteger(height)||!rgba||rgba.length!==width*height*4)throw Error('Ungültiges RGBA-Bild');
 const data=new Uint8Array(width*height);for(let i=0;i<data.length;i++)data[i]=Math.round(.299*rgba[i*4]+.587*rgba[i*4+1]+.114*rgba[i*4+2]);
 return frame({width,height,data});
}
export function pca(pts){
 let x=0,y=0;for(const p of pts){x+=p.x;y+=p.y;}x/=pts.length;y/=pts.length;
 let xx=0,yy=0,xy=0;for(const p of pts){const a=p.x-x,b=p.y-y;xx+=a*a;yy+=b*b;xy+=a*b;}xx/=pts.length;yy/=pts.length;xy/=pts.length;
 const disc=Math.hypot(xx-yy,2*xy),major=(xx+yy+disc)/2,minor=Math.max(0,(xx+yy-disc)/2),angle=Math.atan2(2*xy,xx-yy)/2,dx=Math.cos(angle),dy=Math.sin(angle);
 let lo=Infinity,hi=-Infinity;for(const p of pts){const q=(p.x-x)*dx+(p.y-y)*dy;lo=Math.min(lo,q);hi=Math.max(hi,q);}
 return {a:{x:x+lo*dx,y:y+lo*dy},b:{x:x+hi*dx,y:y+hi*dy},length:hi-lo,elongation:Math.sqrt(major/Math.max(.15,minor)),widthRms:Math.sqrt(minor),pixels:pts.length};
}
export function detectNewLine(before,after,settled,settings={}){
 const o={...DEFAULTS,...settings};
 if(![o.threshold,o.motionThreshold,o.maxMotionFraction,o.maxChangedFraction,o.minPixels,o.minLength,o.minElongation].every(x=>Number.isFinite(x)&&x>0)||o.threshold>255||o.maxChangedFraction>.25||o.maxMotionFraction>.1||o.maxComponents!==1)throw Error('Ungültige Detektoreinstellung');
 [before,after,settled].forEach(frame);
 if([after,settled].some(f=>f.width!==before.width||f.height!==before.height))throw Error('Bildabmessungen stimmen nicht überein');
 const {width:w,height:h,data}=before,n=data.length,mask=new Uint8Array(n);let changed=0,motion=0;
 for(let i=0;i<n;i++){if(Math.abs(after.data[i]-settled.data[i])>=o.motionThreshold)motion++;
  if(Math.abs(data[i]-after.data[i])>=o.threshold&&Math.abs(data[i]-settled.data[i])>=o.threshold){mask[i]=1;changed++;}}
 const info={changedFraction:changed/n,motionFraction:motion/n};
 const fail=reason=>({ok:false,reason,...info,line:null});
 if(info.motionFraction>o.maxMotionFraction||motion>Math.max(10,changed*.15))return fail('motion');
 if(info.changedFraction>o.maxChangedFraction)return fail('broad-change');
 if(changed<o.minPixels)return fail('no-change');
 // Ein echter Dart zerfällt im Bild oft in Teile (Schaftringe, durchsichtige Flights). Darum wird die Maske vor dem Zusammenfassen
 // um mergeRadius Pixel aufgeweitet; gezählt werden aber nur die echten Änderungspixel.
 const R=Math.max(0,Math.min(12,Math.round(o.mergeRadius))),dil=new Uint8Array(n);
 if(R>0){
  const tmp=new Uint8Array(n);
  for(let y=0;y<h;y++){const row=y*w;let nx=-1e9;for(let x=w-1;x>=0;x--){if(mask[row+x])nx=x;tmp[row+x]=(nx-x<=R)?1:0;}let lx=-1e9;for(let x=0;x<w;x++){if(mask[row+x])lx=x;if(x-lx<=R)tmp[row+x]=1;}}
  for(let x=0;x<w;x++){let ny=-1e9;for(let y=h-1;y>=0;y--){if(tmp[y*w+x])ny=y;if(ny-y<=R)dil[y*w+x]=1;}let ly=-1e9;for(let y=0;y<h;y++){if(tmp[y*w+x])ly=y;if(y-ly<=R)dil[y*w+x]=1;}}
 }else dil.set(mask);
 const q=new Int32Array(n),parts=[];
 for(let i=0;i<n;i++)if(dil[i]){
  let tail=1,head=0;q[0]=i;dil[i]=0;const pts=[];
  while(head<tail){
   const cur=q[head++],x=cur%w,y=Math.floor(cur/w);if(mask[cur])pts.push({x,y});
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const X=x+dx,Y=y+dy;if(X<0||X>=w||Y<0||Y>=h)continue;const k=Y*w+X;if(dil[k]){dil[k]=0;q[tail++]=k;}}
  }
  if(pts.length>=o.minPixels)parts.push(pca(pts));
 }
 // Ein großer Bestandteil mit nur kleinen Resten daneben (Schatten, Flackern) zählt als ein Dart.

 if(o.multi&&parts.length>1){ // mehrere Darts gleichzeitig: alle ausreichend großen, langgestreckten Teile liefern
  parts.sort((p,r)=>r.pixels-p.pixels);
  const lines=parts.filter(p=>p.pixels>=parts[0].pixels*Math.max(.1,o.dominance)&&p.length>=o.minLength&&p.elongation>=o.minElongation);
  if(!lines.length)return fail('not-elongated');
  return {ok:true,reason:null,...info,line:lines[0],lines};
 }
 if(parts.length>1){parts.sort((p,r)=>r.pixels-p.pixels);if(parts.slice(1).every(p=>p.pixels<=parts[0].pixels*o.dominance))parts.length=1;}
 if(parts.length!==1)return fail(parts.length?'multiple-components':'no-component');
 const line=parts[0];if(line.length<o.minLength||line.elongation<o.minElongation)return fail('not-elongated');
 return {ok:true,reason:null,...info,line,lines:[line]};
}

// Schaft-Erkennung: Ein Dart besteht im Bild aus einem breiten Flight und einem dünnen, langen Schaft.
// Der Flight zerfließt, der Schaft ist eine saubere Linie, oft in zwei bis drei Stücke zerfallen.
// Dünne Stücke, deren Enden nah beieinander liegen und die in dieselbe Richtung zeigen, werden zusammengefügt.
// Die Spitze ist das Schaftende, das vom Flight wegzeigt. Ohne Flight ist die Spitze nicht eindeutig: dann fail('no-flight').
export const SHAFT_DEFAULTS=Object.freeze({shaftWidth:5,flightWidth:7,joinGap:6,joinCos:.9,minFragment:12,maxFlightDistance:160});
export function detectShafts(before,after,settled,settings={}){
 const o={...DEFAULTS,...SHAFT_DEFAULTS,...settings};
 [before,after,settled].forEach(frame);
 if([after,settled].some(f=>f.width!==before.width||f.height!==before.height))throw Error('Bildabmessungen stimmen nicht überein');
 const {width:w,height:h,data}=before,n=data.length,mask=new Uint8Array(n);let changed=0,motion=0;
 for(let i=0;i<n;i++){if(Math.abs(after.data[i]-settled.data[i])>=o.motionThreshold)motion++;
  if(Math.abs(data[i]-after.data[i])>=o.threshold&&Math.abs(data[i]-settled.data[i])>=o.threshold){mask[i]=1;changed++;}}
 const info={changedFraction:changed/n,motionFraction:motion/n};
 const fail=reason=>({ok:false,reason,...info,tips:[],lines:[]});
 if(info.motionFraction>o.maxMotionFraction||motion>Math.max(10,changed*.15))return fail('motion');
 if(info.changedFraction>o.maxChangedFraction)return fail('broad-change');
 if(changed<o.minPixels)return fail('no-change');
 // Zusammenhangskomponenten ohne Aufweitung (Flight und Schaft bleiben getrennt)
 const seen=new Uint8Array(n),comps=[];
 for(let i=0;i<n;i++)if(mask[i]&&!seen[i]){
  const q=[i];seen[i]=1;let head=0;
  while(head<q.length){const cur=q[head++],x=cur%w,y=(cur/w)|0;
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const X=x+dx,Y=y+dy;if(X<0||X>=w||Y<0||Y>=h)continue;const k=Y*w+X;if(mask[k]&&!seen[k]){seen[k]=1;q.push(k);}}}
  if(q.length>=o.minFragment){const pts=q.map(c=>({x:c%w,y:(c/w)|0}));comps.push({pts,p:pca(pts)});}
 }
 if(!comps.length)return fail('no-component');
 // Mehrere Darts: jeder breite Teil ist ein Flight. Jeder Schaft gehört zum nächsten Flight.
 const flights=comps.filter(c=>c.p.widthRms>=o.flightWidth);
 if(!flights.length)return fail('not-elongated');
 const thin=comps.filter(c=>!flights.includes(c)&&c.p.widthRms<=o.shaftWidth);
 // Stücke zusammenfügen: nahe Enden, gleiche Richtung
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const dir=p=>{const dx=p.b.x-p.a.x,dy=p.b.y-p.a.y,L=Math.hypot(dx,dy)||1;return [dx/L,dy/L];};
 let merged=true;
 while(merged){merged=false;
  outer:for(let i=0;i<thin.length;i++)for(let j=i+1;j<thin.length;j++){
   const A=thin[i],B=thin[j],da=dir(A.p),db=dir(B.p);
   const gap=Math.min(dist(A.p.a,B.p.a),dist(A.p.a,B.p.b),dist(A.p.b,B.p.a),dist(A.p.b,B.p.b));
   if(gap<=o.joinGap&&Math.abs(da[0]*db[0]+da[1]*db[1])>=o.joinCos){
    thin.splice(j,1);A.pts=A.pts.concat(B.pts);A.p=pca(A.pts);merged=true;break outer;
   }
  }
 }
 const shafts=thin.map(c=>c.p).filter(p=>p.length>=o.minLength&&p.elongation>=o.minElongation&&p.pixels>=o.minPixels);
 if(!shafts.length)return fail('not-elongated');
 const cen=p=>({x:p.a.x/2+p.b.x/2,y:p.a.y/2+p.b.y/2});
 const fc=flights.map(f=>cen(f.p));
 const near=s=>{const m={x:s.a.x/2+s.b.x/2,y:s.a.y/2+s.b.y/2};let best=null;fc.forEach((c,k)=>{const d=Math.hypot(m.x-c.x,m.y-c.y);if(!best||d<best.d)best={d,c,k};});return best;};
 // Ein Flight gehört zu genau einem Dart: Schaftstücke desselben Flights werden auf das längste reduziert (keine Doppelerkennung).
 const byFlight=new Map();
 for(const s of shafts){const n=near(s);if(!n||n.d>o.maxFlightDistance)continue;const prev=byFlight.get(n.k);if(!prev||s.pixels>prev.s.pixels)byFlight.set(n.k,{s,c:n.c});}
 const keep=[],tips=[];
 for(const {s,c} of byFlight.values()){keep.push(s);tips.push(Math.hypot(s.a.x-c.x,s.a.y-c.y)>Math.hypot(s.b.x-c.x,s.b.y-c.y)?s.a:s.b);}
 if(!keep.length)return fail('no-flight');
 return {ok:true,reason:null,...info,tips,lines:keep.map((s,i)=>({...s,tips:[tips[i]]}))};
}
