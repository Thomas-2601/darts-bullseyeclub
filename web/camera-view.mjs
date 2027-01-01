import {drawBoard} from './board-input.mjs';
export function drawCapture(canvas,report){
 drawBoard(canvas);
 const ctx=canvas.getContext('2d');if(!ctx)return;
 // drawBoard leaves transform in mm-coordinate space. Points are measured,
 // never inferred from field values.
 ctx.save();
 for(const p of report.points){
  if(Math.abs(p.x)>195||Math.abs(p.y)>195)continue;
  ctx.beginPath();ctx.arc(p.x,p.y,3.8,0,Math.PI*2);ctx.fillStyle=p.target==null?'#f7f7f7':p.hit===p.target?'#d1ff80':'#ffaf61';ctx.globalAlpha=.78;ctx.fill();ctx.strokeStyle='#101714';ctx.lineWidth=.8;ctx.stroke();
 }
 const points=new Map(report.points.filter(p=>p.targetPosition).map(p=>[p.targetPosition.x+':'+p.targetPosition.y,p.targetPosition]));
 ctx.globalAlpha=1;ctx.strokeStyle='#7ed6ff';ctx.lineWidth=1.5;
 for(const p of points.values()){ctx.beginPath();ctx.moveTo(p.x-6,p.y);ctx.lineTo(p.x+6,p.y);ctx.moveTo(p.x,p.y-6);ctx.lineTo(p.x,p.y+6);ctx.stroke();}
 ctx.restore();
}
export function drawDensity(canvas,density){
 drawBoard(canvas);
 const ctx=canvas.getContext('2d');if(!ctx)return;
 ctx.save();ctx.beginPath();ctx.rect(-195,-195,390,390);ctx.clip();
 for(const {x,y,count} of density.cells){ctx.globalAlpha=.15+.75*count/density.maxCount;ctx.fillStyle='#ffb247';ctx.fillRect(x,y,density.binMm,density.binMm);}
 ctx.restore();
}

// Display measured residuals around an explicit common target, with an honest clipping count.
export function drawAimZoom(canvas,zoom){
 const ctx=canvas.getContext('2d');if(!ctx||!zoom.aimPoint)return;
 const half=zoom.rangeMm,scale=(canvas.width-100)/(2*half),center=canvas.width/2;
 ctx.setTransform(scale,0,0,scale,center,center);
 ctx.clearRect(-center/scale,-center/scale,canvas.width/scale,canvas.height/scale);
 ctx.fillStyle='#101b18';ctx.fillRect(-half,-half,2*half,2*half);
 ctx.strokeStyle='#40534b';ctx.lineWidth=1/scale;
 const step=half/4;
 for(let v=-half;v<=half;v+=step){ctx.beginPath();ctx.moveTo(v,-half);ctx.lineTo(v,half);ctx.moveTo(-half,v);ctx.lineTo(half,v);ctx.stroke();}
 ctx.strokeStyle='#9ab3a4';ctx.lineWidth=2/scale;ctx.beginPath();ctx.moveTo(0,-half);ctx.lineTo(0,half);ctx.moveTo(-half,0);ctx.lineTo(half,0);ctx.stroke();
 ctx.save();ctx.beginPath();ctx.rect(-half,-half,half*2,half*2);ctx.clip();
 for(const p of zoom.visible){ctx.beginPath();ctx.arc(p.dx,p.dy,5/scale,0,2*Math.PI);ctx.fillStyle=p.hit?'#d1ff80':'#ffaf61';ctx.globalAlpha=.8;ctx.fill();ctx.strokeStyle='#101714';ctx.lineWidth=1/scale;ctx.stroke();}
 ctx.restore();ctx.strokeStyle='#7ed6ff';ctx.lineWidth=3/scale;ctx.beginPath();ctx.moveTo(-8/scale,0);ctx.lineTo(8/scale,0);ctx.moveTo(0,-8/scale);ctx.lineTo(0,8/scale);ctx.stroke();
 ctx.fillStyle='#b9cec2';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=(16/scale)+'px system-ui';
 ctx.fillText('−'+half+' mm',-half,half+24/scale);ctx.fillText('+'+half+' mm',half,half+24/scale);
 ctx.fillText('−'+half+' mm',0,-half-24/scale);ctx.fillText('+'+half+' mm',0,half+24/scale);
}
