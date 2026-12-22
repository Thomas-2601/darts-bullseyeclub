import {FIELDS,beginReview,acceptVisit,acceptEmpty,finishReview} from '/src/autodarts-review.mjs';
const $=id=>document.getElementById(id),now=()=>new Date().toISOString();
let status=null,state=null,draft=null,archive=null,busy=false,polling=false;
function option(v,label=v){const el=document.createElement('option');el.value=v;el.textContent=label;return el;}
for(const id of ['dart1','dart2','dart3','target']){const el=$(id);el.append(option('',id==='target'?'Kein festes Ziel':'Nicht geworfen'));for(const f of FIELDS)if(id!=='target'||f!=='MISS')el.append(option(f));}
function selected(){return status?.candidates?.find(x=>x.mapping===$('mapping').value)??null;}
function same(a,b){return a&&b&&a.epoch===b.epoch&&a.seq===b.seq&&a.mapping===b.mapping;}
function download(name,data){const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)+'\n'],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);}
function message(s){$('review-status').textContent=s;}
function render(){
 const current=selected(),connected=status?.phase==='connected',running=connected||status?.phase==='connecting';
 $('status').textContent=(status?.phase??'nicht verbunden')+(status?.reason?' · '+status.reason:'');
 $('counts').textContent=(status?.messages??0)+' Nachrichten · '+(status?.ignored??0)+' ohne passende Feldliste';
 $('connect').disabled=busy||running||!!state&&!archive;$('disconnect').disabled=busy||!running;
 for(const id of ['mapping','board','equipment','target'])$(id).disabled=!!state;
 $('snapshot').replaceChildren();for(const f of current?.fields??[]){const e=document.createElement('span');e.textContent=f;$('snapshot').append(e);}
 $('snapshot-note').textContent=current?(current.fields.length?'Erkannt: '+current.fields.join(' · '):'Leere Feldliste empfangen')+' · Nachricht '+current.seq:'Kein aktueller passender Stand (max. 30 Sekunden alt).';
 const usable=connected&&current&&(!state||current.epoch===state.epoch&&current.seq>state.after);
 $('begin').disabled=busy||!!state||!usable||current.fields.length!==0;
 $('load').disabled=busy||archive||state?.phase!=='ready'||!usable||current.fields.length===0;
 $('accept').disabled=busy||archive||state?.phase!=='ready'||!usable||!same(current,draft);
 $('empty').disabled=busy||archive||state?.phase!=='removal'||!usable||current.fields.length!==0;
 $('export').disabled=busy||!state?.visits.length;$('export').textContent=archive?'JSON erneut sichern':'Sitzung abschließen & JSON sichern';$('restart').disabled=!state||busy;
 const vals=state?.visits??[];$('totals').textContent=vals.length+' Aufnahmen · '+vals.reduce((s,v)=>s+v.fields.length,0)+' bestätigte Darts';
 $('history').textContent=vals.slice(-12).map(v=>v.fields.join(' · ')).join(' / ');
}
async function request(action){const o=action==='status'?{}:{method:'POST',headers:{'X-Darts-Autodarts':'explicit-monitor'}};const r=await fetch('/api/autodarts/'+action,o);const v=await r.json();if(!r.ok)throw Error(v.error??'Monitor nicht erreichbar');return v;}
function update(s){status=s;const m=$('mapping'),prior=m.value;const paths=[...new Set(s.candidates.map(c=>c.mapping))];if(state&&!paths.includes(state.mapping))paths.push(state.mapping);m.replaceChildren(option('','Pfad ausdrücklich wählen'),...paths.map(p=>option(p)));if(paths.includes(prior))m.value=prior;else if(state)m.value=state.mapping;render();}
async function refresh(){if(busy||polling)return;polling=true;try{const s=await request('status');if(!busy)update(s);}catch{status=null;render();}finally{polling=false;}}
async function command(action){if(busy)return;busy=true;render();try{update(await request(action));}catch(e){message(e.message);}finally{busy=false;render();}}
$('connect').onclick=()=>command('start');$('disconnect').onclick=()=>command('stop');$('mapping').onchange=render;
function guarded(fn){try{fn();}catch(e){message(e.message);}render();}
async function verifyLatest(fn){if(busy)return;const expected=selected();busy=true;render();try{update(await request('status'));if(!same(expected,selected()))throw Error('Board-Stand hat sich verändert. Bitte erneut prüfen.');fn();}catch(e){message(e.message);}finally{busy=false;render();}}
$('begin').onclick=()=>verifyLatest(()=>{state=beginReview({snapshot:selected(),boardId:$('board').value.trim(),equipmentId:$('equipment').value.trim(),target:$('target').value||null,sessionId:crypto.randomUUID(),at:now()});message('Sitzung läuft. Jetzt werfen.');});
$('load').onclick=()=>guarded(()=>{draft=selected();if(!draft?.fields.length)throw Error('Keine Aufnahme');for(let i=1;i<=3;i++)$('dart'+i).value=draft.fields[i-1]??'';message('Felder prüfen. Bei neuer Nachricht bitte gegebenenfalls nochmals laden.');});
$('accept').onclick=()=>verifyLatest(()=>{if(!same(selected(),draft))throw Error('Board-Stand hat sich geändert. Neu laden.');const f=[1,2,3].map(i=>$('dart'+i).value);if(f[2]&&!f[1]||f[1]&&!f[0])throw Error('Dartnummern müssen lückenlos sein.');state=acceptVisit(state,{snapshot:draft,fields:f.filter(Boolean),at:now()});draft=null;for(let i=1;i<=3;i++)$('dart'+i).value='';message('Aufnahme bestätigt. Darts entnehmen und leeres Board bestätigen.');});
$('empty').onclick=()=>verifyLatest(()=>{state=acceptEmpty(state,{snapshot:selected(),at:now()});message('Entnahme bestätigt. Nächste Aufnahme möglich.');});
$('export').onclick=()=>guarded(()=>{archive??=finishReview(state,now());download('autodarts-'+state.sessionId+'.json',archive);message('Download angefordert. Datei im Downloadordner kontrollieren.');});
$('restart').onclick=()=>guarded(()=>{if(state?.visits.length&&!confirm('Sind die Messdaten gesichert? Die aktuelle Sitzung wird aus dem Arbeitsspeicher entfernt.'))return;state=null;draft=null;archive=null;for(let i=1;i<=3;i++)$('dart'+i).value='';message('Neue Sitzung: leeres Board bestätigen.');});
$('diagnose').onclick=()=>guarded(()=>{if(!status)throw Error('Kein Monitor erreichbar');const {endpoint,phase,reason,messages,ignored,shapes}=status;download('autodarts-struktur.json',{schema:'darts-tracker.autodarts-monitor-diagnostic.v1',endpoint,phase,reason,messages,ignored,shapes,rawStored:false});});
addEventListener('beforeunload',e=>{if(state?.visits.length&&!archive){e.preventDefault();e.returnValue='';}});
setInterval(refresh,750);refresh();render();
