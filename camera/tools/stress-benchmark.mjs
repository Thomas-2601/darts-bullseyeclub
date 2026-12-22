import {stressScene,SCENARIOS,HAS_DART} from './stress-scenes.mjs';
import {assessScene} from '../src/scene-state.mjs';
import {assessRobustScene} from '../src/robust-recognition.mjs';
import {fieldAtPoint} from '../src/fusion.mjs';
import {performance} from 'node:perf_hooks';
const raw=[],summary=[];
for(const seed of [12345,987654]){
 let state=seed;const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/2**32;};
 const positions=Array.from({length:40},()=>{const a=random()*Math.PI*2,r=25+random()*135;return {x:r*Math.sin(a),y:-r*Math.cos(a)};});
 for(const kind of SCENARIOS){
  for(const [i,p] of positions.entries()){
   const views=stressScene(kind,p,seed+i),expected=HAS_DART.has(kind)?fieldAtPoint(p):null;
   for(const [algorithm,fn] of [['baseline',assessScene],['experimental',assessRobustScene]]){
    const t=performance.now(),s=fn(views),elapsedMs=performance.now()-t,r=s.report;
    raw.push({seed,scenario:kind,i,algorithm,expected,position:p,kind:s.kind,status:r?.status??null,field:r?.field??null,reason:r?.reason??null,errorMm:expected&&r?.position?Math.hypot(r.position.x-p.x,r.position.y-p.y):null,elapsedMs});
   }
  }
 }
}
for(const kind of SCENARIOS)for(const algorithm of ['baseline','experimental']){
 const rows=raw.filter(r=>r.scenario===kind&&r.algorithm===algorithm),p=rows.filter(r=>r.status==='proposal'),correct=p.filter(r=>r.expected!==null&&r.expected===r.field).length;
 summary.push({scenario:kind,algorithm,scenes:rows.length,proposals:p.length,correct,wrongOrUnsafe:p.length-correct,reviewWithField:rows.filter(r=>r.status==='review'&&r.field).length,reviewCorrectField:rows.filter(r=>r.status==='review'&&r.field&&r.field===r.expected).length,unchanged:rows.filter(r=>r.kind==='unchanged').length,nonProposal:rows.length-p.length});
}
console.log(JSON.stringify({schema:'darts-tracker.synthetic-stress.v1',seeds:[12345,987654],scenes:raw.length/2,algorithms:2,note:'Synthetic grayscale scenes only. For ambiguous scenes any proposal counts unsafe. Fragment recovery is review only. No measured physical accuracy.',summary,raw},null,2));
