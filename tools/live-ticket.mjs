import {randomUUID} from 'node:crypto';
const validHit=/^(?:[SDT](?:[1-9]|1\d|20)|SB|DB|MISS)$/;
const id=x=>typeof x==='string'&&x.length>0&&x.length<=200&&!/[\x00-\x1f]/.test(x);
export function createLiveTicket({now=Date.now,ttl=90000}={}){
 let current=null;
 const get=()=>{if(current&&now()>=current.expiresAt)current=null;return current;};
 const pub=t=>t?{id:t.id,context:t.context,expiresAt:t.expiresAt,state:t.state,event:t.event??null}:null;
 const fail=m=>{throw Error(m);};
 return {
  arm(context){
   if(get())fail('Ein Kameradart ist bereits offen.');
   if(!context||!id(context.matchId)||!id(context.playerId)||!id(context.playerName)||!id(context.stateHash)||!Number.isInteger(context.actionCount)||context.actionCount<0||!Number.isInteger(context.rest)||context.rest<1||!Number.isInteger(context.dartNo)||context.dartNo<1||context.dartNo>3)fail('Ungültiger Match-Kontext.');
   current={id:randomUUID(),context:{matchId:context.matchId,playerId:context.playerId,playerName:context.playerName,stateHash:context.stateHash,actionCount:context.actionCount,rest:context.rest,dartNo:context.dartNo},expiresAt:now()+ttl,state:'armed'};
   return pub(current);
  },
  status(){return pub(get());},
  claim({ticketId,sessionId}={}){
   const t=get();if(!t||t.id!==ticketId||t.state!=='armed'||!id(sessionId))fail('Anfrage nicht mehr verfügbar.');
   t.state='claimed';t.sessionId=sessionId;t.claimId=randomUUID();return {...pub(t),claimId:t.claimId};
  },
  submit({ticketId,claimId,sessionId,eventId,hit,source,operatorConfirmed}={}){
   const t=get();if(!t||t.id!==ticketId||t.claimId!==claimId||t.sessionId!==sessionId||!id(eventId)||typeof hit!=='string'||!validHit.test(hit)||source!=='measurement'||operatorConfirmed!==true)fail('Ungültige bestätigte Kamera-Meldung.');
   const event={sessionId,eventId,hit};
   if(t.state==='ready'){if(JSON.stringify(t.event)!==JSON.stringify(event))fail('Konflikt: bereits gesendeter Dart.');return pub(t);}
   if(t.state!=='claimed')fail('Anfrage geschlossen.');
   t.event=event;t.state='ready';return pub(t);
  },
  cancel({ticketId}={}){const t=get();if(t?.id===ticketId)current=null;return {ok:true};}
 };
}
