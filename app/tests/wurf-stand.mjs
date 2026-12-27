// Prüfstand für den Wurfeingang: echte Quelle mit steuerbarer Uhr, echter Eingang, echte Sitzung. Keine Prüfungen in dieser Datei.
import * as S from '../web/store.mjs';
import * as R from '../web/release-safety.mjs';
import * as M from '../modules/src/index.mjs';
import * as W from '../web/wurf-eingang.mjs';
import {createAutodartsSource} from '../tools/autodarts-source.mjs';

export const NETZ='NETZ',PO={T20:[1,103],S20:[2,130],S5:[-35,125],D16:[-140,-90],T19:[-32,-98],S1:[40,120],S19:[-40,-120],D20:[0,166],S6:[135,3],D18:[137,95]};
export const D=(hit,i=0)=>({segment:{name:hit==='MISS'?'Outside':hit},...(PO[hit]?{coords:{x:PO[hit][0]+i*5,y:PO[hit][1]}}:{})});
export const spieler=(...n)=>({mode:501,start:'straight',end:'double',legs:{type:'firstTo',n:1},sets:{type:'firstTo',n:1},starter:{policy:'fixed',first:0},players:n,seed:7});
export const mensch=name=>({name,bot:null});
export const match=(o={},ids=['ich','v'],pl=[mensch('Anna'),mensch('Ben')])=>S.newMatch({...spieler(...pl),...o},ids);
// Prüfstand: eine Quelle, ein Speicher, beliebig viele Neustarts von App oder Quelle.
export class Stand{
 constructor(active=null,opt={}){this.t=1_700_000_000_000;this.liste=[];this.opt=opt;this.speicher=new Map();this.meldungen=[];this.bull=[];
  this.speicher.set(S.KEY,JSON.stringify({...S.fresh(),profile:{id:'ich',name:'Anna'},friends:[{id:'v',name:'Ben'}],active}));this.quelle();this.app();}
 quelle(o={}){this.src=createAutodartsSource({uhr:()=>this.t,interval:1e9,...o,fetcher:async()=>{if(this.liste===NETZ)throw Error('netz');return {ok:true,json:async()=>({status:'Throw',throws:this.liste})};}});}
 app(){this.voll=false;const sp={getItem:k=>this.speicher.get(k)??null,setItem:(k,v)=>{if(this.voll){const e=new Error('voll');e.name='QuotaExceededError';throw e;}this.speicher.set(k,v);}};
  this.sitzung=R.openLocalSession(sp);this.db=this.sitzung.initial;this.erster=true;this.rows=[];}
 speichere(n){n=W.angleichen(this.db,n);this.db=this.sitzung.commit(n);}
 lies(){const g=W.eingang(this.db),st=this.src.status();return {status:st,events:this.src.journal(st.epoch===g.epoch?g.nr:0)};}
 nimm(feed=this.lies()){
  let n=W.empfange(this.db,feed,{jetzt:this.t,erster:this.erster});this.erster=false;
  n=W.verbindung(n,feed.status);
  const r=W.verarbeite(n,{modus:'spiel',...this.opt});
  if(r.db!==this.db)this.speichere(r.db);
  this.meldungen.push(...r.meldungen);this.bull.push(...r.bull);return r;}
 async board(liste,ms=700){this.t+=ms;this.liste=liste===NETZ?NETZ:liste.map((x,i)=>typeof x==='string'?D(x,i):x);await this.src.pollOnce();return this.nimm();}
 hand(hit){this.speichere({...this.db,active:S.matchAction(this.db.active,{type:'dart',hit})});}
 undo(){this.speichere({...this.db,active:S.undoAction(this.db.active)});}
 ansicht(d){return W.fallAnsicht(this.db,d,this.opt);}
 waehle(option,daten,v=this.ansicht(daten)){const r=W.entscheide(this.db,{id:v.id,marke:v.marke,option,daten},this.opt);if(r.ok)this.speichere(r.db);if(r.ok)this.nimm();return r;}
 archiv(){const g=W.eingang(this.db);this.rows=W.archivAnwenden(this.rows,g.archiv);return this.rows;}
 get m(){return S.replay(this.db.active);}
 get rest(){return this.m.players.map(p=>p.remaining);}
 get treffer(){return this.m.log.map(d=>d.hit.label==='Fehl'?'MISS':d.hit.label);}
}
export const start=async(a,o)=>{const s=new Stand(a,o);await s.board([]);return s;};
export const uebung=(options={target:'D16',limit:30},modus='segment')=>({kind:'training',session:M.createSession(modus,{id:'t1',playerId:'ich',startedAt:'2026-12-27T10:00:00Z',options})});
export const trHand=(s,hit)=>s.speichere({...s.db,active:{...s.db.active,session:M.recordDart(s.db.active.session,hit)}});
export const trDarts=s=>s.db.active.session.events.map(e=>e.hit);
