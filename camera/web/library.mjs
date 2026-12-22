import {scanVideoFolder,selectedVideos,readTags,writeTag,filterClips,libraryStats,playbackRate,stepTime,TAG_KEY} from '/src/video-library.mjs';
import {createFolderStore} from '/src/folder-preference.mjs';
const $=id=>document.getElementById(id);
let rows=[],tags=new Map(),folder=null,remembered=null,busy=false,page=0,scanInfo=null,tagError=false;
const PAGE=30,slots={a:{url:null,token:0,row:null},b:{url:null,token:0,row:null}};
const status=m=>$('status').textContent=m,playStatus=m=>$('play-status').textContent=m;
try{tags=readTags(localStorage);}catch{tagError=true;}
function render(){
 $('folder').disabled=busy;$('remembered').disabled=busy||!remembered;$('reload').disabled=busy||!folder;
 const stat=libraryStats(rows,tags);$('stats').replaceChildren();for(const [label,value] of [['Videos',stat.total],['100+',stat.hundred],['140+',stat.high],['180er',stat.max],['Favoriten',stat.favorites],['Checkouts (markiert)',stat.checkout]]){const box=document.createElement('div'),l=document.createElement('span'),v=document.createElement('strong');l.textContent=label;v.textContent=value;box.append(l,v);$('stats').append(box);}
 const filtered=filterClips(rows,tags,{filter:$('filter').value||'all',sort:$('sort').value||'newest',search:$('search').value});page=Math.min(page,Math.max(0,Math.ceil(filtered.length/PAGE)-1));const current=filtered.slice(page*PAGE,(page+1)*PAGE);
 $('count').textContent=filtered.length+' passende Videos · '+(filtered.length?('Seite '+(page+1)+'/'+Math.ceil(filtered.length/PAGE)):'keine Treffer')+(tagError?' · Markierungen nicht lesbar':'');
 $('prev').disabled=page===0;$('next').disabled=(page+1)*PAGE>=filtered.length;$('clips').replaceChildren();
 for(const r of current){const card=document.createElement('article');card.className='library-item';const h=document.createElement('strong');h.textContent=r.score+' Punkte';const info=document.createElement('small');info.textContent=new Date(r.at).toLocaleString('de-DE')+' · '+r.visitId;
  const buttons=document.createElement('div');buttons.className='actions';const button=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.addEventListener('click',fn);buttons.append(b);};
  button('A abspielen',()=>load('a',r));button('B vergleichen',()=>load('b',r));
  button(tags.get(r.name)?.favorite?'★ Favorit entfernen':'☆ Favorit',()=>tag(r.name,'favorite'));
  button(tags.get(r.name)?.checkout?'Checkout-Markierung entfernen':'Als Checkout markieren',()=>{if(tags.get(r.name)?.checkout||window.confirm('Ist dies tatsächlich ein Checkout? Die Markierung beruht auf deiner Bestätigung, nicht auf einer Engine-Prüfung.'))tag(r.name,'checkout');});
  card.append(h,info,buttons);$('clips').append(card);
 }
}
function tag(n,k){try{tags=writeTag(localStorage,n,k);tagError=false;render();}catch(e){status('Markierung nicht gespeichert: '+e.message);}}
function clear(slot){const s=slots[slot],v=$('player-'+slot);s.token++;v.pause();v.removeAttribute('src');v.load();if(s.url)URL.revokeObjectURL(s.url);s.url=null;s.row=null;$('title-'+slot).textContent='Clip '+slot.toUpperCase();$('overlay-'+slot).hidden=true;$('note-'+slot).textContent='';}
async function load(slot,r){
 clear(slot);const s=slots[slot],token=s.token;
 try{
  const f=r.file??await r.handle.getFile();if(token!==s.token)return;
  if(f.size<=0)throw Error('Datei ist leer oder nicht vollständig geschrieben');
  s.url=URL.createObjectURL(f);s.row=r;const v=$('player-'+slot);v.src=s.url;v.playbackRate=playbackRate($('rate').value||1);
  $('title-'+slot).textContent=r.score+' Punkte · Clip '+slot.toUpperCase();$('overlay-'+slot).textContent=r.score+' PTS · ENDSCORE';$('overlay-'+slot).hidden=!$('overlay').checked;
  $('note-'+slot).textContent=r.name+' · '+(f.size/1048576).toFixed(1)+' MiB';playStatus('Clip '+slot.toUpperCase()+' geladen. Abspielen im Player starten.');
 }catch(e){if(token===s.token){clear(slot);playStatus('Video nicht geöffnet: '+e.message);}}
}
function install(result){rows=result.rows;scanInfo=result;page=0;clear('a');clear('b');status(result.rows.length+' Videos erkannt · '+result.skipped+' Einträge übersprungen'+(result.truncated?' · Scan begrenzt, weitere Einträge nicht geladen.':''));render();}
async function task(fn){if(busy)return;busy=true;render();try{await fn();}catch(e){status(e.name==='AbortError'?'Auswahl abgebrochen.':'Dateizugriff: '+e.message);}finally{busy=false;render();}}
$('folder').addEventListener('click',()=>task(async()=>{if(!window.showDirectoryPicker)throw Error('Ordnerwahl nicht verfügbar, bitte Dateien auswählen.');const chosen=await window.showDirectoryPicker({mode:'read'});const r=await scanVideoFolder(chosen);folder=chosen;install(r);}));
$('remembered').addEventListener('click',()=>task(async()=>{if(!remembered)return;if(typeof remembered.requestPermission!=='function'||await remembered.requestPermission({mode:'read'})!=='granted')throw Error('Lesefreigabe erforderlich');const r=await scanVideoFolder(remembered);folder=remembered;install(r);}));
$('reload').addEventListener('click',()=>task(async()=>{if(folder)install(await scanVideoFolder(folder));}));
$('files').addEventListener('change',()=>task(async()=>{const r=selectedVideos($('files').files??[]);folder=null;install(r);}));
for(const id of ['filter','sort','search'])$(id).addEventListener(id==='search'?'input':'change',()=>{page=0;render();});
$('prev').addEventListener('click',()=>{page--;render();});$('next').addEventListener('click',()=>{page++;render();});
for(const k of ['a','b']){$('clear-'+k).addEventListener('click',()=>clear(k));$('player-'+k).addEventListener('error',()=>{if(slots[k].row)playStatus('Video '+k.toUpperCase()+': Browser kann Datei nicht abspielen oder Datei ist beschädigt.');});}
$('rate').addEventListener('change',()=>{try{for(const k of ['a','b'])$('player-'+k).playbackRate=playbackRate($('rate').value);}catch(e){playStatus(e.message);}});
$('overlay').addEventListener('change',()=>{for(const k of ['a','b'])$('overlay-'+k).hidden=!slots[k].row||!$('overlay').checked;});
$('play-both').addEventListener('click',async()=>{const players=['a','b'].filter(k=>slots[k].row).map(k=>$('player-'+k));if(!players.length){playStatus('Zuerst Video öffnen.');return;}const effects=await Promise.allSettled(players.map(v=>v.play()));if(effects.some(r=>r.status==='rejected'))playStatus('Nicht alle Videos abspielbar. Bitte einzeln starten.');});
$('pause-both').addEventListener('click',()=>{for(const k of ['a','b'])$('player-'+k).pause();});
$('sync').addEventListener('click',()=>{try{if(!slots.a.row||!slots.b.row)throw Error('Zwei Clips auswählen');const a=$('player-a'),b=$('player-b');if(!Number.isFinite(b.duration))throw Error('Dauer des Videos noch nicht verfügbar');b.currentTime=stepTime(a.currentTime,b.duration,0);}catch(e){playStatus(e.message);}});
function step(delta){for(const k of ['a','b'])if(slots[k].row){try{const v=$('player-'+k);v.pause();v.currentTime=stepTime(v.currentTime,v.duration,delta);}catch(e){playStatus(e.message);}}}
$('back-step').addEventListener('click',()=>step(-.1));$('forward-step').addEventListener('click',()=>step(.1));
$('tags-clear').addEventListener('click',()=>{if(window.confirm('Alle Favoriten und Checkout-Markierungen aus diesem Browser löschen? Videos bleiben erhalten.'))try{localStorage.removeItem(TAG_KEY);tags=new Map();tagError=false;render();}catch(e){status(e.message);}});
window.addEventListener('pagehide',()=>{clear('a');clear('b');});
if(globalThis.indexedDB)void createFolderStore().read().then(h=>{remembered=h;render();}).catch(()=>status('Gemerkter Ordner nicht lesbar. Ordner manuell öffnen.'));
render();
