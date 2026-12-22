// Nominal board geometry in millimetres. Pointer clicks indicate a field, not measured throw coordinates.
export const ORDER=Object.freeze([20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5]);
export const SIZE=400;
export function boardHit(x,y){
 if(!Number.isFinite(x)||!Number.isFinite(y))return null;
 const r=Math.hypot(x,y);
 if(r>170)return null;
 if(r<=6.35)return 'DB';if(r<=15.9)return 'SB';
 const a=(Math.atan2(x,-y)*180/Math.PI+360)%360;
 const n=ORDER[Math.floor(((a+9)%360)/18)];
 return (r>=162?'D':r>=99&&r<107?'T':'S')+n;
}
export function drawBoard(canvas){
 const ctx=canvas.getContext('2d');if(!ctx)return;
 const scale=canvas.width/SIZE;
 ctx.setTransform(scale,0,0,scale,canvas.width/2,canvas.height/2);
 ctx.clearRect(-200,-200,400,400);
 function circle(r,color){ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();}
 circle(195,'#0c110f');
 for(const [i,n] of ORDER.entries()){
  const a=(i*18-99)*Math.PI/180,b=a+Math.PI/10,light=i%2,field=light?'#e7d8b7':'#292d29',ring=light?'#218a57':'#c44c45';
  for(const [r1,r2,color] of [[15.9,99,field],[99,107,ring],[107,162,field],[162,170,ring]]){
   ctx.beginPath();ctx.arc(0,0,r2,a,b);ctx.arc(0,0,r1,b,a,true);ctx.closePath();ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#b9b8a2';ctx.lineWidth=.55;ctx.stroke();
  }
  ctx.fillStyle='#f0f3ea';ctx.font='bold 15px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(n),184*Math.cos(a+Math.PI/20),184*Math.sin(a+Math.PI/20));
 }
 circle(15.9,'#218a57');circle(6.35,'#c44c45');
}
