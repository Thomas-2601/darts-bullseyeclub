import * as D from '../engine/src/engine/double-elim.js';
// Ab Computergegner 4 spielt jeder Turnier-Computer in einem festen Stil
const STILE=['balanced','scorer','doubles','consistent','streaky'];
const validId=x=>typeof x==='string'&&x.length>0&&x.length<=100;
export function createCup({id,name,players,seed,randomDraw=true,gfReset=true,legs=1,createdAt,botVersion}){
 if(!validId(id)||typeof name!=='string'||!name.trim()||name.trim().length>80||!Number.isInteger(legs)||legs<1||legs>9||!Number.isFinite(Date.parse(createdAt)))throw Error('Ungültige Turnierdaten');
 if(!Array.isArray(players)||players.some(p=>!validId(p.id)||typeof p.name!=='string')||new Set(players.map(p=>p.id)).size!==players.length)throw Error('Ungültige Teilnehmer');
 if(typeof randomDraw!=='boolean'||typeof gfReset!=='boolean'||!Number.isInteger(seed)||seed<0||seed>4294967295)throw Error('Ungültige Auslosung');
 if(players.some(p=>p.bot!=null&&(!Number.isInteger(p.bot)||p.bot<1||p.bot>10)))throw Error('Ungültige Computerstufe');
 const hasBots=players.some(p=>p.bot!=null);if((hasBots&&![2,4].includes(botVersion))||(!hasBots&&botVersion!==undefined))throw Error('Ungültige Turnier-Botversion');
 const names=players.map(p=>p.name.trim());
 if(new Set(names.map(n=>n.toLowerCase())).size!==names.length)throw Error('Teilnehmernamen müssen eindeutig sein');
 const state=D.createDoubleElim({players:names,...(randomDraw?{seed}:{}),gfReset});
 return {id,name:name.trim(),players:players.map((p,i)=>({id:p.id,name:names[i],...(p.bot!=null?{bot:p.bot}:{})})),...(hasBots?{botVersion}:{}),seed,randomDraw,gfReset,legs,createdAt,bracket:D.serializeDoubleElim(state),links:[]};
}
export function cupState(c){
 const base=createCup(c),s=D.importDoubleElim(c.bracket);
 if(JSON.stringify(base.bracket.state.config)!==JSON.stringify(s.config))throw Error('Turnierkonfiguration stimmt nicht überein');
 if(!Array.isArray(c.links)||c.links.length!==s.results.length||new Set(c.links.map(l=>l.recordId)).size!==c.links.length||c.links.some((l,i)=>l.matchId!==s.results[i].matchId||!validId(l.recordId)))throw Error('Turnierprotokoll stimmt nicht überein');
 return s;
}
export function cupView(c){
 const s=cupState(c);
 const rows=[...s.matches.values()].filter(m=>!m.void&&!m.skipped).map(m=>({id:m.id,bracket:m.bracket,round:m.round,a:m.aName??null,b:m.bName??null,ready:!!m.resolved&&!m.done&&!m.bye&&!!m.aName&&!!m.bName,winner:m.winner??null,bye:!!m.bye}));
 return {rows,finished:s.finished,champion:s.champion,placements:D.placements(s),completed:s.results.length};
}
export function cupFixture(c,matchId){
 const row=cupView(c).rows.find(r=>r.id===matchId&&r.ready);
 if(!row)throw Error('Partie noch nicht spielbar');
 const players=[row.a,row.b].map(n=>c.players.find(p=>p.name===n));
 return {playerIds:players.map(p=>p.id),options:{mode:501,start:'straight',end:'double',legs:{type:'firstTo',n:c.legs},sets:{type:'firstTo',n:1},starter:{policy:'alternate',first:0},...(c.botVersion&&players.some(p=>p.bot!=null)||c.botVersion===2?{botVersion:c.botVersion}:{}),players:players.map(p=>({name:p.name,bot:p.bot??null,...(p.bot!=null?{type:c.botVersion===4?STILE[[...p.id].reduce((n,x)=>n+x.charCodeAt(0),0)%STILE.length]:'balanced'}:{})}))}};
}
export function recordCupMatch(c,matchId,a,m){
 const expected=cupFixture(c,matchId);
 if(!m.finished||!validId(a.id)||c.links.some(l=>l.recordId===a.id)||JSON.stringify(a.playerIds)!==JSON.stringify(expected.playerIds))throw Error('Partie passt nicht zum Turnier');
 for(const [k,v] of Object.entries(expected.options))if(JSON.stringify(a.options[k])!==JSON.stringify(v))throw Error('Partieregeln stimmen nicht überein');
 const winner=m.winner;
 if(!Number.isInteger(winner)||winner<0||winner>1)throw Error('Sieger fehlt');
 const s=D.recordDoubleElimResult(cupState(c),matchId,expected.options.players[winner].name);
 return {...c,bracket:D.serializeDoubleElim(s),links:[...c.links,{matchId,recordId:a.id}]};
}
