// Fehlwurf-Analyse: sammelt Versuche mit bekanntem Zielfeld und zeigt, wohin die Darts stattdessen gehen.
// Quellen: (1) Training mit festem Ziel, (2) Match-Darts mit eingetragenem Ziel.
// Darts, bei denen der Rest genau ein Double ergibt, sind Finishchancen: Das Ziel ist unbekannt. Sie werden getrennt gezählt
// (row.chancen) und gehen in keine Quote, keine Tendenz und keine Empfehlung ein.
// Hinweise sind Faustregeln aus Zählungen, keine Messung der Wurfbewegung.
import {field} from './darts.mjs';

export const BOARD_ORDER=Object.freeze([20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5]);
const FIELD=/^(?:[SDT](?:[1-9]|1\d|20)|SB|DB)$/;
const TARGET=/^(?:[SDT](?:[1-9]|1\d|20)|DB|SB)$/;

function numberOf(f){if(f==='SB'||f==='DB')return 25;const n=Number(f.slice(1));return Number.isInteger(n)?n:null;}
const ringOf=f=>f==='MISS'?'M':f==='SB'||f==='DB'?'B':f[0];

// Zuordnung eines Fehlwurfs relativ zum Ziel (Blick des Werfers aufs Board, rechts = im Uhrzeigersinn).
export function classifyMiss(target,hit){
  if(hit==='MISS')return 'out';
  const tn=numberOf(target),hn=numberOf(hit);
  if(tn===null||hn===null)return 'other';
  if(tn===25)return hn===25?'ring':(hn>=1?'far':'other'); // Bull: SB statt DB
  if(hn===tn)return 'ring'; // richtige Zahl, falscher Ring
  const i=BOARD_ORDER.indexOf(tn),n=BOARD_ORDER.length;
  if(hn!==25){
    const j=BOARD_ORDER.indexOf(hn);
    if(j===(i+1)%n)return 'right';
    if(j===(i-1+n)%n)return 'left';
  }
  return 'far';
}
const LABEL={ring:'richtige Zahl, falscher Ring',left:'links daneben',right:'rechts daneben',far:'weit daneben',out:'außerhalb / Fehlwurf',other:'sonstige'};

function attemptsFromTraining(records,playerId){
  const out=[];
  for(const r of records??[]){
    if(playerId!=null&&r.playerId!==playerId)continue;
    const t=r.config?.target;
    if(typeof t!=='string'||!TARGET.test(t))continue;
    if(!(r.mode==='segment'||String(r.mode).startsWith('100-')))continue;
    for(const e of r.events??[]){if(typeof e?.hit==='string'&&(FIELD.test(e.hit)||e.hit==='MISS'))out.push({target:t,hit:e.hit,source:'training'});}
  }
  return out;
}
function finishTarget(rem){
  if(rem===50)return 'DB';
  if(Number.isInteger(rem)&&rem>=2&&rem<=40&&rem%2===0)return 'D'+rem/2;
  return null;
}
function attemptsFromLegs(legs,playerId){
  const out=[];
  for(const leg of legs??[])for(const p of leg.players??[]){
    if(playerId!=null&&p.playerId!==playerId)continue;
    for(const v of p.visits??[]){
      let rem=v.restBefore;
      (v.darts??[]).forEach((d,i)=>{
        const explicit=d.target&&TARGET.test(d.target)?d.target:null;
        const inferred=explicit?null:(v.outRule==='straight'?null:finishTarget(rem));
        const target=explicit??inferred;
        if(target&&d.hit&&(FIELD.test(d.hit)||d.hit==='MISS'))out.push({target,hit:d.hit,source:explicit?'aim':'finish'});
        try{rem-=field(d.hit).points;}catch{rem=NaN;}
      });
    }
  }
  return out;
}

