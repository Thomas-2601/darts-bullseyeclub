// Etappe 3: Kennzahlen, Evidenzregeln und dynamischer Plan. Alle Daten sind erzeugt, keine echten Spielerdaten.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/index.mjs';
const JETZT='2026-12-27T18:00:00.000Z',opt={playerId:'ich',asOf:JETZT};
let nr=0;
const vor=(tage,std=18)=>new Date(Date.parse(JETZT)-tage*864e5+(std-18)*36e5).toISOString();
/** Einheit mit genau treffer Treffern auf n Darts */
const einheit=(tage,treffer,n,{ziel='D16',fehl='S16',mode='segment',wer='ich',id}={})=>{
 const start=vor(tage,17),s=M.createSession(mode,{id:id??'s'+(++nr),playerId:wer,startedAt:start,options:{target:ziel,limit:n}});
 const hits=Array.from({length:n},(_,i)=>({hit:Math.floor((i+1)*treffer/n)>Math.floor(i*treffer/n)?(typeof ziel==='number'?'S'+ziel:ziel):fehl}));
 return M.completeSession({...s,events:hits},new Date(Date.parse(start)+n/6*6e4).toISOString());
};
const kz=(training,o={},wuerfe=[])=>M.uebungsKennzahlen({training,wuerfe},{...opt,...o}),nimm=(k,key)=>k.uebungen.find(u=>u.key===key);
const wuerfe=(s,ort)=>s.events.map((e,i)=>({id:s.id+':'+i,t:s.endedAt,hit:e.hit,spieler:s.playerId,art:'training',sitzung:s.id,ziel:'D16',pos:ort(i),kal:'k1'}));
test('Szenario 1: neues Profil bekommt eine Standortbestimmung und keine Schwäche',()=>{
 const k=kz([]);assert.equal(k.uebungen.length,0);assert.deepEqual(M.empfehlungen(k),[]);
 assert.deepEqual(M.messaufgaben(k).map(m=>m.titel),['Punkte je Aufnahme','D20','D16']);
 const p=M.createProgram({training:[]},{...opt,programId:'p',minutes:30,dynamisch:true});
 assert.equal(p.schwerpunkt.art,'messung');assert.ok(!/Schwäche/.test(JSON.stringify(p.sessions)));
});
test('Szenario 2: 29 Versuche zeigen den fehlenden, der 30. allein löst keine Trendmeldung aus',()=>{
 const basis=[einheit(9,2,10),einheit(6,2,10)],a=nimm(kz([...basis,einheit(3,2,9)]),'feld|D16');
 assert.deepEqual([a.aktuell.nenner,a.genug,a.fehlt],[29,false,{versuche:1,einheiten:0}]);assert.equal(M.fehltText(a.fehlt),'1 Versuch');
 const b=nimm(kz([...basis,einheit(3,2,10)]),'feld|D16');assert.equal(b.genug,true);assert.equal(b.trend.status,'offen');assert.equal(b.luecke,null);
 const zwei=nimm(kz([einheit(6,5,30),einheit(3,5,30)]),'feld|D16');assert.deepEqual(zwei.fehlt,{versuche:0,einheiten:1});assert.equal(zwei.genug,false);
});
test('Szenario 3: 12 von 60 sind 20 %, Lücke 10 Punkte, Schwerpunkt erst nach Bestätigung',()=>{
 const drei=[einheit(12,4,20),einheit(8,4,20),einheit(4,4,20)],ziele={'feld|D16':30},u=nimm(kz(drei,{ziele}),'feld|D16');
 assert.deepEqual([u.aktuell.zaehler,u.aktuell.nenner,u.aktuell.wert,u.luecke],[12,60,20,10]);assert.equal(u.bestaetigt,false);
 assert.ok(Math.abs(u.aktuell.intervall.von-11.83)<.01&&Math.abs(u.aktuell.intervall.bis-31.78)<.01);
 assert.ok(Math.abs(u.prioritaet-(10/30)*1*.6)<1e-9);assert.equal(M.empfehlungen(kz(drei,{ziele}))[0].art,'bestaetigen');
 const vier=[...drei,einheit(1,3,15)],e=M.empfehlungen(kz(vier,{ziele}))[0];assert.equal(e.art,'schwerpunkt');
 for(const w of ['D16','15 von 75','20 %','4 Einheiten','30 %'])assert.ok(e.text.includes(w),w+' fehlt: '+e.text);
 assert.equal(M.empfehlungen(kz(drei))[0],undefined,'ohne Ziel und Vergleich keine Schwäche');
 assert.equal(nimm(kz([...drei,einheit(1,8,15)],{ziele}),'feld|D16').bestaetigt,false,'gute Folgeeinheit bestätigt nicht');
});
test('Szenario 4: enge Gruppe neben dem Ziel, breite um das Ziel, fehlende Position',()=>{
 const c=M.targetCenterMm('D16'),s=[einheit(9,0,15),einheit(6,0,15),einheit(3,0,15)],r=i=>({x:Math.cos(i*2.4),y:Math.sin(i*2.4)});
 const eng=nimm(kz(s,{},s.flatMap(x=>wuerfe(x,i=>({x:c.x+20+4*r(i).x,y:c.y+4*r(i).y})))),'feld|D16').raum,breit=nimm(kz(s,{},s.flatMap(x=>wuerfe(x,i=>({x:c.x+30*r(i).x,y:c.y+30*r(i).y})))),'feld|D16').raum;
 assert.equal(eng.status,'ok');assert.ok(eng.radius<6&&eng.versatz.abstand>17&&eng.versatz.richtung==='rechts',JSON.stringify(eng));
 assert.ok(breit.radius>25&&breit.versatz.abstand<9,JSON.stringify(breit));
 assert.equal(nimm(kz(s),'feld|D16').raum.status,'fehlt');
 const halb=nimm(kz(s,{},wuerfe(s[0],i=>i<5?{x:c.x,y:c.y}:null)),'feld|D16').raum;assert.deepEqual([halb.status,halb.n,halb.von],['wenig',5,45]);
 const zahl=einheit(1,5,30,{ziel:20,fehl:'S1'});assert.equal(nimm(kz([zahl],{},[]),'feld|20').raum.status,'fehlt');
 const ton=M.completeSession({...M.createSession('ton-hunt',{id:'ton',playerId:'ich',startedAt:vor(1,17),options:{rounds:2,threshold:100}}),events:['T20','S20','S19','T20','S20','S20'].map(hit=>({hit}))},vor(1));
 const u=nimm(kz([ton]),'aufnahme|100');assert.deepEqual([u.aktuell.zaehler,u.aktuell.nenner,u.raum.status],[1,2,'nicht-anwendbar'],'99 scheitert, 100 zählt');
});
test('Andere Kalibrierung wird nicht vermischt, zurückgenommene Würfe zählen nicht',()=>{
 const s=einheit(2,0,12),w=wuerfe(s,()=>({x:0,y:0}));w.slice(0,4).forEach(x=>x.kal='alt');w[11].zurueck=true;
 const r=nimm(kz([s],{},w),'feld|D16').raum;assert.deepEqual([r.n,r.andereKalibrierung],[7,4]);
});
test('Trend: Schwelle, Unsicherheit, mindestens fünf Einheiten, gleicher Startwert ergibt dasselbe',()=>{
 const reihe=(von,q,n=6)=>Array.from({length:n},(_,i)=>einheit(von+i*4,q,30)),klar=[...reihe(1,12),...reihe(30,4)],a=nimm(kz(klar),'feld|D16').trend;
 assert.equal(a.status,'verbessert');assert.ok(a.intervall.von>0);assert.deepEqual(nimm(kz(klar),'feld|D16').trend,a);
 assert.equal(nimm(kz([...reihe(1,6),...reihe(30,5)]),'feld|D16').trend.status,'unklar','unter 5 Prozentpunkten');
 const wild=[1,5,9,13,17,21].map((t,i)=>einheit(t,i%2?16:2,30)),flach=reihe(30,6);assert.equal(nimm(kz([...wild,...flach]),'feld|D16').trend.status,'unklar','Streuung zwischen Einheiten');
 assert.equal(nimm(kz([...reihe(1,12,4),...reihe(30,4)]),'feld|D16').trend.status,'beschreibend');
 const runter=nimm(kz([...reihe(1,4),...reihe(30,12)]),'feld|D16');assert.equal(runter.massstab.art,'eigene Vorperiode');assert.equal(Math.round(runter.luecke),27);
 assert.equal(nimm(kz([...reihe(1,5),...reihe(30,0)]),'feld|D16').trend.status,'verbessert','Vorwert null ohne Division');
});
test('Zeitgrenzen: Tag 28 zählt, Tag 29 gehört zum Vorfenster, 56 Tage davor nicht mehr',()=>{
 const u=nimm(kz([einheit(27,1,10),einheit(28,1,11),einheit(55,1,12),einheit(56,1,13)]),'feld|D16');assert.deepEqual([u.aktuell.nenner,u.vorher.nenner],[10,23]);
});
test('Jede Übung liefert Zähler und Nenner, jede Empfehlung ist startbar',()=>{
 const F=['T20','S20','D20','S5','D16','S16','S1','DB','T19'];
 for(const mode of Object.keys(M.MODES)){
  let s=M.createSession(mode,{id:'m-'+mode,playerId:'ich',startedAt:vor(1,17),seed:3}),i=0;while(!M.evaluate(s).done)s={...s,events:[...s.events,{hit:F[(i++*7+3)%9]}]};
  const u=kz([M.completeSession(s,vor(1))]).uebungen[0];assert.ok(u.aktuell.nenner>0&&Number.isFinite(u.aktuell.wert),mode);if(u.einheit==='%')assert.ok(u.aktuell.zaehler<=u.aktuell.nenner,mode);
  assert.ok(M.MASS_BESCHREIBUNG[mode].zaehler);const neu=M.mitUmfang(u.start,42);M.createSession(neu.mode,{id:'x',playerId:'ich',startedAt:JETZT,options:neu.options});
 }
});
const planOpt=(x={})=>({...opt,programId:'p',weeks:4,days:[1,3,5],minutes:30,dynamisch:true,...x});
const erledige=(p,training,block,treffer,zeit)=>{ // Aufgabe mit der echten Trainings-Engine beenden und zuordnen
 let s=M.createSession(block.mode,{id:'t'+(++nr),playerId:'ich',startedAt:new Date(Date.parse(zeit)-6e5).toISOString(),options:block.options}),i=0;
 while(!M.evaluate(s).done){const r=M.evaluate(s);s={...s,events:[...s.events,{hit:i++%10<treffer*10?(typeof r.target==='number'&&r.rest==null?'S'+r.target:r.rest!=null?(r.rest%2===0&&r.rest<=40?'D'+r.rest/2:'S1'):String(r.target??'T20')):'S1'}]};}
 s=M.completeSession(s,zeit);return {p:M.linkProgramTraining(p,block.id,s),training:[...training,s]};
};
test('Pläne: alle Dauern startbar, beendbar und zuordenbar; 15 Minuten mit geteiltem Test',()=>{
 for(const minutes of [15,20,30,45,60])for(const weeks of [4,8,12]){
  const p=M.createProgram({training:[]},planOpt({minutes,weeks})),dev=p.sessions.filter(s=>s.phase==='development');
  assert.ok(dev.every(s=>s.blocks.reduce((n,b)=>n+b.estimatedMinutes,0)===minutes),minutes+' min');assert.equal(new Set(p.sessions.flatMap(s=>s.blocks.map(b=>b.id))).size,p.sessions.flatMap(s=>s.blocks).length);
  if(weeks===4){let x={p,training:[]};for(const b of [...p.sessions[0].blocks,...dev[0].blocks])x=erledige(x.p,x.training,b,.3,'2026-12-30T18:00:00.000Z');assert.equal(Object.keys(x.p.links).length,p.sessions[0].blocks.length+dev[0].blocks.length);}
 }
 const p=M.createProgram({training:[]},planOpt({minutes:15})),art=ph=>p.sessions.filter(s=>s.phase===ph).map(s=>s.blocks.map(b=>[b.mode,b.options]));
 assert.equal(art('baseline').length,2);assert.deepEqual(art('baseline'),art('retest'));assert.ok(p.sessions.filter(s=>s.phase!=='development').every(s=>s.blocks.length*6<=15));
 const r=M.programProgress(p,[],opt);assert.deepEqual(r.comparisons.map(c=>c.target),[null,'D20','D16']);
});
test('Szenario 5: Plan folgt der belegten Schwäche, Erledigtes und Angeheftetes bleibt, gleiches Ergebnis ändert nichts',()=>{
 const satz=(ziel,t,o={})=>[20,15,10,5].map(d=>einheit(d,t,30,{ziel,fehl:'S1',...o})),scoring=[21,16,11].map(d=>M.completeSession({...M.createSession('high-score',{id:'hs'+d,playerId:'ich',startedAt:vor(d,16),options:{rounds:10}}),events:Array.from({length:30},()=>({hit:'S20'}))},vor(d,17)));
 const ziele={'feld|D16':30,'feld|D20':30};let training=[...satz('D16',3),...satz('D20',12),...scoring];
 let p=M.createProgram({training},planOpt({ziele}));assert.equal(p.schwerpunkt.key,'feld|D16');assert.equal(p.schwerpunkt.art,'schwerpunkt');
 const haupt=x=>x.sessions.filter(s=>s.phase==='development').map(s=>s.blocks.find(b=>b.zweck==='haupt').options.target);assert.deepEqual([...new Set(haupt(p))],['D16']);
 const dev=p.sessions.filter(s=>s.phase==='development');p=M.hefteAn(p,dev[3].blocks.find(b=>b.zweck==='haupt').id);
 const tag=dev[0].day+'T18:00:00.000Z';({p,training}=erledige(p,training,dev[0].blocks.find(b=>b.zweck==='haupt'),.9,tag));
 // D16 wird stark, D20 bricht ein
 const spaeter=(d,ziel,t)=>{const zeit=new Date(Date.parse(tag)+d*864e5);const s=M.createSession('segment',{id:'n'+(++nr),playerId:'ich',startedAt:new Date(+zeit-3e5).toISOString(),options:{target:ziel,limit:60}});return M.completeSession({...s,events:Array.from({length:60},(_,i)=>({hit:i<t?ziel:'S1'}))},zeit.toISOString());};
 training=[...training,spaeter(1,'D16',50),spaeter(2,'D16',50),spaeter(1,'D20',3),spaeter(2,'D20',3),spaeter(3,'D20',3)];
 const spaet={playerId:'ich',asOf:new Date(Date.parse(tag)+3*864e5+36e5).toISOString(),ziele},vorher=structuredClone(p),r=M.aktualisierePlan(p,{training},spaet);
 assert.deepEqual(p,vorher,'Eingabe unverändert');assert.equal(r.geaendert,true);assert.equal(r.program.schwerpunkt.key,'feld|D20');assert.match(r.grund,/Vorher D16, jetzt D20/);assert.equal(r.program.revision,1);
 const neu=r.program.sessions.filter(s=>s.phase==='development');assert.deepEqual(neu[0],p.sessions.find(s=>s.day===dev[0].day),'begonnener Tag bleibt');
 assert.equal(neu[3].blocks.find(b=>b.fest).options.target,'D16','angeheftet bleibt');assert.equal(neu[5].blocks.find(b=>b.zweck==='haupt').options.target,'D20');
 assert.deepEqual(r.program.sessions.filter(s=>s.phase!=='development'),p.sessions.filter(s=>s.phase!=='development'));assert.deepEqual(r.program.links,p.links);
 const nochmal=M.aktualisierePlan(r.program,{training},{...spaet,asOf:new Date(Date.parse(spaet.asOf)+864e5).toISOString()});assert.equal(nochmal.geaendert,false);assert.equal(nochmal.program,r.program);
 // Widerspruch: eine einzelne gute Einheit kippt den Plan nicht
 const w=M.aktualisierePlan(r.program,{training:[...training,spaeter(3.01,'D20',30)]},spaet);assert.equal(w.program.schwerpunkt.key,'feld|D20');assert.notEqual(w.program.schwerpunkt.art,'schwerpunkt','wird erneut geprüft statt behauptet');
 M.programProgress(r.program,training,{asOf:spaet.asOf});
});
test('Szenario 6: andere Personen, Einwerfen und abgebrochene Übungen verändern nichts',()=>{
 const eigen=[einheit(9,4,20),einheit(6,4,20),einheit(3,4,20)],fremd=[einheit(2,20,20,{wer:'v'})],offen={...einheit(1,20,20),endedAt:undefined};delete offen.endedAt;
 const a=nimm(kz(eigen),'feld|D16');assert.deepEqual(nimm(kz([...eigen,...fremd,offen]),'feld|D16'),a);
 const warm=einheit(1,20,20,{id:'warm'});assert.deepEqual(nimm(kz([...eigen,warm],{ohne:['warm']}),'feld|D16'),a);
 assert.equal(M.datenbasis([...eigen,...fremd],{playerId:'ich'}),M.datenbasis(eigen,{playerId:'ich'}));
 const w=wuerfe(eigen[0],()=>({x:0,y:0}));w.forEach(x=>x.spieler='v');assert.equal(nimm(kz(eigen,{},w),'feld|D16').raum.status,'fehlt');
});
test('Szenario 7: Korrektur ändert die Datenbasis, Speichern und Laden nicht',()=>{
 const s=[einheit(9,4,20),einheit(6,4,20),einheit(3,4,20)],b=M.datenbasis(s,{playerId:'ich'});assert.equal(M.datenbasis(JSON.parse(JSON.stringify([...s].reverse())),{playerId:'ich'}),b);
 const k={...s[2],events:s[2].events.map((e,i)=>i===0?{hit:'D16'}:e)};assert.notEqual(M.datenbasis([s[0],s[1],k],{playerId:'ich'}),b);
 const p=M.createProgram({training:s},planOpt());assert.deepEqual(M.aktualisierePlan(JSON.parse(JSON.stringify(p)),{training:s},opt).program,JSON.parse(JSON.stringify(p)));
});
test('Tauschen, Verschieben, Pausieren: Grenzen und keine Stapelung',()=>{
 let p=M.createProgram({training:[]},planOpt());const dev=p.sessions.filter(s=>s.phase==='development'),b=dev[1].blocks.find(b=>b.zweck==='haupt');
 p=M.tausche(p,b.id,{mode:'bobs-27',options:{}},opt);const neu=p.sessions.find(s=>s.day===dev[1].day).blocks.find(x=>x.getauscht);assert.equal(neu.mode,'bobs-27');assert.equal(neu.fest,true);
 assert.throws(()=>M.tausche(p,p.sessions[0].blocks[0].id,{mode:'bobs-27',options:{}},opt),/Eingangs/);
 const frei=M.shiftDay(dev[2].day,1),v=M.verschiebe(p,dev[2].day,frei,opt);assert.ok(v.sessions.some(s=>s.day===frei&&s.verschobenVon===dev[2].day));
 assert.throws(()=>M.verschiebe(p,dev[2].day,dev[3].day,opt),/schon eine Einheit/);assert.throws(()=>M.verschiebe(p,p.sessions[0].day,M.shiftDay(dev[4].day,1),opt),/Eingangstest/);
 const pause=M.pausierePlan(p,{asOf:'2027-01-04T10:00:00Z'}),weiter=M.setzePlanFort(pause,{asOf:'2027-01-13T10:00:00Z'});
 assert.equal(M.aktualisierePlan(pause,{training:[einheit(1,3,30)]},opt).geaendert,false);assert.equal(weiter.pause,undefined);
 assert.deepEqual(weiter.sessions.filter(s=>s.day>='2027-01-13').map(s=>new Date(s.day).getUTCDay()).filter(d=>![1,3,5].includes(d)),[]);assert.equal(new Set(weiter.sessions.map(s=>s.day)).size,p.sessions.length);
 const f=M.programProgress(p,[],{asOf:'2027-01-20T10:00:00Z'}),n=M.naechsteAufgabe(f,'2027-01-20');assert.equal(n.phase,'baseline','offener Eingangstest zuerst');
 let x={p,training:[]};for(const q of p.sessions[0].blocks)x=erledige(x.p,x.training,q,.3,'2026-12-28T18:00:00.000Z');
 assert.equal(M.naechsteAufgabe(M.programProgress(x.p,x.training,{asOf:'2027-01-20T10:00:00Z'}),'2027-01-20').tag,'2027-01-20','verpasste Tage werden nicht gestapelt');
});
test('Nach zwei Wochen ohne klare Änderung wechselt die Aufgabe, nicht das Ziel',()=>{
 const ziele={'feld|D16':40,'feld|D20':1,'punkte|aufnahme':1};let training=[20,15,10,5].map(d=>einheit(d,3,30)),p=M.createProgram({training},planOpt({weeks:8,ziele}));
 const spaet=new Date(Date.parse(JETZT)+15*864e5).toISOString(),mehr=[3,8,13].map(d=>{const s=M.createSession('segment',{id:'v'+d,playerId:'ich',startedAt:vor(-d,17),options:{target:'D16',limit:30}});return M.completeSession({...s,events:Array.from({length:30},(_,i)=>({hit:i<3?'D16':'S16'}))},vor(-d));});
 const r=M.aktualisierePlan(p,{training:[...training,...mehr]},{playerId:'ich',asOf:spaet,ziele});assert.equal(r.program.schwerpunkt.key,'feld|D16');assert.equal(r.program.schwerpunkt.variante,true);assert.match(r.grund,/Zwei Wochen/);
 const h=r.program.sessions.filter(s=>s.phase==='development').at(-1).blocks;assert.deepEqual(h.find(b=>b.zweck==='haupt').options.min,32);assert.equal(h.find(b=>b.zweck==='kontrolle').options.target,'D16','Kontrolle bleibt gleich');
});
