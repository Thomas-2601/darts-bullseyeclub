import {createMatch,currentPlayer} from '../engine/src/engine/x01.js';
import {playBotMatch} from '../engine/src/engine/bot.js';
const rows=[];
for(const seed of [12345,987654]) for(const target of [45,55,65]) for(const scheme of ['numeric-0','numeric-1','fixed-p0','fixed-p1','fixed-p0-vary','fixed-p1-vary']){
 const first=scheme.includes('1')?1:0;
 const starter=scheme.startsWith('numeric')?first:{policy:'fixed',first};
 const r={seed,target,scheme,actual:[0,0],wins:[0,0],starterWins:0,aborts:0,darts:[0,0],points:[0,0]};
 for(let i=0;i<1000;i++){
 const ss=(seed*1000003+i*7919)>>>0;
 const m=createMatch({mode:501,starter,seed:ss,keepHistory:false,players:[0,1].map(s=>({name:'P'+s,bot:5,strength:{version:1,target,seed:scheme.endsWith('vary')?(ss+Math.imul(s+1,0x9e3779b9))>>>0:seed}}))});
 const observed=currentPlayer(m).index;r.actual[observed]++;
 if(!playBotMatch(m,5000)){r.aborts++;continue;}
 r.wins[m.winner]++;if(m.winner===observed)r.starterWins++;
 for(const d of m.log){r.darts[d.player]++;r.points[d.player]+=d.creditedPoints;}
 }
 rows.push(r);
}
console.log(JSON.stringify(rows,null,2));
