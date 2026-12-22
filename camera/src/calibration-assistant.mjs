import {calibrateCamera,pixelToBoard} from './calibration.mjs';
const residual=(cal,r)=>{const p=pixelToBoard(cal,r.pixel);return Math.hypot(p.x-r.board.x,p.y-r.board.y);};
export function inspectCalibration(input){
 const model=calibrateCamera(input),{training,validation}=input;
 const points=[...training,...validation].map((r,i)=>({point:i+1,role:i<training.length?'training':'validation',errorMm:residual(model,r)}));
 // An omitted point is never accepted automatically. Remaining held-out checks still need to pass.
 const suspects=[];
 if(!model.passed&&training.length===5){
  for(let i=0;i<training.length;i++){
   try{
    const c=calibrateCamera({...input,training:training.filter((_,j)=>j!==i)});
    if(c.passed&&residual(c,training[i])>6)suspects.push(i+1);
   }catch{}
  }
 }
 return {model,points,suggestedReclick:suspects.length===1?suspects[0]:null};
}
