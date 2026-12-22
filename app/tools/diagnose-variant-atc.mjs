import * as E from '../engine/src/engine/index.js';
const options={variant:'double',players:[{name:'a',bot:5,type:'scorer'},{name:'b',bot:3,type:'doubles'}],seed:123};
const s=E.playBotAtcVisit(E.createAtc(options));
try{const recovered=E.importAtc(E.exportAtc(s));console.log(JSON.stringify({accepted:true,types:recovered.players.map(p=>p.type)}));}
catch(e){console.log(JSON.stringify({accepted:false,error:e.message,case:'valid non-balanced ATC save'}));}
