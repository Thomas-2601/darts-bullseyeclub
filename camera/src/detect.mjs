// A deliberately conservative detector of one new narrow component in grayscale frames.
export const DEFAULTS=Object.freeze({threshold:24,motionThreshold:12,maxMotionFraction:.004,maxChangedFraction:.035,minPixels:20,minLength:18,minElongation:5,maxComponents:1});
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
 // 8-neighbour flood fill, with bounded total pixels from frame size and changed fraction.
 const q=new Int32Array(changed),parts=[];
 for(let i=0;i<n;i++)if(mask[i]){
  let tail=1,head=0;q[0]=i;mask[i]=0;const pts=[];
  while(head<tail){
   const cur=q[head++],x=cur%w,y=Math.floor(cur/w);pts.push({x,y});
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const X=x+dx,Y=y+dy;if(X<0||X>=w||Y<0||Y>=h)continue;const k=Y*w+X;if(mask[k]){mask[k]=0;q[tail++]=k;}}
  }
  if(pts.length>=o.minPixels)parts.push(pca(pts));
 }
 if(parts.length!==1)return fail(parts.length?'multiple-components':'no-component');
 const line=parts[0];if(line.length<o.minLength||line.elongation<o.minElongation)return fail('not-elongated');
 return {ok:true,reason:null,...info,line};
}
