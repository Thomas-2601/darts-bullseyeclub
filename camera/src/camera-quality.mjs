// Engineering diagnostics; deliberately not a calibrated measure of recognition accuracy.
import {frameDifference,stablePair} from './scene-state.mjs';
export function inspectCamera(first,second){
 const motion=frameDifference(first,second,12),{width:w,height:h,data}=second;
 const hist=new Uint32Array(256);let sum=0,edge=0,nEdge=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x,v=data[i];hist[v]++;sum+=v;
  if(x>0&&x<w-1&&y>0&&y<h-1){edge+=Math.abs(4*v-data[i-1]-data[i+1]-data[i-w]-data[i+w]);nEdge++;}
 }
 const q=p=>{let n=0;for(let i=0;i<256;i++){n+=hist[i];if(n>=p*data.length)return i;}return 255;};
 const mean=sum/data.length,p05=q(.05),p95=q(.95),black=hist.slice(0,6).reduce((a,b)=>a+b)/data.length,white=hist.slice(250).reduce((a,b)=>a+b)/data.length;
 const stable=stablePair(first,second),edgeMean=edge/nEdge, warnings=[];
 if(mean<35)warnings.push('dark');
 if(mean>220)warnings.push('bright');
 if(black>.25)warnings.push('black-clipping');
 if(white>.25)warnings.push('white-clipping');
 if(p95-p05<35)warnings.push('low-contrast');
 if(edgeMean<1.5)warnings.push('low-detail');
 if(!stable)warnings.push('unstable');
 if(w<640||h<480)warnings.push('low-resolution');
 return {schema:'darts-tracker.camera-quality.v1',width:w,height:h,mean,p05,p95,contrast:p95-p05,blackFraction:black,whiteFraction:white,edgeMean,stable,motion,warnings};
}
