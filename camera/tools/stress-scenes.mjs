import {blank,drawLine,boardToPixel,makeViews,width,height} from './synthetic.mjs';
const clone=f=>({...f,data:f.data.slice()});
const expose=(f,d)=>{const a=clone(f);a.data.forEach((v,i)=>a.data[i]=Math.max(0,Math.min(255,v+d)));return a;};
export const SCENARIOS=['clean','dim-shaft-exposure','small-exposure','fragmented','crossing-previous','broad-shadow','moving-shaft','opposite-polarity','empty-exposure','two-components','large-exposure','empty-noise'];
export function stressScene(kind,p,seed=1){
 const v=makeViews(p);
 const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
 for(let i=0;i<v.length;i++){
  const cam=v[i],t=i*Math.PI/3,tip=boardToPixel(p),
   end=k=>({x:tip.x+Math.cos(t)*k,y:tip.y+Math.sin(t)*k});
  cam.empty=clone(cam.before);
  switch(kind){
   case 'clean':break;
   case 'dim-shaft-exposure':cam.after=expose(drawLine(blank(),tip,end(65),140),-10);cam.settled=clone(cam.after);break;
   case 'small-exposure':cam.after=expose(cam.after,10);cam.settled=clone(cam.after);break;
   case 'fragmented':cam.after=drawLine(drawLine(blank(),tip,end(26)),end(34),end(65));cam.settled=clone(cam.after);break;
   case 'crossing-previous':{
    const center=end(30),a={x:center.x-20*Math.sin(t),y:center.y+20*Math.cos(t)},b={x:center.x+20*Math.sin(t),y:center.y-20*Math.cos(t)};
    cam.before=drawLine(blank(),a,b);cam.after=drawLine(clone(cam.before),tip,end(65));cam.settled=clone(cam.after);break;
   }
   case 'broad-shadow':cam.after=blank();for(let y=60;y<130;y++)for(let x=80;x<160;x++)cam.after.data[y*width+x]=65;cam.settled=clone(cam.after);break;
   case 'moving-shaft':cam.settled=drawLine(blank(),{x:tip.x+9,y:tip.y+10},{x:end(65).x+9,y:end(65).y+10});break;
   case 'opposite-polarity':cam.settled=drawLine(blank(),tip,end(65),10);cam.after=drawLine(blank(),tip,end(65),210);break;
   case 'empty-exposure':cam.after=blank(120);cam.settled=clone(cam.after);break;
   case 'two-components':cam.after=drawLine(drawLine(blank(),{x:20,y:25},{x:80,y:25}),{x:20,y:55},{x:80,y:55});cam.settled=clone(cam.after);break;
   case 'large-exposure':cam.after=expose(cam.after,40);cam.settled=clone(cam.after);break;
   case 'empty-noise':cam.after=blank();for(let j=0;j<90;j++){const k=Math.floor(rng()*width*height);cam.after.data[k]=220;}cam.settled=clone(cam.after);break;
   default:throw Error('Unknown stress scene');
  }
 }
 return v;
}
export const HAS_DART=new Set(['clean','dim-shaft-exposure','small-exposure','fragmented','crossing-previous']);
