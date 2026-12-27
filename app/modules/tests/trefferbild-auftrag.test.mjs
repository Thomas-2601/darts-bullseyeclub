// Trainingsaufträge aus dem Trefferbild. Alle Spieler und Würfe sind erzeugt, keine echten Daten. T01 bis T24 sind die vereinbarten Testprofile.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/index.mjs';
const JETZT='2026-12-27T18:00:00.000Z',C=M.targetCenterMm('D16'),ZIELE={'feld|D16':35};let nr=0;
const zeit=(tag,std=17)=>new Date(Date.parse(JETZT)+tag*864e5+(std-18)*36e5).toISOString();
// Gleichmäßig um (dx,dy) verteilte Würfe, Median des Abstands zur Mitte = r. tag 0 ist heute, -3 vor drei Tagen.
const einheit=(tag,{n=20,treffer=4,ziel='D16',dx=0,dy=0,r=8,kal='k1',wer='ich',pos=true,std=17,id='e'+(++nr)}={})=>{
 const start=zeit(tag,std),s=M.createSession('segment',{id,playerId:wer,startedAt:start,options:{target:ziel,limit:n}}),c=M.targetCenterMm(ziel);
 const hits=Array.from({length:n},(_,i)=>({hit:Math.floor((i+1)*treffer/n)>Math.floor(i*treffer/n)?ziel:'S16'})),session=M.completeSession({...s,events:hits},new Date(Date.parse(start)+n*1e4).toISOString());
 return {session,wuerfe:pos?hits.map((h,i)=>{const w=i*2.399963,a=r*Math.sqrt(2*(i+.5)/n);return {id:id+':'+i,t:session.endedAt,hit:h.hit,spieler:wer,art:'training',sitzung:id,ziel,pos:{x:c.x+dx+a*Math.cos(w),y:c.y+dy+a*Math.sin(w)},...(kal?{kal}:{})};}):[]};
};
const daten=l=>({training:l.map(x=>x.session),wuerfe:l.flatMap(x=>x.wuerfe)}),opt=(tag=0,x={})=>({playerId:'ich',asOf:new Date(Date.parse(JETZT)+tag*864e5).toISOString(),...x});
const kz=(l,tag=0,x={})=>M.uebungsKennzahlen(daten(l),{...opt(tag),ziele:ZIELE,...x}),bild=(l,tag=0,x={},key='feld|D16')=>M.trefferbild(kz(l,tag,x).uebungen.find(u=>u.key===key));
const schritt=(liste,l,tag=0,x={})=>{const k=kz(l,tag,x),{termine,spieler='ich',...rest}=x;return M.aktualisiereAuftraege(liste,daten(l),{...opt(tag),playerId:spieler,k:spieler==='ich'?k:M.uebungsKennzahlen(daten(l),{...opt(tag),playerId:spieler,ziele:ZIELE}),setups:rest.setups??[],termine:termine??[],id:'a'+(++nr),schwerpunkt:()=>M.empfehlungen(spieler==='ich'?k:M.uebungsKennzahlen(daten(l),{...opt(tag),playerId:spieler,ziele:ZIELE}))[0]??null});};
const vier=x=>[-12,-9,-6,-3].map(t=>einheit(t,{n:15,treffer:3,...x})),stand=(a,l,tag,x={})=>M.auftragStand(a,daten(l),{...opt(tag),...x});
const KEINE_TECHNIK=/Haltung|Stand und|Ellenbogen|Griff|Wurfwinkel|Armbeweg|Handgelenk|nervös|mental|Kopf|Psyche/i;

