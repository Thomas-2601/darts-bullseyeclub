import {BOARD,dart,label} from '../engine/src/engine/board.js';
import {outs,bestRoute,isFinish,doubleRank} from '../engine/src/engine/checkout.js';
// Conventional routes for common rests; not an exhaustive official checkout chart.
const COMMON={41:['S9','D16'],42:['S10','D16'],43:['S11','D16'],44:['S12','D16'],45:['S13','D16'],46:['S6','D20'],47:['S15','D16'],48:['S16','D16'],49:['S9','D20'],50:['DB'],51:['S11','D20'],52:['S12','D20'],53:['S13','D20'],54:['S14','D20'],55:['S15','D20'],56:['S16','D20'],57:['S17','D20'],58:['S18','D20'],59:['S19','D20'],60:['S20','D20'],61:['T15','D8'],62:['T10','D16'],63:['T13','D12'],64:['T16','D8'],65:['SB','D20'],66:['T10','D18'],67:['T17','D8'],68:['T20','D4'],69:['T19','D6'],70:['T18','D8'],71:['T13','D16'],72:['T16','D12'],73:['T19','D8'],74:['T14','D16'],75:['T17','D12'],76:['T20','D8'],77:['T19','D10'],78:['T18','D12'],79:['T19','D11'],80:['T20','D10'],81:['T19','D12'],82:['DB','D16'],83:['T17','D16'],84:['T20','D12'],85:['T15','D20'],86:['T18','D16'],87:['T17','D18'],88:['T16','D20'],89:['T19','D16'],90:['T18','D18'],91:['T17','D20'],92:['T20','D16'],93:['T19','D18'],94:['T18','D20'],95:['T19','D19'],96:['T20','D18'],97:['T19','D20'],98:['T20','D19'],99:['T19','S10','D16'],100:['T20','D20'],101:['T20','S9','D16'],110:['T20','DB'],121:['T20','T11','D14'],170:['T20','T20','DB']};
function slips(d){
 if(d.num===25)return [{hit:dart(25,d.mult===2?1:2),kind:'anderer Bull-Ring',weight:3}, {hit:dart(0,0),kind:'Fehlwurf',weight:1}];
 const i=BOARD.indexOf(d.num),ns=[BOARD[(i+19)%20],BOARD[(i+1)%20]];
 const a=[];
 if(d.mult!==1)a.push({hit:dart(d.num,1),kind:'Single statt '+(d.mult===2?'Double':'Triple'),weight:5});
 for(const n of ns){a.push({hit:dart(n,1),kind:'Nachbarfeld',weight:2});if(d.mult!==1)a.push({hit:dart(n,d.mult),kind:'Nachbarring',weight:1});}
 if(d.mult===2)a.push({hit:dart(0,0),kind:'außerhalb des Doppelrings',weight:2});
 if(d.mult===1)for(const m of [2,3])a.push({hit:dart(d.num,m),kind:'anderer Ring',weight:1});
 return a;
}
export function branch(rest,dartsLeft,end,hit){
 const left=rest-hit.points;
 if(left<0||left===0&&!isFinish(hit,end)||end!=='straight'&&left===1)return {remaining:rest,status:'bust',route:null};
 if(left===0)return {remaining:0,status:'finish',route:[]};
 const route=dartsLeft>1?bestRoute(left,end,dartsLeft-1):null;
 return {remaining:left,status:route?'possible':'no-finish',route:route?.map(label)??null};
}
export function tacticalCheckout(rest,dartsLeft=3,end='double'){
 if(!Number.isInteger(rest)||rest<1||rest>180||!Number.isInteger(dartsLeft)||dartsLeft<1||dartsLeft>3||!['double','straight','master'].includes(end))throw Error('Rest 1–180, 1–3 Darts und gültige Out-Regel erforderlich');
 const routes=outs(rest,end,dartsLeft),seen=new Set(),candidates=[];
 const usual=end==='double'?COMMON[rest]?.join(' '):null;
 const routePenalty=r=>r.slice(0,-1).reduce((n,d)=>n+(d.mult===2&&d.num!==25?3:d.num===25&&d.mult===2&&usual?.startsWith('DB')!==true?2:0),0);
 const ordered=[...routes].sort((a,b)=>a.length-b.length||Number(b.map(label).join(' ')===usual)-Number(a.map(label).join(' ')===usual)||routePenalty(a)-routePenalty(b)||doubleRank(a.at(-1))-doubleRank(b.at(-1)));
 for(const route of ordered){
  const first=route[0],key=label(first);if(seen.has(key))continue;seen.add(key);
  const variants=slips(first).map(v=>({hit:label(v.hit),kind:v.kind,weight:v.weight,...branch(rest,dartsLeft,end,v.hit)}));
  const weight=variants.reduce((n,v)=>n+v.weight,0),saved=variants.filter(v=>v.status==='possible'||v.status==='finish').reduce((n,v)=>n+v.weight,0);
  const bust=variants.filter(v=>v.status==='bust').reduce((n,v)=>n+v.weight,0);
  // Heuristic, not empirical probabilities. Prefer fewer intended darts, common doubles,
  // and a safe route after likely ring/neighbor slips.
  const robustness=weight?saved/weight:0;
  const rank=doubleRank(route.at(-1)),score=(route.length-1)*3+rank*.17-robustness*5+bust/Math.max(1,weight)*2+(first.mult===3?.6:0)+routePenalty(route)-(route.map(label).join(' ')===usual?2.2:0);
  candidates.push({aim:key,route:route.map(label),variants,robustness,score,rank});
 }
 candidates.sort((a,b)=>a.score-b.score||a.rank-b.rank||a.aim.localeCompare(b.aim));
 return {rest,dartsLeft,end,classic:ordered[0]?.map(label)??null,recommended:candidates[0]??null,alternatives:candidates.slice(1,4)};
}
