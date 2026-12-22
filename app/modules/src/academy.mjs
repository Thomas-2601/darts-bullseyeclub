import {field,canFinish,outAllowed} from './darts.mjs';
import {calendarDay,shiftDay} from './player-history.mjs';
import {EXTENDED_LESSONS,extraQuestions} from './academy-extended.mjs';
const catalog=[
  {id:'board',title:'Dartboard & Punkte',text:'Ein Single zählt die Feldzahl, ein Double das Doppelte und ein Triple das Dreifache. SB zählt 25, DB zählt 50.',practice:'segment'},
  {id:'x01',title:'X01 verstehen',text:'Bei X01 werden gutgeschriebene Punkte vom Rest abgezogen. Bei Double-Out muss der letzte Dart ein Doppel sein. Ein Bust verwirft die Punkte der ganzen Aufnahme.',practice:'high-score'},
  {id:'doubles',title:'Doppel sicher treffen',text:'Trainiere bevorzugte Doppel gemeinsam mit sinnvollen Alternativen. Bei einer geraden Restzahl bis 40 ist ein direktes Doppel möglich.',practice:'double-clock'},
  {id:'counting',title:'Restpunkte rechnen',text:'Addiere Trefferwerte und ziehe die Summe vom aktuellen Rest ab. Rechne nach jedem einzelnen Dart neu.',practice:'segment'},
  {id:'finish',title:'Checkout mit 1–3 Darts',text:'Ein Checkout ist nur dann gültig, wenn der Rest genau null wird und das letzte Feld zur Out-Regel passt. Ein mathematisch gültiger Weg kann mehrere Alternativen haben.',practice:'checkout-random'},
  {id:'setup',title:'Setup und Bogey Numbers',text:'Wenn kein Finish möglich ist, plane einen sinnvollen Rest für kommende Darts. Nicht jeder Rest bis 170 kann mit drei Darts per Double-Out beendet werden.',practice:'checkout-121'},
  {id:'pressure',title:'Konstanz unter Druck',text:'Nutze einen festen Ablauf vor dem Wurf. Bei einem Fehlwurf neu rechnen und den nächsten Dart einzeln betrachten.',practice:'matchdart'},
  {id:'analytics',title:'Statistik richtig lesen',text:'Average bedeutet gutgeschriebene Punkte pro drei tatsächlichen Darts. Eine Zieltrefferquote benötigt die bekannten Zielversuche. Fehlende Daten sind nicht dasselbe wie null Treffer.',practice:'segment'}
];
export const LESSONS=Object.freeze(catalog.map(Object.freeze));
export const ACADEMY_LESSONS=Object.freeze([...LESSONS,...EXTENDED_LESSONS]);
const question=(id,lesson,prompt,options,correct,explanation)=>({id,lesson,prompt,kind:'choice',options:options.map((text,i)=>({id:String(i),text})),correct:String(correct),explanation});
const staticQuestions=[
  question('board-t20','board','Wie viele Punkte zählt T20?',['20','40','60','80'],2,'Triple 20 = 3 × 20 = 60.'),
  question('board-bull','board','Wie viele Punkte zählt DB?',['25','50','75','100'],1,'DB (inneres Bull) zählt 50.'),
  question('x01-bust','x01','Rest 40, Double-Out, Treffer S20 und S20. Was geschieht?',['Finish','Rest 20','Bust, Rest 40','Rest 0 ohne Finish'],2,'Ohne letztes Doppel ist das ein Bust. Die ganze Aufnahme verfällt.'),
  question('x01-one','x01','Welcher Rest ist im Double-Out unzulässig?',['2','4','1','50'],2,'Rest 1 kann nicht mit einem Doppel beendet werden.'),
  question('doubles-32','doubles','Welches Doppel ergibt 32 Punkte?',['D12','D16','D18','D20'],1,'2 × 16 = 32.'),
  question('doubles-50','doubles','Welches einzelne Feld beendet Rest 50 bei Double-Out?',['SB','T16','D20','DB'],3,'Nur DB ergibt als Doppel 50.'),
  question('counting-501','counting','501 Rest, du wirfst T20, S20, S5. Neuer Rest?',['416','421','426','441'],0,'60 + 20 + 5 = 85; 501 − 85 = 416.'),
  question('counting-100','counting','100 Rest, Treffer S20 und S19. Neuer Rest?',['60','61','62','81'],1,'100 − 20 − 19 = 61.'),
  question('finish-170','finish','Ist Rest 170 mit drei Darts bei Double-Out möglich?',['Ja','Nein'],0,'T20, T20 und DB ergeben 170.'),
  question('setup-169','setup','Ist Rest 169 mit drei Darts bei Double-Out möglich?',['Ja','Nein'],1,'169 ist nicht in höchstens drei Darts per Double-Out erreichbar.'),
  question('pressure-reset','pressure','Was ist nach einem Fehlwurf am sinnvollsten?',['Den ursprünglichen Plan immer fortsetzen','Rest und verbleibende Darts neu prüfen','Den nächsten Dart sofort ohne Ziel werfen'],1,'Der Rest hat sich verändert oder die Zahl der Darts ist geringer.'),
  question('pressure-pace','pressure','Welcher Trainingsvergleich ist aussagekräftiger?',['Gleiche Aufgabe über mehrere Einheiten','Nur der beste einzelne Dart','Verschiedene Regeln ohne Kennzeichnung'],0,'Gleiche Aufgaben machen Ergebnisse vergleichbarer.'),
  question('analytics-avg','analytics','501 Punkte in 15 Darts: Wie hoch ist der 3-Dart-Average?',['100,20','33,40','501','167'],0,'501 × 3 / 15 = 100,20.'),
  question('analytics-unknown','analytics','Keine Daten zum anvisierten Doppel: Was zeigt die App?',['0 %','100 %','Nicht verfügbar'],2,'Unbekannte Versuche sind keine Fehlwürfe.')
];
const extraStatic=extraQuestions.map(q=>question(q.id,q.lesson,q.prompt,q.options,q.correct,q.explanation));
const bank=new Map([...staticQuestions,...extraStatic].map(q=>[q.id,q]));
for(let rest=2;rest<=170;rest++){
  for(let darts=1;darts<=3;darts++){
    const id='finish-'+rest+'-'+darts;
    if(canFinish(rest,darts,'double'))bank.set(id,{id,lesson:'finish',kind:'route',prompt:`Rest ${rest}: Gib einen gültigen Double-Out-Weg mit höchstens ${darts} Dart(s) an.`,rest,darts,rule:'double'});
    const qid='possible-'+rest+'-'+darts;
    bank.set(qid,question(qid,'setup',`Ist Rest ${rest} mit höchstens ${darts} Dart(s) bei Double-Out finishbar?`,['Ja','Nein'],canFinish(rest,darts,'double')?0:1,canFinish(rest,darts,'double')?'Ein mathematisch gültiger Weg existiert.':'Kein mathematisch gültiger Weg existiert für diese Dartanzahl.'));
  }
}
// Generated counting variants use exact arithmetic and stable IDs; curated questions remain separate.
for(let rest=80;rest<=200;rest+=5)for(const hit of ['T20','T19','D20','S20']){
 const next=rest-field(hit).points,choices=[next+5,next,next-5];if(next<5)continue;
 bank.set('calc-'+rest+'-'+hit,question('calc-'+rest+'-'+hit,'setup-fine',`Rest ${rest}, Treffer ${hit}: neuer Rest?`,choices.map(String),1,`${rest} − ${field(hit).points} = ${next}.`));
}
function lookup(id){const q=bank.get(id);if(!q)throw new RangeError('Unknown question');return q;}
export function questions({lesson,kind,scope='core'}={}){
  if(!['core','all'].includes(scope))throw new RangeError('scope');
  if(lesson!=null&&!ACADEMY_LESSONS.some(x=>x.id===lesson))throw new RangeError('Unknown lesson');
  // Do not expose correct answer in public view.
  return [...bank.values()].filter(q=>(lesson==null?(scope==='all'||LESSONS.some(l=>l.id===q.lesson)):q.lesson===lesson)&&(kind==null||q.kind===kind)).map(({correct,explanation,...q})=>structuredClone(q));
}
export function checkAnswer(questionId,answer){
  const q=lookup(questionId);
  if(q.kind==='choice'){
    if(typeof answer!=='string'||!q.options.some(o=>o.id===answer))throw new RangeError('Unknown choice');
    return {correct:answer===q.correct,explanation:q.explanation,correctChoice:q.correct};
  }
  if(!Array.isArray(answer)||answer.length<1||answer.length>q.darts)return {correct:false,explanation:'Zulässige Dartanzahl beachten.'};
  let rest=q.rest;
  for(let i=0;i<answer.length;i++){
    let d;try{d=field(answer[i]);}catch{return {correct:false,explanation:'Unbekanntes Dartfeld.'};}
    if(d.points<=0)return {correct:false,explanation:'Ein Finishweg enthält keine Fehlwürfe.'};
    rest-=d.points;
    const final=i===answer.length-1;
    if(rest<0||rest===1||rest===0&&(!final||!outAllowed(d.field,q.rule)))return {correct:false,explanation:'Bust oder ungültiger Abschluss.'};
  }
  return {correct:rest===0,explanation:rest===0?'Gültiger Checkout. Alternative Wege werden ebenfalls akzeptiert.':`Rest ${rest} ist noch offen.`};
}
export function recordAnswer({id,playerId,questionId,answer,answeredAt}){
  if(typeof id!=='string'||!id||typeof playerId!=='string'||!playerId||!Number.isFinite(Date.parse(answeredAt)))throw new TypeError('Invalid answer identity');
  if(lookup(questionId).kind==='route'&&(!Array.isArray(answer)||answer.length<1||answer.length>3||answer.some(x=>typeof x!=='string'||x.length>8)))throw new TypeError('Expected 1–3 field labels');
  const result=checkAnswer(questionId,answer);
  return {schemaVersion:1,id,playerId,questionId,answer:structuredClone(answer),answeredAt,correct:result.correct};
}
export function appendAcademyAnswer(db,entry){
  if(!db||typeof db!=='object'||Array.isArray(db))throw new TypeError('Invalid db');
  const clean=recordAnswer(entry),existing=db.academyAnswersV1??[];
  if(!Array.isArray(existing))throw new TypeError('Invalid academy history');
  const old=existing.find(r=>r.id===clean.id);
  if(old){if(JSON.stringify(recordAnswer(old))!==JSON.stringify(clean))throw new Error('Conflicting answer ID');return db;}
  return {...db,academyAnswersV1:[...existing,clean]};
}
export function academyProgress(records,{playerId,asOf,timeZone='Europe/Berlin',scope='core'}){
  if(typeof playerId!=='string'||!playerId||!Number.isFinite(Date.parse(asOf)))throw new TypeError('playerId/asOf required');
  const today=calendarDay(asOf,timeZone),seen=new Set(),answers=[];
  for(const a of records){
    if(a?.playerId!==playerId)continue;
    const e=recordAnswer(a);
    if(seen.has(e.id))throw new Error('Duplicate academy answer');seen.add(e.id);
    if(Date.parse(e.answeredAt)<=Date.parse(asOf))answers.push(e);
  }
  answers.sort((a,b)=>Date.parse(a.answeredAt)-Date.parse(b.answeredAt)||a.id.localeCompare(b.id));
  const stats=new Map();
  for(const a of answers){
    const s=stats.get(a.questionId)??{questionId:a.questionId,attempts:0,correctCount:0,consecutive:0};
    const day=calendarDay(a.answeredAt,timeZone);
    s.attempts++;s.correctCount+=Number(a.correct);s.consecutive=a.correct?(s.lastDay===day&&s.lastCorrect?s.consecutive:s.consecutive+1):0;
    s.lastCorrect=a.correct;s.lastDay=day;
    const interval=a.correct?[1,3,7,14,30][Math.min(4,s.consecutive-1)]:0;
    s.due=shiftDay(s.lastDay,interval);stats.set(a.questionId,s);
  }
  const lessons=(scope==='all'?ACADEMY_LESSONS:LESSONS).map(l=>{
    // Mastery measures foundational curated questions, not all generated combinations.
    const required=[...staticQuestions,...extraStatic].filter(q=>q.lesson===l.id),passed=required.filter(q=>stats.get(q.id)?.lastCorrect).length;
    return {id:l.id,title:l.title,required:required.length,passed,complete:passed===required.length};
  });
  const due=[...stats.values()].filter(s=>s.due<=today).sort((a,b)=>a.due.localeCompare(b.due)||Number(a.lastCorrect)-Number(b.lastCorrect)||a.questionId.localeCompare(b.questionId));
  return {playerId,answers:answers.length,correct:answers.filter(a=>a.correct).length,uniqueCorrect:stats.size?[...stats.values()].filter(x=>x.correctCount>0).length:0,lessons,due,questions:[...stats.values()]};
}
export function reviewQueue(records,{playerId,asOf,timeZone='Europe/Berlin',limit=10,lesson,scope='core'}={}){
  if(!Number.isInteger(limit)||limit<1||limit>50)throw new RangeError('limit 1–50');
  const p=academyProgress(records,{playerId,asOf,timeZone}),seen=new Set(p.questions.map(s=>s.questionId));
  const pool=questions({lesson,scope}),byId=new Map(pool.map(q=>[q.id,q]));
  const due=p.due.filter(s=>byId.has(s.questionId)).map(s=>byId.get(s.questionId));
  const fresh=pool.filter(q=>!seen.has(q.id));
  return [...due,...fresh].slice(0,limit);
}