test('T01 und T02: Anfang ohne oder mit wenigen Einheiten bekommt eine Standortbestimmung und keinen Auftrag',()=>{
 assert.deepEqual(schritt([],[]).liste,[]);assert.equal(M.messaufgaben(kz([]))[0].art,'messung');
 const zwei=[einheit(-6),einheit(-3)],b=bild(zwei);assert.equal(b.art,'unzureichend');assert.match(b.text,/fehlt noch 1 weitere Trainingseinheit an einem anderen Tag/);assert.deepEqual(schritt([],zwei).liste,[]);
});
test('T03: viele Würfe ohne Positionen behalten die Trefferquote, aber kein räumliches Urteil',()=>{
 const l=vier({pos:false}),u=kz(l).uebungen[0];assert.equal(u.aktuell.wert,20);const b=M.trefferbild(u);assert.equal(b.art,'unzureichend');assert.match(b.text,/Trefferquote ist verfügbar\. Für eine räumliche Auswertung fehlen die Positionen/);
 assert.deepEqual(schritt([],l).liste,[]);assert.equal(M.empfehlungen(kz(l))[0].art,'schwerpunkt','das Programm bleibt nutzbar');
 const ohneKal=bild(vier({kal:null}));assert.equal(ohneKal.art,'unzureichend');assert.match(ohneKal.text,/keine Kalibrierung bekannt/);
});
test('T04 bis T07: enge Gruppe links, rechts, ober- und unterhalb führt zum Abstand der Gruppenmitte',()=>{
 for(const [x,wort] of [[{dx:-12},/links vom Ziel/],[{dx:12},/rechts vom Ziel/],[{dy:12},/oberhalb des Ziels/],[{dy:-12},/unterhalb des Ziels/]]){
  const l=vier(x),b=bild(l);assert.equal(b.art,'mitte',JSON.stringify(x));assert.match(b.text,wort);assert.match(b.text,/12 mm/);assert.match(b.text,/an 4 von 4 Trainingstagen/);
  const a=schritt([],l).neu;assert.equal(a.art,'mitte');assert.ok(Math.abs(a.ausgang.abstand-12)<1);assert.equal(M.auftragText(a).kennzahl,'Abstand der Gruppenmitte zum Ziel');
 }
});
test('T08: weite Verteilung führt zur Streuung um die eigene Gruppenmitte',()=>{
 const l=vier({r:32}),b=bild(l);assert.equal(b.art,'streuung');const a=schritt([],l).neu;assert.equal(a.art,'streuung');assert.ok(Math.abs(a.ausgang.radius-32)<3);assert.equal(M.auftragText(a).kennzahl,'Streuung um die eigene Gruppenmitte');
});
test('Zwei Spieler mit je 12 von 60 auf D16 und verschiedenem Trefferbild bekommen verschiedene Aufträge',()=>{
 const A=vier({dx:-10}),B=vier({r:34}),a=schritt([],A).neu,b=schritt([],B).neu;
 for(const x of [a,b]){assert.deepEqual([x.ausgang.zaehler,x.ausgang.nenner,x.ausgang.n,x.ausgang.tage],[12,60,60,4]);assert.match(M.auftragText(x).treffer,/12 von 60 Versuchen getroffen \(20 %\)/);assert.match(M.auftragText(x).aufgabe,/Wirf 30 Darts auf D16/);}
 assert.deepEqual([a.art,b.art],['mitte','streuung']);assert.notEqual(M.auftragText(a).aufgabe,M.auftragText(b).aufgabe);assert.notEqual(M.auftragText(a).kennzahl,M.auftragText(b).kennzahl);
});
test('Mehrere Muster: der größere belegte Anteil zählt, sonst folgt eine Zusatzmessung',()=>{
 assert.equal(bild(vier({dx:-40,r:30})).art,'mitte');assert.equal(bild(vier({dx:-7,r:34})).art,'streuung');
 const l=vier({dx:-24,r:32}),b=bild(l);assert.equal(b.art,'unentschieden');assert.match(b.text,/noch nicht sicher/);assert.deepEqual(schritt([],l).liste,[]);assert.match(M.ZUSATZMESSUNG,/drei Tagen je 30 Darts/);
 const gut=bild(vier({r:5}));assert.equal(gut.art,'gut');
});
test('T09: widersprüchliche Tage ergeben keinen Auftrag',()=>{
 const l=[[-12,-15],[-9,15],[-6,-15],[-3,15]].map(([t,dx])=>einheit(t,{n:15,treffer:3,dx})),b=bild(l);assert.equal(b.art,'widerspruch');assert.match(b.text,/nicht erkennbar/);assert.deepEqual(schritt([],l).liste,[]);
 assert.equal(bild([[-12,6],[-9,40],[-6,6],[-3,40]].map(([t,r])=>einheit(t,{n:15,treffer:3,r}))).art,'widerspruch');
});
test('29 Positionen reichen nicht, die 30. zählt; eine einzelne Aufnahme ist keine Einheit',()=>{
 const p=n=>[einheit(-9,{n:10,treffer:2,dx:-12}),einheit(-6,{n:10,treffer:2,dx:-12}),einheit(-3,{n,treffer:2,dx:-12})];
 const b=bild(p(9));assert.equal(b.art,'unzureichend');assert.match(b.text,/fehlt noch 1 verwertbarer Wurf/);assert.equal(bild(p(10)).art,'mitte');
 const c=bild([einheit(-9,{n:14,treffer:3,dx:-12}),einheit(-6,{n:8,treffer:1,dx:-12}),einheit(-3,{n:14,treffer:3,dx:-12})]);assert.deepEqual(c.fehlt,{positionen:2,einheiten:1});assert.match(c.text,/fehlen noch 2 verwertbare Würfe/);
});
test('T23: genug Würfe an nur einem Tag beweisen keine wiederkehrende Schwäche',()=>{
 for(const l of [[einheit(-3,{n:90,treffer:12,dx:-14})],[14,15,16,17].map(std=>einheit(-3,{n:20,treffer:3,dx:-14,std}))]){const b=bild(l);assert.equal(b.art,'unzureichend');assert.equal(b.fehlt.einheiten,2);assert.deepEqual(schritt([],l).liste,[]);}
});
test('Ein ungewöhnlicher Ausreißer erzeugt keinen Schwerpunkt',()=>{
 const l=vier({r:6});l[3].wuerfe.slice(0,3).forEach(w=>{w.pos={x:C.x-120,y:C.y+80};});assert.equal(bild(l).art,'gut');
});
test('T15: Kalibrierungswechsel wird gezeigt und nie stillschweigend gemischt',()=>{
 const l=[einheit(-12,{dx:-12}),einheit(-9,{dx:-12}),einheit(-6,{dx:-12,kal:'k2'}),einheit(-3,{dx:-12,kal:'k2'})],b=bild(l);assert.equal(b.art,'unzureichend');assert.equal(b.fehlt.positionen,0);assert.match(b.text,/Messbedingungen haben sich verändert \(andere Kalibrierung\)\. 40 frühere/);assert.deepEqual(schritt([],l).liste,[]);
 const alt=vier({dx:-12}),a=schritt([],alt).neu,neu=[...alt,einheit(1,{dx:0,kal:'k2'})],s=stand(a,neu,1);assert.equal(s.aktuell,null);assert.equal(s.status,'unvergleichbar');assert.match(s.text,/Kalibrierung/);
 const r=schritt([a],neu,1);assert.equal(r.beendet.status,'beendet');assert.equal(r.beendet.ergebnis.vergleich.abstand.jetzt,null);assert.equal(r.neu,null);
});
test('T16: anderes Dart-Setup gilt als geänderte Messbedingung',()=>{
 const setups=[{at:zeit(-40),id:'alt'},{at:zeit(-7),id:'neu'}],l=vier({dx:-12}),b=bild(l,0,{setups});assert.equal(b.art,'unzureichend');assert.match(b.text,/anderes Dart-Setup/);
 assert.equal(bild(l,0,{setups:[{at:zeit(-7),id:'neu'}]}).art,'mitte','erste Angabe ist kein Wechsel');
 const eins=[{at:zeit(-40),id:'alt'}],a=schritt([],l,0,{setups:eins}).neu;assert.equal(a.setup,'alt');
 const s=stand(a,[...l,einheit(2)],2,{setups:[...eins,{at:zeit(1),id:'neu'}]});assert.equal(s.status,'unvergleichbar');assert.match(s.text,/Dart-Setup/);
});
// Verlauf: fünf Tage vorher, fünf Tage nachher, Kontrolle nach zwei Wochen
const vorher=x=>[-15,-12,-9,-6,-3].map(t=>einheit(t,{n:20,treffer:4,dx:-12,r:9,...x})),nachher=x=>[2,5,8,11,14].map(t=>einheit(t,{n:20,treffer:4,dx:-12,r:9,...x})),lauf=(v,n,tag=15)=>{const a=schritt([],v).neu,alle=[...v,...n];return {a,alle,s:stand(a,alle,tag),r:schritt([a],alle,tag)};};
test('T10 und T11: Quote verändert sich, die entscheidende Kennzahl bleibt der Maßstab',()=>{
 const hoch=lauf(vorher(),nachher({treffer:7}));assert.equal(hoch.s.vergleich.quote.status,'verbessert');assert.equal(hoch.s.vergleich.abstand.status,'unklar');assert.match(hoch.s.text,/von 20 % auf 35 % gestiegen/);assert.match(hoch.s.text,/Eine verlässliche Veränderung ist momentan nicht erkennbar/);assert.equal(hoch.r.beendet.ergebnis.urteil,'unklar');
 const tief=lauf(vorher(),nachher({treffer:1}));assert.equal(tief.s.vergleich.quote.status,'verschlechtert');assert.match(tief.s.text,/gefallen/);
});
test('T12: nähere Gruppenmitte und engere Gruppe werden erst mit genug Einheiten als Verbesserung bezeichnet',()=>{
 const x=lauf(vorher(),nachher({dx:-4,treffer:7}));assert.equal(x.s.status,'fertig');assert.equal(x.s.vergleich.abstand.status,'verbessert');assert.match(x.s.text,/Verbesserung bei „Abstand der Gruppenmitte zum Ziel“ ist über 5 Trainingstage belegt/);
 // Der nächste Auftrag beschreibt den Stand seit dem letzten: Eine korrigierte Lage taucht nicht wieder als Befund auf, eine gebliebene schon.
 assert.equal(x.r.neu,null);const bleibt=lauf(vorher(),nachher({dx:-9}));assert.equal(bleibt.r.beendet?.status,'fertig');assert.equal(bleibt.r.neu.art,'mitte');assert.ok(bleibt.r.neu.ausgang.einheiten.every(id=>!bleibt.a.ausgang.einheiten.includes(id)));assert.ok(Math.abs(bleibt.r.neu.ausgang.abstand-9)<1.5);
 const y=lauf(vorher({dx:0,r:34}),nachher({dx:0,r:22}));assert.equal(y.a.art,'streuung');assert.equal(y.r.beendet.ergebnis.urteil,'verbessert');
 const eine=stand(x.a,[...vorher(),einheit(2,{dx:-2,treffer:12})],2);assert.equal(eine.status,'laeuft');assert.notEqual(eine.vergleich.abstand.status,'verbessert');assert.match(eine.text,/Zwischenstand/);assert.doesNotMatch(eine.text,/Verbesserung/);
});
test('T13: bessere Quote bei schlechterer Streuung wird als Widerspruch genannt; Beispiel 20 auf 25 %, 6 auf 4 mm, 18 auf 19 mm',()=>{
 const v=[-12,-9,-6,-3].map(t=>einheit(t,{n:20,treffer:4,dx:-6,r:14})),a={...schritt([],v).neu??M.erstelleAuftrag(kz(v).uebungen[0],{...bild(v),art:'mitte'},{id:'b',playerId:'ich',asOf:JETZT})};
 const n=[2,5,8].map(t=>einheit(t,{n:20,treffer:5,dx:-4,r:15})),s=stand(a,[...v,...n],15);
 assert.match(s.text,/Gruppenmitte liegt 2 mm näher am Ziel/);assert.match(s.text,/von 20 % auf 25 % gestiegen/);assert.match(s.text,/Streuung ist um [\d,]+ mm größer geworden/);assert.match(s.text,/entwickeln sich unterschiedlich/);assert.match(s.text,/reichen die Einheiten noch nicht/);assert.doesNotMatch(s.text,/Verbesserung bei/);
});
test('T14: unveränderte Werte bringen keinen erfundenen Fortschritt, nach zwei Kontrollen wechselt die Übung',()=>{
 const x=lauf(vorher(),nachher());assert.equal(x.r.beendet.ergebnis.urteil,'unklar');assert.equal(x.r.neu.folge,1);assert.equal(x.r.neu.variante,undefined);assert.equal(x.r.liste.length,2);
 const mehr=[17,20,23,26,29].map(t=>einheit(t,{n:20,treffer:4,dx:-12,r:9})),r=schritt(x.r.liste,[...x.alle,...mehr],30);assert.equal(r.beendet.ergebnis.urteil,'unklar');assert.equal(r.neu.folge,2);assert.equal(r.neu.variante,true);
 const p=M.createProgram({training:daten(x.alle).training},{...opt(15),programId:'p',weeks:8,days:[1,3,5],minutes:30,dynamisch:true,ziele:ZIELE});
 const q=M.aktualisierePlan(p,{...daten([...x.alle,...mehr]),programme:[p]},{...opt(30),ziele:ZIELE,auftrag:r.neu});assert.equal(q.program.schwerpunkt.variante,true);assert.match(q.grund,/Mehrere Kontrollen ohne belegten Fortschritt bei D16: andere Aufgabe/);
});
test('T17 und T18: mehrere Schwächen in begründeter Reihenfolge, angeheftete, laufende und erledigte Aufgaben bleiben',()=>{
 const ziele={'feld|D16':35,'feld|D20':35},l=[...vier({dx:-12}),...[-13,-10,-7,-4].map(t=>einheit(t,{n:15,treffer:4,ziel:'D20',dx:12}))],k=M.uebungsKennzahlen(daten(l),{...opt(),ziele}),emp=M.empfehlungen(k);
 assert.deepEqual(emp.map(e=>[e.key,e.art]),[['feld|D16','schwerpunkt'],['feld|D20','schwerpunkt']]);assert.ok(emp[0].prioritaet>emp[1].prioritaet);
 const r=M.aktualisiereAuftraege([],daten(l),{...opt(),k,id:'z',schwerpunkt:()=>emp[0]});assert.equal(r.neu.key,'feld|D16');assert.equal(r.liste.filter(a=>a.status==='offen').length,1);
 let p=M.createProgram({training:daten(l).training},{...opt(),programId:'p',weeks:4,days:[1,2,3,4,5,6,7],minutes:30,dynamisch:true,ziele});const dev=p.sessions.filter(s=>s.phase==='development'),fest=dev[3].blocks.find(b=>b.zweck==='haupt').id;p=M.hefteAn(p,fest);
 const aktiv=dev[0].blocks[0].id,l2=[...l,...[0,.01,.02].map(t=>einheit(t,{n:60,treffer:3,ziel:'D20',std:12}))],auftrag={...r.neu,id:'d20',key:'feld|D20',titel:'D20',ziel:'D20'};
 const q=M.aktualisierePlan(p,{...daten(l2),programme:[p]},{...opt(),ziele,activeBlockId:aktiv,auftrag}).program;
 assert.equal(q.schwerpunkt.key,'feld|D20');assert.deepEqual(q.sessions.find(s=>s.day===dev[0].day),dev[0],'laufender Tag bleibt');assert.equal(q.sessions.find(s=>s.day===dev[3].day).blocks.find(b=>b.id===fest).options.target,'D16');assert.equal(q.sessions.find(s=>s.day===dev[5].day).blocks.find(b=>b.zweck==='haupt').options.target,'D20');
 assert.match(q.replanHistory.at(-1).grund,/Vorher D16, jetzt D20.*persönlicher Auftrag/);
});
test('T19: ein älteres Programm ohne Aufträge bleibt unverändert nutzbar',()=>{
 const l=vier({dx:-12}),p=M.createProgram({training:daten(l).training},{...opt(),programId:'alt',weeks:4,days:[1,3,5],minutes:30}),kopie=structuredClone(p);
 assert.equal(M.aktualisierePlan(p,daten(l),opt()).program,p);assert.deepEqual(p,kopie);assert.ok(schritt([],l).neu);M.pruefeAuftraege(undefined);
});
test('T20: zwei Profile am selben Board bleiben getrennt',()=>{
 const ich=vier({dx:-12}),du=vier({r:34,wer:'du'}),l=[...ich,...du],a=schritt([],l).neu,b=schritt([],l,0,{spieler:'du'}).neu;assert.equal(a.art,'mitte');assert.equal(b.art,'streuung');assert.equal(b.playerId,'du');
 assert.deepEqual(a.ausgang.einheiten,ich.map(x=>x.session.id));const r=schritt([a,b],[...l,einheit(1,{wer:'du',dx:30})],1);assert.equal(r.liste.length,1);assert.equal(stand(a,[...l,einheit(1,{wer:'du'})],1).aktuell,null);
 assert.throws(()=>M.pruefeAuftraege({ich:[b]}),/Ungültig/);M.pruefeAuftraege({ich:[a],du:[b]});
});
test('T21: korrigierte und zurückgenommene Würfe ändern Startwert und Stand',()=>{
 const l=vier({dx:-12}),a=schritt([],l).neu,k=structuredClone(l);k[0].wuerfe.slice(0,6).forEach(w=>{w.pos=null;w.rev=1;});k[1].wuerfe[0].zurueck=true;k[0].session.events[0]={hit:'D16'};
 const s=stand(a,k,1);assert.equal(s.korrigiert,true);assert.equal(s.ausgang.n,53);assert.notEqual(s.ausgang.zaehler,a.ausgang.zaehler);const r=schritt([a],k,1);assert.equal(r.liste[0].ausgang.n,53);assert.equal(r.liste[0].id,a.id);assert.equal(stand(a,l,1).korrigiert,false);
});
test('T22 und T24: Unterbrechung und lange Pause vergleichen nicht mit veralteten Werten',()=>{
 const l=vier({dx:-12}),a=schritt([],l).neu;assert.equal(stand(a,l,20).status,'wartet');const s=stand(a,l,100);assert.equal(s.status,'veraltet');assert.match(s.text,/neue Standortbestimmung/);
 const r=schritt([a],[...l,einheit(100,{dx:-2})],100);assert.equal(r.beendet.status,'beendet');assert.equal(r.neu,null);
 const p=M.pausierePlan(M.createProgram({training:daten(l).training},{...opt(),programId:'p',weeks:4,days:[1,3,5],minutes:30,dynamisch:true}),opt());assert.equal(M.aktualisierePlan(p,daten(l),{...opt(1),auftrag:a}).geaendert,false);
});
test('Auftrag übersteht Speichern und Laden, das Ergebnis nennt Start- und aktuellen Wert derselben Kennzahl',()=>{
 const l=vorher(),a=JSON.parse(JSON.stringify(schritt([],l,0,{termine:[M.shiftDay('2026-12-27',9),M.shiftDay('2026-12-27',16)]}).neu));assert.equal(a.kontrolle,'2027-01-12','Kontrolle am nächsten Trainingstag nach zwei Wochen');
 const s=stand(a,[...l,...nachher({dx:-5})],17);assert.equal(s.vergleich.abstand.vorher,a.ausgang.abstand);assert.ok(Math.abs(s.vergleich.abstand.jetzt-5)<1);assert.equal(s.einheiten,5);
 const e=M.beendeAuftrag([a],a.id,opt(1));assert.equal(e[0].status,'abgelehnt');assert.equal(schritt(e,l,2).neu,null,'nach dem Beenden nicht sofort derselbe Auftrag');assert.ok(schritt(e,[...l,...nachher()],16).neu);
});
test('Unbekanntes Ziel wird nicht erfunden, Ergebnis ist reihenfolgeunabhängig und Eingaben bleiben unverändert',()=>{
 const l=vier({dx:-12}),ohne=structuredClone(l);ohne.forEach(e=>e.wuerfe.forEach(w=>{delete w.ziel;}));assert.equal(bild(ohne).art,'unzureichend');
 const hs=M.completeSession({...M.createSession('high-score',{id:'hs',playerId:'ich',startedAt:zeit(-1),options:{rounds:10}}),events:Array(30).fill({hit:'S20'})},zeit(-1,18)),u=M.uebungsKennzahlen({training:[hs],wuerfe:[]},opt()).uebungen[0];assert.equal(M.trefferbild(u).art,'ohne-ziel');
 const vorherKopie=JSON.stringify(l),um=[...l].reverse();assert.deepEqual(bild(um),bild(l));assert.equal(JSON.stringify(l),vorherKopie);
});
test('Alle Texte beschreiben nur, wo Darts landen',()=>{
 const x=lauf(vorher(),nachher({dx:-4,treffer:7})),t=JSON.stringify([bild(vier({dx:-12})),bild(vier({r:34})),M.auftragText(x.a),x.s.text,x.r,M.ZUSATZMESSUNG]);assert.doesNotMatch(t,KEINE_TECHNIK);assert.doesNotMatch(t,/—/);
 const miss=M.analyzeMisses({legs:[],playerId:'ich',minAttempts:1,trainings:['S8','S7','S16','MISS','S3'].map((hit,i)=>({...einheit(-2-i,{n:30,treffer:0}).session,events:Array(30).fill({hit})}))});assert.doesNotMatch(JSON.stringify(miss.suggestions),KEINE_TECHNIK);
});
