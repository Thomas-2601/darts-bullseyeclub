import {makeViews} from './synthetic.mjs';
import {recognize,fieldAtPoint} from '../src/fusion.mjs';
import {performance} from 'node:perf_hooks';
const random=(seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;})(12345);
const rows=[];
for(let i=0;i<500;i++){
 const a=random()*Math.PI*2,r=Math.sqrt(random())*175,p={x:r*Math.sin(a),y:-r*Math.cos(a)},t=performance.now();
 const result=recognize(makeViews(p)),elapsedMs=performance.now()-t;
 rows.push({target:p,expected:fieldAtPoint(p),position:result.position,field:result.field,status:result.status,reason:result.reason,errorMm:result.position?Math.hypot(result.position.x-p.x,result.position.y-p.y):null,elapsedMs});
}
const proposed=rows.filter(x=>x.status==='proposal'),localized=rows.filter(x=>x.position),sorted=localized.map(x=>x.errorMm).sort((a,b)=>a-b),times=rows.map(x=>x.elapsedMs).sort((a,b)=>a-b),q=(a,p)=>a[Math.max(0,Math.ceil(a.length*p)-1)];
const report={schema:'darts-track.synthetic-recognition.v1',seed:12345,scenes:rows.length,proposals:proposed.length,review:rows.length-proposed.length,wrongProposals:proposed.filter(x=>x.field!==x.expected).length,localized:localized.length,errorMm:{median:q(sorted,.5),p95:q(sorted,.95),max:q(sorted,1)},runtimeMs:{median:q(times,.5),p95:q(times,.95)},note:'Generated ideal grayscale shafts with fixed affine mapping; not camera accuracy; no physical frames or vendor data.'};
console.log(JSON.stringify({report,rows},null,2));
