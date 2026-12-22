import {FIELDS,emptyLedger,normalizeLedger,mergeLedgers,normalizeTrial,outcome,compare} from '/src/recognition-benchmark.mjs';
const $=id=>document.getElementById(id),key='darts-camera-benchmark-v1';
let ledger=emptyLedger(),blocked=false;
function status(s){$('status').textContent=s;}
try{const raw=localStorage.getItem(key);if(raw)ledger=normalizeLedger(JSON.parse(raw));}
catch(e){blocked=true;status('Lokaler Speicher konnte nicht gelesen werden. Keine Änderung möglich; bestehende Daten bleiben unverändert. '+e.message);}
function option(select,v,t){const o=document.createElement('option');o.value=v;o.textContent=t;select.append(o);}
option($('actual'),'','Bitte wählen');option($('proposal'),'','Bitte wählen');option($('proposal'),'none','Kein Vorschlag');
for(const f of FIELDS){option($('actual'),f,f);option($('proposal'),f,f);}
function save(next){if(blocked)throw Error('Speicher gesperrt. Browser prüfen.');const raw=localStorage.getItem(key);const current=raw?normalizeLedger(JSON.parse(raw)):emptyLedger();if(JSON.stringify(current)!==JSON.stringify(ledger))throw Error('Protokoll wurde in einem anderen Tab geändert. Seite neu laden.');localStorage.setItem(key,JSON.stringify(next));ledger=next;render();}
function line(parent,tag,s){const e=document.createElement(tag);e.textContent=s;parent.append(e);return e;}
function render(){
 $('count').textContent=ledger.trials.length+' Versuche im lokalen Protokoll.';
 const h=$('history');h.replaceChildren();
 for(const t of ledger.trials.slice(-30).reverse())line(h,'p',[t.source==='own'?'Eigene':'Autodarts',t.version,t.condition,t.kind,t.actual??'–',t.proposals.join(' / ')||'Kein Vorschlag',({correct:'korrekt',wrong:'falsch','no-proposal':'nicht erkannt',multiple:'mehrfach','false-positive':'Fehlalarm',clean:'kein Fehlalarm'})[outcome(t)]].join(' · '));
 $('results').replaceChildren(); 
}
$('kind').addEventListener('change',()=>{$('actual').disabled=$('kind').value!=='throw';$('actual').value='';});
$('trial').addEventListener('submit',e=>{e.preventDefault();try{
 const kind=$('kind').value,p=$('proposal').value;if(!p)throw Error('Ersten Vorschlag ausdrücklich auswählen.');
 const extra=$('extra').value.trim().split(/\s+/).filter(Boolean).map(s=>s.toUpperCase());if(p==='none'&&extra.length)throw Error('Bei keinem Vorschlag sind weitere Vorschläge ausgeschlossen.');
 const t=normalizeTrial({id:crypto.randomUUID(),source:$('source').value,condition:$('condition').value.trim(),version:$('version').value.trim(),kind,actual:kind==='throw'?$('actual').value:null,proposals:p==='none'?[]:[p,...extra],latencyMs:$('latency').value===''?null:Number($('latency').value)});
 save(mergeLedgers(ledger,{schema:ledger.schema,trials:[t]}).ledger);$('actual').value='';$('proposal').value='';$('extra').value='';$('latency').value='';$('compare-condition').value=t.condition;$(t.source==='own'?'own-version':'auto-version').value=t.version;status('Versuch lokal gespeichert.');
 }catch(e){status('Nicht gespeichert: '+e.message);}});
const pct=n=>(100*n).toFixed(1)+' %';
function rate(r){return r? r.success+'/'+r.n+' · '+pct(r.rate)+' (95 %: '+pct(r.low)+'–'+pct(r.high)+')':'Keine Daten';}
$('compare').addEventListener('click',()=>{try{
 const c=compare(ledger,$('compare-condition').value.trim(),$('own-version').value.trim(),$('auto-version').value.trim()),r=$('results');r.replaceChildren();
 for(const [label,s] of [['Eigene Kameras',c.own],['Autodarts',c.autodarts]]){
 const el=document.createElement('section');el.className='camera';r.append(el);line(el,'h3',label);line(el,'p','Alle Würfe korrekt: '+rate(s.accuracy));line(el,'p','Steckende Darts korrekt: '+rate(s.landedAccuracy));line(el,'p','Vorschlagsabdeckung: '+rate(s.proposalCoverage));line(el,'p','Falsch: '+s.wrong+' · Ohne Vorschlag: '+s.missing+' · Mehrfach: '+s.multiple);
 for(const [k,v] of Object.entries(s.byCategory))line(el,'p',k+': '+rate(v));
 for(const [k,v] of Object.entries(s.falsePositive))line(el,'p',(k==='empty'?'Leerlauf':'Entnahme')+' Fehlalarm: '+rate(v));
 line(el,'p','Gemessene Reaktionszeiten: '+s.latency.n+(s.latency.n?' · Median '+s.latency.median+' ms · P95 '+s.latency.p95+' ms':''));
 }
 const details=document.createElement('details');r.append(details);line(details,'summary','Trefferfelder und Stichproben je System');for(const f of FIELDS){const a=c.own.byField[f],b=c.autodarts.byField[f];if(a||b)line(details,'p',f+' · Eigene '+(a?a.success+'/'+a.n:'–')+' · Autodarts '+(b?b.success+'/'+b.n:'–'));}
 line(r,'p',c.comparable?'Beobachtete Differenz (eigene minus Autodarts): '+(100*c.delta).toFixed(1)+' Prozentpunkte. Nur beschreibend.':'Kein direkter Unterschied ausgewiesen: Mindestumfang oder identische tatsächliche Feldverteilung fehlt.');
 }catch(e){status(e.message);}});
$('export').addEventListener('click',()=>{if(blocked){status('Kein gültiges Protokoll zum Export. Bestehende Rohdaten im Browserspeicher belassen.');return;}const url=URL.createObjectURL(new Blob([JSON.stringify(ledger,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='darts-erkennungsvergleich.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);});
$('import').addEventListener('change',async()=>{try{const f=$('import').files[0];if(!f)return;if(f.size>5*1024*1024)throw Error('Datei zu groß.');const incoming=normalizeLedger(JSON.parse(await f.text()));const m=mergeLedgers(ledger,incoming);save(m.ledger);status(m.added+' neue, '+m.duplicates+' identische Versuche.');}catch(e){status('Import unverändert abgelehnt: '+e.message);}finally{$('import').value='';}});
$('clear').addEventListener('click',()=>{if(!confirm('Alle lokalen Messversuche löschen? Gesicherte JSON-Dateien bleiben erhalten.'))return;try{save(emptyLedger());status('Protokoll geleert.');}catch(e){status(e.message);}});
render();