export function analyzeMisses({legs=[],trainings=[],playerId=null,minAttempts=8}={}){
  const all=[...attemptsFromTraining(trainings,playerId),...attemptsFromLegs(legs,playerId)];
  const map=new Map();let chancen=0;
  for(const a of all){
    const t=map.get(a.target)??{target:a.target,attempts:0,hits:0,miss:{ring:0,left:0,right:0,far:0,out:0,other:0},fields:{},sources:{training:0,aim:0,finish:0},chancen:{n:0,hits:0}};map.set(a.target,t);
    t.sources[a.source]++;if(a.source==='finish'){chancen++;t.chancen.n++;if(a.hit===a.target)t.chancen.hits++;continue;}
    t.attempts++;
    if(a.hit===a.target)t.hits++;
    else{t.miss[classifyMiss(a.target,a.hit)]++;t.fields[a.hit]=(t.fields[a.hit]??0)+1;}
  }
  const alle=[...map.values()].map(t=>{
    const misses=t.attempts-t.hits,rate=t.attempts?t.hits/t.attempts:null;
    const top=Object.entries(t.miss).sort((a,b)=>b[1]-a[1])[0];
    const share=misses?top[1]/misses:0;
    const topFields=Object.entries(t.fields).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([f,n])=>({field:f,count:n}));
    return {...t,misses,rate,tendency:misses>=4&&share>=0.4&&top[1]>=3?top[0]:null,tendencyShare:share,topFields,enough:t.attempts>=minAttempts};
  });
  // rows: Felder mit bestätigten Zielversuchen. nurChancen: Felder, für die es bisher nur Finishchancen gibt.
  const rows=alle.filter(r=>r.attempts),nurChancen=alle.filter(r=>!r.attempts).sort((a,b)=>b.chancen.n-a.chancen.n);
  const total=all.length-chancen,hits=rows.reduce((a,r)=>a+r.hits,0);
  const weak=rows.filter(r=>r.enough).sort((a,b)=>a.rate-b.rate||b.misses-a.misses).slice(0,5);
  return {totalAttempts:total,chancen,nurChancen,overallRate:total?hits/total:null,rows:rows.sort((a,b)=>b.attempts-a.attempts),weak,minAttempts,
    suggestions:weak.slice(0,3).map(r=>suggest(r)),enoughData:weak.length>0};
}

function suggest(r){
  const pct=Math.round(r.rate*100);
  let text='Du triffst '+r.target+' in '+pct+' % ('+r.hits+' von '+r.attempts+').';
  const near=r.topFields.length?' Häufigste Felder daneben: '+r.topFields.map(f=>f.field+' ('+f.count+'×)').join(', ')+'.':'';
  let tip='';
  switch(r.tendency){
    case 'left':tip=' Die Darts gehen meist links daneben. Übe das Feld gezielt und beobachte, ob die Mitte deiner Darts nach rechts wandert.';break;
    case 'right':tip=' Die Darts gehen meist rechts daneben. Übe das Feld gezielt und beobachte, ob die Mitte deiner Darts nach links wandert.';break;
    case 'ring':tip=' Zahl stimmt meist, der Ring nicht. Übe denselben Ring gezielt und beobachte die Höhe deiner Treffer.';break;
    case 'out':tip=' Viele Darts landen ganz außerhalb. Übe zuerst ein größeres Feld, bis die meisten Darts auf der Scheibe landen.';break;
    case 'far':tip=' Die Streuung ist groß. Übe zuerst, die Darts enger zusammenzubringen, dann das Feld.';break;
    default:tip=' Kein klares Muster, die Fehler verteilen sich. Mehr Würfe auf dieses Feld bringen Klarheit.';
  }
  return {target:r.target,rate:r.rate,tendency:r.tendency,text:text+near+tip,exercise:{mode:'segment',options:{target:r.target,limit:30}}};
}
export const MISS_LABEL=LABEL;

