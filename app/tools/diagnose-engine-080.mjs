// Reproducers of known upstream defects; deliberately not part of passing test suite.
import * as E from '../engine/src/engine/index.js';
import * as Shoot from '../engine/src/engine/modes/shootout170.js';
import * as T from '../engine/src/engine/teams-x01.js';
import {correctVisit} from '../engine/src/engine/entry.js';
const results=[];
let s=Shoot.createShootout({players:[{name:'B',bot:3}],slots:9,seed:123});s=Shoot.playBotShootoutVisit(s);
results.push({id:'ENGINE-080-01',expected:'at most 3 actual darts',actual:s.log.length,defect:s.log.length>3});
let t=T.createTeamMatch({teams:[{name:'A',players:['a']},{name:'B',players:['b']}],seed:123}),snap=T.exportTeamMatch(t);snap.teams[0].bot=5;
try{const out=T.importTeamMatch(snap);results.push({id:'ENGINE-080-02',expected:'reject inconsistent bot',actual:{teamBot:out.teams[0].bot,matchBot:out.match.players[0].bot},defect:out.teams[0].bot!==out.match.players[0].bot});}catch(e){results.push({id:'ENGINE-080-02',actual:e.message,defect:false});}
let m=E.createMatch({mode:501,players:[{name:'A'},{name:'B'}],seed:123});for(let i=0;i<6;i++)E.throwDart(m,E.dart(20,1),E.dart(20,3));const c=correctVisit(m,1,Array(3).fill({num:20,mult:1}));
results.push({id:'ENGINE-080-03',expected:'unchanged visit aims retained',actual:c.log.slice(3).map(d=>d.aim),defect:c.log.slice(3).some(d=>d.aim?.label!=='T20')});
console.log(JSON.stringify(results,null,2));
