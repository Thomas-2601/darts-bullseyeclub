import {evaluate} from './training.mjs';
// Calendar helpers: calendar dates in explicitly selected IANA timezone; no ambient clock.
// Ein Formatierer je Zeitzone: Das Anlegen kostet tausendmal mehr als das Benutzen.
const formatierer=new Map();
export function calendarDay(value,timeZone='Europe/Berlin'){
  if(!Number.isFinite(Date.parse(value)))throw new RangeError('Invalid timestamp');
  let f=formatierer.get(timeZone);if(!f){f=new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit'});formatierer.set(timeZone,f);}
  const parts=f.formatToParts(new Date(value));
  const get=t=>parts.find(p=>p.type===t).value;
  return get('year')+'-'+get('month')+'-'+get('day');
}
export function shiftDay(day,offset){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isInteger(offset))throw new RangeError('Invalid day/offset');
  const d=new Date(day+'T00:00:00Z');
  if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==day)throw new RangeError('Invalid day');
  d.setUTCDate(d.getUTCDate()+offset);return d.toISOString().slice(0,10);
}
// Strict player isolation + replay, no trust in stored result. Duplicate IDs must be resolved by host.
export function completedTraining(records,{playerId,asOf,timeZone='Europe/Berlin'}){
  if(typeof playerId!=='string'||!playerId||!Number.isFinite(Date.parse(asOf)))throw new TypeError('playerId/asOf required');
  calendarDay(asOf,timeZone);
  const seen=new Set(),out=[];
  for(const s of records){
    if(s?.playerId!==playerId)continue;
    if(typeof s.id!=='string'||seen.has(s.id))throw new Error('Duplicate or missing session ID');
    seen.add(s.id);
    // Draft sessions should be provided separately, but are ignored here.
    if(s.endedAt==null)continue;
    const end=Date.parse(s.endedAt),start=Date.parse(s.startedAt);
    if(!Number.isFinite(end)||!Number.isFinite(start)||end<start)throw new RangeError('Invalid completed session time');
    if(end>Date.parse(asOf))continue;
    const r=evaluate(s);
    if(!r.done)throw new Error('Completed record not finished');
    out.push({session:s,result:r,day:calendarDay(s.endedAt,timeZone)});
  }
  return out.sort((a,b)=>Date.parse(a.session.endedAt)-Date.parse(b.session.endedAt)||a.session.id.localeCompare(b.session.id));
}
export function streak(days,today){
  const set=new Set(days),sorted=[...set].filter(d=>d<=today).sort();
  let current=0,longest=0,run=0,prev=null;
  for(const d of sorted){run=prev&&shiftDay(prev,1)===d?run+1:1;longest=Math.max(longest,run);prev=d;}
  let cursor=set.has(today)?today:shiftDay(today,-1);
  while(set.has(cursor)){current++;cursor=shiftDay(cursor,-1);}
  return {current,longest};
}
export function configKey(mode,config){return JSON.stringify([mode,Object.entries(config).sort(([a],[b])=>a.localeCompare(b))]);}
