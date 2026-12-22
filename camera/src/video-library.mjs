// Local file metadata. Filenames are hints, not independently verified game records.
export const LIBRARY_LIMITS=Object.freeze({entries:5000,clips:1000,tags:2000,tagBytes:256000});
export const TAG_KEY='darts-video-tags-v1';
const fmt=/^darts-(\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z)-(\d{1,3})pts-([a-zA-Z0-9-]{1,8})-(v[1-9]\d*)-([a-zA-Z0-9-]{1,80})\.(webm|mp4)$/;
export function parseClipName(name){
 if(typeof name!=='string'||name.length>220)return null;
 const m=fmt.exec(name);if(!m)return null;
 const at=m[1].replace(/T(\d{2})-(\d{2})-(\d{2})-(\d{3})Z/,'T$1:$2:$3.$4Z'),score=Number(m[2]);
 if(score<0||score>180||!Number.isFinite(Date.parse(at))||new Date(at).toISOString()!==at)return null;
 return {name,at,score,visitId:m[4],extension:m[6],scoreSource:'filename'};
}
export function category(score){return score===180?'180':score>=140?'140+':score>=100?'100+':'under100';}
export async function scanVideoFolder(folder,limits=LIBRARY_LIMITS){
 if(!folder||typeof folder.entries!=='function')throw Error('Dieser Ordner kann nicht aufgelistet werden.');
 const rows=[];let scanned=0,skipped=0,truncated=false;
 for await(const [name,handle] of folder.entries()){
  if(scanned>=limits.entries||rows.length>=limits.clips){truncated=true;break;}
  scanned++;const metadata=parseClipName(name);
  if(!metadata||handle?.kind!=='file'||typeof handle.getFile!=='function'){skipped++;continue;}
  // Don't read any video bytes until explicitly selected for playback.
  rows.push({...metadata,handle});
 }
 return {rows,scanned,skipped,truncated};
}
export function selectedVideos(files,limits=LIBRARY_LIMITS){
 const rows=[],seen=new Set();let skipped=0,scanned=0,truncated=false;
 for(const f of files){
  if(scanned>=limits.entries||rows.length>=limits.clips){truncated=true;break;}
  scanned++;const m=parseClipName(f?.name);
  if(!m||seen.has(m.name)||!(f instanceof Blob)||f.size<=0){skipped++;continue;}
  seen.add(m.name);rows.push({...m,file:f});
 }
 return {rows,skipped,scanned,truncated};
}
export function readTags(storage){
 const raw=storage?.getItem(TAG_KEY);if(raw==null)return new Map();
 if(raw.length>LIBRARY_LIMITS.tagBytes)throw Error('Video-Markierungen zu groß');
 const list=JSON.parse(raw);
 if(!Array.isArray(list)||list.length>LIBRARY_LIMITS.tags)throw Error('Video-Markierungen ungültig');
 const out=new Map();
 for(const x of list){
  if(!parseClipName(x?.name)||typeof x.favorite!=='boolean'||typeof x.checkout!=='boolean'||out.has(x.name))throw Error('Video-Markierung ungültig');
  out.set(x.name,{favorite:x.favorite,checkout:x.checkout});
 }
 return out;
}
export function writeTag(storage,name,change){
 if(!parseClipName(name)||!['favorite','checkout'].includes(change)||!storage)throw Error('Ungültige Markierung');
 const tags=readTags(storage),old=tags.get(name)??{favorite:false,checkout:false},next={...old,[change]:!old[change]};
 if(next.favorite||next.checkout)tags.set(name,next);else tags.delete(name);
 if(tags.size>LIBRARY_LIMITS.tags)throw Error('Zu viele Video-Markierungen');
 const raw=JSON.stringify([...tags].map(([name,v])=>({name,...v})));
 if(raw.length>LIBRARY_LIMITS.tagBytes)throw Error('Video-Markierungen zu groß');
 storage.setItem(TAG_KEY,raw);return tags;
}
export function filterClips(rows,tags,{filter='all',sort='newest',search=''}={}){
 const q=String(search).trim().toLowerCase();
 return rows.filter(x=>{
  const t=tags.get(x.name)??{};
  return (!q||x.name.toLowerCase().includes(q))&&(
   filter==='all'||filter==='100'&&x.score>=100||filter==='140'&&x.score>=140||filter==='180'&&x.score===180||filter==='under100'&&x.score<100||filter==='favorite'&&t.favorite||filter==='checkout'&&t.checkout);
 }).sort((a,b)=>(sort==='score'?b.score-a.score:0)||b.at.localeCompare(a.at)||a.name.localeCompare(b.name));
}
export function libraryStats(rows,tags){
 return {total:rows.length,hundred:rows.filter(r=>r.score>=100).length,high:rows.filter(r=>r.score>=140).length,max:rows.filter(r=>r.score===180).length,favorites:rows.filter(r=>tags.get(r.name)?.favorite).length,checkout:rows.filter(r=>tags.get(r.name)?.checkout).length};
}
export function playbackRate(value){const n=Number(value);if(![.25,.5,.75,1,1.25,1.5,2].includes(n))throw Error('Ungültiges Wiedergabetempo');return n;}
export function stepTime(current,duration,step){if(![current,duration,step].every(Number.isFinite)||duration<=0||Math.abs(step)>5)throw Error('Video noch nicht bereit');return Math.max(0,Math.min(duration,current+step));}
