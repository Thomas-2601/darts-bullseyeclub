// Independent, manually verified trial ledger. Proposals are never promoted to game scores.
export const PROTOCOL='darts-camera-benchmark/1';
export const SOURCES=['own','autodarts'];
export const FIELDS=[...Array.from({length:20},(_,i)=>['S','D','T'].map(m=>m+(i+1))).flat(),'SB','DB','MISS'];
const valid=new Set(FIELDS);
const kinds=['throw','empty','removal'];
const MAX=10000;
function fail(msg){throw Error(msg);}
function short(s,max=80){return typeof s==='string'&&s.trim()===s&&s.length>0&&s.length<=max&&!/[\x00-\x1f\x7f]/.test(s);}
export function normalizeTrial(t){
 if(!t||!short(t.id)||!SOURCES.includes(t.source)||!short(t.condition)||!short(t.version)||!kinds.includes(t.kind))fail('Ungültiger Versuch.');
 if(t.kind==='throw'?!valid.has(t.actual):t.actual!==null)fail('Ungültiger Referenztreffer.');
 if(!Array.isArray(t.proposals)||t.proposals.length>10||t.proposals.some(p=>!valid.has(p)))fail('Ungültige Erkennung.');
 if(t.latencyMs!==null&&(!Number.isInteger(t.latencyMs)||t.latencyMs<0||t.latencyMs>120000||!t.proposals.length))fail('Ungültige Reaktionszeit.');
 return {id:t.id,source:t.source,condition:t.condition,version:t.version,kind:t.kind,actual:t.actual,proposals:[...t.proposals],latencyMs:t.latencyMs};
}
export function normalizeLedger(data){
 if(data?.schema!==PROTOCOL||!Array.isArray(data.trials)||data.trials.length>MAX)fail('Unbekanntes oder zu großes Versuchsprotokoll.');
 const ids=new Set();
 const trials=data.trials.map(t=>{const n=normalizeTrial(t);if(ids.has(n.id))fail('Doppelte Versuchs-ID.');ids.add(n.id);return n;});
 return {schema:PROTOCOL,trials};
}
export const emptyLedger=()=>({schema:PROTOCOL,trials:[]});
export function mergeLedgers(a,b){
 a=normalizeLedger(a);b=normalizeLedger(b);
 const rows=new Map(a.trials.map(t=>[t.id,t]));let added=0,duplicates=0;
 for(const t of b.trials){if(rows.has(t.id)){if(JSON.stringify(rows.get(t.id))!==JSON.stringify(t))fail('Versuchs-ID mit abweichenden Daten: '+t.id);duplicates++;}else{rows.set(t.id,t);added++;}}
 return {ledger:normalizeLedger({schema:PROTOCOL,trials:[...rows.values()]}),added,duplicates};
}
export function category(hit){return hit==='MISS'?'MISS':hit==='DB'||hit==='SB'?'Bull':hit[0];}
export function outcome(t){
 if(t.kind!=='throw')return t.proposals.length?'false-positive':'clean';
 if(!t.proposals.length)return 'no-proposal';
 if(t.proposals.length>1)return 'multiple';
 return t.actual===t.proposals[0]?'correct':'wrong';
}
export function interval(success,n){
 if(!n)return null;
 const p=success/n,z=1.959963984540054,d=1+z*z/n,center=(p+z*z/(2*n))/d,half=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;
 return {rate:p,low:Math.max(0,center-half),high:Math.min(1,center+half),success,n};
}
export function summarize(trials){
 const rows=trials.map(normalizeTrial),throws=rows.filter(t=>t.kind==='throw'),landed=throws.filter(t=>t.actual!=='MISS');
 const count=(arr,o)=>arr.filter(t=>outcome(t)===o).length;
 const rates=a=>interval(count(a,'correct'),a.length);
 const byCategory={};
 for(const c of ['S','D','T','Bull','MISS']){const a=throws.filter(t=>category(t.actual)===c);byCategory[c]=rates(a);}
 const byField=Object.fromEntries(FIELDS.map(f=>[f,rates(throws.filter(t=>t.actual===f))]).filter(([,v])=>v));
 const falsePositive=Object.fromEntries(['empty','removal'].map(k=>{const a=rows.filter(t=>t.kind===k);return [k,interval(count(a,'false-positive'),a.length)];}));
 const durations=throws.filter(t=>t.latencyMs!==null).map(t=>t.latencyMs).sort((a,b)=>a-b);
 return {total:rows.length,throws:throws.length,landed:landed.length,accuracy:rates(throws),landedAccuracy:rates(landed),proposalCoverage:interval(throws.filter(t=>t.proposals.length>0).length,throws.length),wrong:count(throws,'wrong'),missing:count(throws,'no-proposal'),multiple:count(throws,'multiple'),byCategory,byField,falsePositive,latency:{n:durations.length,median:durations.length?(durations[Math.floor((durations.length-1)/2)]+durations[Math.floor(durations.length/2)])/2:null,p95:durations.length?durations[Math.ceil(durations.length*.95)-1]:null}};
}
export function compare(ledger,condition,ownVersion,autodartsVersion){
 const {trials}=normalizeLedger(ledger);
 const own=summarize(trials.filter(t=>t.condition===condition&&t.source==='own'&&t.version===ownVersion));
 const autodarts=summarize(trials.filter(t=>t.condition===condition&&t.source==='autodarts'&&t.version===autodartsVersion));
 const categories=['S','D','T','Bull','MISS'];
 const matched=categories.every(c=>(own.byCategory[c]?.n??0)===(autodarts.byCategory[c]?.n??0));
 const matchedFields=FIELDS.every(f=>(own.byField[f]?.n??0)===(autodarts.byField[f]?.n??0));
 const enough=[own,autodarts].every(s=>s.landed>=60&&s.falsePositive.empty?.n>=20&&s.falsePositive.removal?.n>=20&&categories.every(c=>(s.byCategory[c]?.n??0)>=5));
 return {own,autodarts,matched,matchedFields,enough,comparable:matchedFields&&enough,delta:matchedFields&&enough?own.accuracy.rate-autodarts.accuracy.rate:null};
}
