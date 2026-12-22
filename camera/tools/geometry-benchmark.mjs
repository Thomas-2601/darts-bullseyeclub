import {suggestOuterEdge} from '../src/board-geometry.mjs';
const w=320,h=260,center={x:160,y:130},radius=100;
const profiles=['bright-inside','dark-inside','low-contrast','competing-rings'];
const frame=mode=>{
 const data=new Uint8Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const r=Math.hypot(x-center.x,y-center.y);
  data[y*w+x]=mode==='bright-inside'?(r<=radius?180:30):mode==='dark-inside'?(r<=radius?30:180):mode==='low-contrast'?(r<=radius?115:100):(r<=94?180:r<=100?30:180);
 }return {width:w,height:h,data};
};
const records=[];
for(const profile of profiles){
 const f=frame(profile);
 for(const seed of [12345,987654]){
  let s=seed;const random=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/2**32;};
  for(let i=0;i<100;i++){
   const a=random()*2*Math.PI,delta=random()*12-6,rough={x:center.x+(radius+delta)*Math.cos(a),y:center.y+(radius+delta)*Math.sin(a)},r=suggestOuterEdge(f,center,rough);
   records.push({profile,seed,index:i,roughErrorPx:Math.abs(delta),status:r.status,reason:r.reason,errorPx:r.pixel?Math.abs(Math.hypot(r.pixel.x-center.x,r.pixel.y-center.y)-radius):null});
  }
 }
}
const summary=profiles.map(profile=>{
 const rows=records.filter(r=>r.profile===profile),hints=rows.filter(r=>r.status==='suggestion');
 return {profile,cases:rows.length,hints:hints.length,within2px:hints.filter(r=>r.errorPx<=2).length,over2px:hints.filter(r=>r.errorPx>2).length,noHint:rows.length-hints.length};
});
console.log(JSON.stringify({schema:'darts-tracker.synthetic-geometry.v1',note:'Ideal circular grayscale outlines with known rough angle/center; not real board detection or calibration accuracy. Hints require operator approval.',summary,records},null,2));