// Mittelpunkt eines Zielfeldes in Millimetern (x rechts, y oben, Bull = 0/0). Grundlage für Streuung aus Positionsdaten.
export function targetCenterMm(target){
  if(target==='DB'||target==='SB')return {x:0,y:0};
  const m=/^([SDT])(\d{1,2})$/.exec(target??'');if(!m)return null;
  const i=BOARD_ORDER.indexOf(Number(m[2]));if(i<0)return null;
  const r={S:134.5,D:166,T:103}[m[1]],ang=i*Math.PI/10;
  return {x:r*Math.sin(ang),y:r*Math.cos(ang)};
}
// records: [{t:Ziel,x,y}] -> je Ziel mittlere Abweichung vom Zielmittelpunkt und Streuung
export function spreadStats(records,{minN=5}={}){
  const by=new Map();
  for(const r of records??[]){const c=targetCenterMm(r.t);if(!c||!Number.isFinite(r.x)||!Number.isFinite(r.y))continue;
    const l=by.get(r.t)??[];l.push({dx:r.x-c.x,dy:r.y-c.y,at:r.at??null,h:r.h??null});by.set(r.t,l);}
  return [...by.entries()].map(([target,l])=>{
    const n=l.length,mx=l.reduce((s,p)=>s+p.dx,0)/n,my=l.reduce((s,p)=>s+p.dy,0)/n;
    const sd=Math.sqrt(l.reduce((s,p)=>s+(p.dx-mx)**2+(p.dy-my)**2,0)/Math.max(1,n-1)/2);
    const md=l.reduce((s,p)=>s+Math.hypot(p.dx,p.dy),0)/n;
    const dir=[Math.abs(mx)>=3?(mx>0?'rechts':'links'):null,Math.abs(my)>=3?(my>0?'oben':'unten'):null].filter(Boolean);
    return {target,n,meanX:mx,meanY:my,sd,meanDist:md,enough:n>=minN,
      text:'Im Schnitt '+(dir.length?Math.round(Math.hypot(mx,my))+' mm '+dir.join(' und '):'mittig')+' neben dem Zielmittelpunkt, Streuung ca. '+Math.round(sd)+' mm.',points:l};
  }).sort((a,b)=>b.n-a.n);
}

// Wochen-Rückblick: letzte 7 Tage gegen die 7 Tage davor, je Zielfeld (nur Felder mit genug Versuchen in beiden Wochen).
export function weeklyReview({legs,trainings,playerId,now=Date.now(),days=7,minAttempts=4}={}){
  const span=days*86400000,t1=now,t0=now-span,tp=now-2*span;
  const inRange=(iso,a,b)=>{const t=Date.parse(iso??'');return Number.isFinite(t)&&t>a&&t<=b;};
  const slice=(a,b)=>analyzeMisses({legs:(legs??[]).filter(l=>inRange(l.date,a,b)),trainings:(trainings??[]).filter(s=>inRange(s.startedAt,a,b)),playerId,minAttempts:1});
  const cur=slice(t0,t1),prev=slice(tp,t0);
  const before=new Map(prev.rows.map(r=>[r.target,r]));
  const rows=[];
  for(const r of cur.rows){const p=before.get(r.target);if(!p||r.attempts<minAttempts||p.attempts<minAttempts)continue;
    rows.push({target:r.target,now:r.rate,before:p.rate,diff:r.rate-p.rate,attemptsNow:r.attempts,attemptsBefore:p.attempts});}
  rows.sort((a,b)=>b.diff-a.diff);
  return {
    thisWeek:{attempts:cur.totalAttempts,rate:cur.overallRate},lastWeek:{attempts:prev.totalAttempts,rate:prev.overallRate},
    improved:rows.filter(r=>r.diff>=0.05).slice(0,5),worse:rows.filter(r=>r.diff<=-0.05).slice(-5).reverse(),stable:rows.filter(r=>Math.abs(r.diff)<0.05).length,
    enough:cur.totalAttempts>=minAttempts&&prev.totalAttempts>=minAttempts
  };
}
