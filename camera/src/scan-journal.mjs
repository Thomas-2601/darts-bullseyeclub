// Diagnostic attempts, NOT dart events. No frames, device identifiers or inferred actual field.
const FIELD=/^(?:[SDT](?:[1-9]|1\d|20)|SB|DB|MISS)$/;
const kinds=new Set(['candidate','unchanged','motion','empty-board','possible-removal','not-empty']);
const dispositions=new Set(['accepted','discarded','stale','interrupted']);
const finiteField=s=>typeof s==='string'&&FIELD.test(s);
const iso=s=>typeof s==='string'&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString()===s;
export function createScanJournal(){return {schema:'darts-tracker.scan-journal.v1',next:1,dropped:0,entries:[]};}
export function addScan(log,{at,source,scene}){
 if(!iso(at)||!['manual','automatic','empty-check'].includes(source)||!kinds.has(scene?.kind))throw Error('Ungültiger Scan');
 const report=scene.report,r={id:log.next,at,source,kind:scene.kind,status:['proposal','review'].includes(report?.status)?report.status:null,proposed:finiteField(report?.field)?report.field:null,reason:typeof report?.reason==='string'?report.reason.slice(0,100):null,
  disposition:source!=='empty-check'&&['candidate','unchanged'].includes(scene.kind)?'pending':'observed',actual:null,eventId:null};
 const entries=[...log.entries,r],dropped=Math.max(0,entries.length-2000);
 return {...log,next:log.next+1,dropped:log.dropped+dropped,entries:entries.slice(-2000)};
}
export function resolveScan(log,id,{at,disposition,actual=null,eventId=null}){
 const r=log.entries.find(e=>e.id===id);
 if(!r||r.disposition!=='pending'||!iso(at)||at<r.at||!dispositions.has(disposition))throw Error('Scan nicht offen');
 if(disposition==='accepted'){
  if(!finiteField(actual)||typeof eventId!=='string'||!eventId||eventId.length>128)throw Error('Bestätigung fehlt');
 }else if(actual!==null||eventId!==null)throw Error('Verworfener Scan hat kein tatsächliches Feld');
 return {...log,entries:log.entries.map(e=>e.id===id?{...e,disposition,actual,eventId,resolvedAt:at}:e)};
}
export function scanSummary(log){
 const result={recorded:log.entries.length,dropped:log.dropped,pending:0,accepted:0,discarded:0,stale:0,interrupted:0,observed:0};
 for(const e of log.entries)result[e.disposition]++;
 return result;
}
