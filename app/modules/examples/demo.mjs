import {adaptLegacyMatches,summarizeLegs,createSession,recordDart,evaluate,appendTraining} from '../src/index.mjs';
// illustrative fixture, not user data
let db={matches:[{id:'m1',date:'2026-12-20T10:00:00Z',mode:101,doubleOut:true,players:[{name:'Thomas',won:true,visits:[{s:61,sr:101,d:['T19','S4']},{s:40,sr:40,f:true,d:['D20']}]}]}],training:[]};
const {legs,issues}=adaptLegacyMatches(db);
console.log('Spielstatistik:',summarizeLegs(legs),'Importhinweise:',issues);
let session=createSession('segment',{id:'demo1',playerId:'legacy:Thomas',seed:42,startedAt:'2026-12-20T11:00:00Z',options:{target:'D20',limit:3}});
for(const hit of ['D20','S20','MISS'])session=recordDart(session,hit);
console.log('Training:',evaluate(session));
db=appendTraining(db,session,'2026-12-20T11:01:00Z');
console.log('Gespeicherte Einheiten:',db.trainingSessionsV1.length);
