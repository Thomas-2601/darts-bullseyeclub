// Seitenleiste: fünf Bereiche. Je Bereich steht das Wichtigste immer da, der Rest klappt auf.
// Aufbau je Eintrag: [Bezeichnung, Seiten, Kennung, Anzahl immer sichtbarer Seiten]
export const groups=[
 ['Start',['home'],'start',1],
 ['Spielen',['play','sparring','cups','wm','club'],'spielen',2],
 ['Training',['training','program','checkout','recovery','exam','know'],'training',2],
 ['Auswertung',['level','stats','camera','career','development','equipment'],'auswertung',2],
 ['System',['players','settings','live','connections','kamera','testlauf','help','handbuch'],'system',2]
];
// Namen aller Seiten
export const pages={home:'Übersicht',play:'Spielen',live:'Live-Würfe',sparring:'Sparringscenter',wm:'WM-Challenge',training:'Training',know:'Nice to know',stats:'Statistik',career:'Karriere',checkout:'Checkout',recovery:'Checkout-Trainer PRO',settings:'Einstellungen',players:'Spieler',connections:'Autodarts & Kamera verbinden',camera:'Trefferbild',level:'Leistungscenter',lab:'Messdaten importieren',lablong:'Trefferbild über Wochen',program:'Trainingsprogramm',club:'Freunde-Rangliste',development:'Entwicklungsplan',equipment:'Dart-Setups',cups:'Turniere',exam:'Checkout-Prüfung',kameratest:'Kameratest',testlauf:'Testdurchlauf',praxistest:'Praxistest',help:'Hilfe & Version',handbuch:'Handbuch',more:'Mehr',kamera:'Kameras einrichten'};
// Seiten ohne eigenen Menüeintrag gehören trotzdem zu einem Bereich
const NEBEN={active:'play',praxistest:'testlauf',kameratest:'connections',lab:'camera',lablong:'camera'};
export const UNTEN=['home','play','training','stats','more'];
export const menuePlatz=page=>{const p=groups.some(g=>g[1].includes(page))?page:NEBEN[page]??null,g=groups.find(g=>g[1].includes(p));return {seite:p,gruppe:g?.[2]??null,versteckt:!!g&&g[1].indexOf(p)>=g[3]};};
/** offen: gespeicherte Auswahl je Bereich ({training:true}); ohne Auswahl ist der Bereich der aktuellen Seite offen. */
export const gruppeOffen=(id,page,offen={})=>offen[id]??menuePlatz(page).gruppe===id;
export function menueHtml({page,offen={},pages,icon,esc,laufend=''}){
 const ziel=menuePlatz(page).seite,eintrag=(p,versteckt)=>'<button data-nav="'+p+'" class="'+(UNTEN.includes(p)?'nav-primary':'nav-secondary')+(p===ziel?' selected':'')+(versteckt?' nav-zu':'')+'"'+(p===page?' aria-current="page"':'')+'><span class="nav-icon" aria-hidden="true">'+icon(p)+'</span><span>'+esc(pages[p])+'</span></button>';
 return groups.map(([label,keys,id,direkt])=>{
  const auf=gruppeOffen(id,page,offen),mehr=keys.length>direkt;
  return '<div class="nav-group" role="group" aria-label="'+esc(label)+'">'+(mehr?'<button class="nav-heading" data-action="menue:'+id+'" aria-expanded="'+auf+'" aria-controls="nav-'+id+'" title="'+(auf?'Weniger anzeigen':'Alle Ziele anzeigen')+'"><span>'+esc(label)+'</span><span class="nav-pfeil" aria-hidden="true">›</span></button>':'<span class="nav-heading">'+esc(label)+'</span>')+
   (id==='start'&&laufend?'<button data-nav="active" class="nav-secondary nav-laufend'+(page==='active'?' selected':'')+'"'+(page==='active'?' aria-current="page"':'')+'><span class="nav-icon" aria-hidden="true">'+icon('active')+'</span><span>'+esc(laufend)+'</span></button>':'')+
   '<div id="nav-'+id+'" class="nav-liste">'+keys.map((p,i)=>eintrag(p,i>=direkt&&!auf)).join('')+'</div></div>';
 }).join('')+'<button data-nav="more" class="nav-primary '+(!UNTEN.includes(ziel)&&page!=='active'||page==='more'?'selected':'')+'"><span class="nav-icon" aria-hidden="true">•••</span>Mehr</button>';
}
// Schnellzugriff auf der Startseite: eigene Auswahl je Profil
export const SCHNELL_STANDARD=['sparring','checkout','camera','club'];
export const schnellwahl=(liste,pages)=>[...new Set(Array.isArray(liste)?liste:SCHNELL_STANDARD)].filter(p=>Object.hasOwn(pages,p)&&groups.some(g=>g[1].includes(p))&&p!=='home').slice(0,8);
export const descriptions={handbuch:'Bedienung, Autodarts und Sicherung mit Bildern',live:'Jeder Wurf von Autodarts groß auf dem Monitor, mit Feld und Trefferkarte',testlauf:'Geführter Test nach dem Kalibrieren: Zielfeld nennen, 3 Darts werfen, Erkennung prüfen und Versatz lernen',kamera:'Assistent: Board wählen, Kameras automatisch einrichten und kalibrieren',connections:'Autodarts anbinden, Kamerastatus und Eingabequelle',players:'Profile, Namen und Freunde',play:'X01, Computer, Freunde und Spielvarianten',sparring:'Gegner auf deinem Niveau',wm:'Gegen die Sieger der aktuellen WM spielen',training:'Übungen, Warm-up und Tagestraining',checkout:'Rechner mit Fehlwurfwegen',recovery:'Finishwege trainieren',know:'Begriffe, Spitznamen und Fakten',exam:'Checkout-Prüfungen',stats:'Average, Checkout und Spielhistorie',level:'Leistungsentwicklung',career:'Virtuelle Liga und Pokale',camera:'Alle Autodarts-Würfe mit Anzahl und Trefferbild',lab:'Messungen den Würfen zuordnen und auswerten',lablong:'Wie sich dein Trefferbild über Wochen verändert',program:'Persönlicher Trainingsplan',club:'Freunde und Rangliste',development:'Ziele und Fortschritt',equipment:'Material und Setups',cups:'Turniere',settings:'Autodarts, Darstellung und Sicherungen',help:'Anleitung und Versionsstand'};
