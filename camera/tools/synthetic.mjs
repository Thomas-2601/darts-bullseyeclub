import {calibrateCamera} from '../src/calibration.mjs';
export const width=320,height=260;
export const reference=[{x:0,y:0},{x:0,y:-170},{x:170,y:0},{x:0,y:170},{x:-170,y:0},{x:100,y:-100},{x:-100,y:100}];
export function boardToPixel(p){return {x:160+.68*p.x,y:130+.68*p.y};}
export function camera(id='c1',forward=boardToPixel){
 const rows=reference.map(board=>({board,pixel:forward(board)}));
 return calibrateCamera({cameraId:id,width,height,training:rows.slice(0,5),validation:rows.slice(5)});
}
export function blank(tone=110){return {width,height,data:new Uint8Array(width*height).fill(tone)};}
export function drawLine(f,a,b,tone=210){
 const dx=b.x-a.x,dy=b.y-a.y,n=Math.ceil(Math.hypot(dx,dy)*2);
 for(let i=0;i<=n;i++){const x=Math.round(a.x+dx*i/n),y=Math.round(a.y+dy*i/n);for(let ox=-1;ox<=1;ox++)for(let oy=-1;oy<=1;oy++){const X=x+ox,Y=y+oy;if(X>=0&&X<width&&Y>=0&&Y<height)f.data[Y*width+X]=tone;}}
 return f;
}
export function makeViews(p,angles=[0,60,120],offsets=[0,0,0]){
 return angles.map((angle,i)=>{
  const t=angle*Math.PI/180,calibration=camera('c'+i),before=blank(),after=blank();
  const x=p.x-Math.sin(t)*offsets[i],y=p.y+Math.cos(t)*offsets[i];
  const a=boardToPixel({x,y}),b=boardToPixel({x:x+Math.cos(t)*95,y:y+Math.sin(t)*95});
  // Synthetic shafts extend from a tip; real camera imagery is not represented.
  drawLine(after,a,b);
  return {cameraId:calibration.cameraId,calibration,before,after,settled:{...after,data:after.data.slice()}};
 });
}
