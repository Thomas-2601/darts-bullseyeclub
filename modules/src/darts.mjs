// Canonical fields. Bull=50, outer bull=25; miss=0. No DOM/storage.
export const FIELDS = Object.freeze(['MISS',...Array.from({length:20},(_,i)=>['S','D','T'].map(m=>m+(i+1))).flat(),'SB','DB']);
export function field(value) {
  if(typeof value !== 'string') throw new TypeError('field must be a string');
  const x=NACH_NAME.get(value)??NACH_NAME.get(value.toUpperCase());
  if(!x) throw new RangeError('Invalid field: '+value);
  return {...x};
}
const NACH_NAME=new Map(FIELDS.map(f=>[f,{field:f,points:f==='MISS'?0:f==='SB'?25:f==='DB'?50:Number(f.slice(1))*({S:1,D:2,T:3}[f[0]]),segment:f==='MISS'?0:f.endsWith('B')?25:Number(f.slice(1)),multiplier:f==='MISS'?0:f==='SB'?1:f==='DB'?2:({S:1,D:2,T:3}[f[0]])}]));
export function legacyField(label) {
  if(label==='Fehl'||label==='0') return 'MISS';
  if(label==='25'||label==='Bull') return 'SB'; // dartOf emits Bull for outer bull
  if(label==='D-Bull') return 'DB';
  if(/^([SDT])?([1-9]|1\d|20)$/.test(label)) return /^\d/.test(label)?'S'+label:label;
  return null;
}
export function outAllowed(hit, rule) {
  if(!['straight','double','master'].includes(rule)) throw new RangeError('Invalid out rule');
  const d=field(hit);
  return d.points>0&&(rule==='straight'||d.multiplier===2||(rule==='master'&&d.multiplier===3));
}
const scoreFields=FIELDS.filter(f=>f!=='MISS');
const finishSets = new Map();
for(const rule of ['straight','double','master']){
  let prev=new Set(scoreFields.filter(f=>outAllowed(f,rule)).map(f=>field(f).points));
  finishSets.set(rule+'1',prev);
  for(let n=2;n<=3;n++){
    const next=new Set(prev);
    for(const f of scoreFields) for(const total of prev) next.add(field(f).points+total);
    finishSets.set(rule+n,next); prev=next;
  }
}
export function canFinish(rest,darts=3,rule='double'){
  return Number.isInteger(rest)&&Number.isInteger(darts)&&!!finishSets.get(rule+darts)?.has(rest);
}
