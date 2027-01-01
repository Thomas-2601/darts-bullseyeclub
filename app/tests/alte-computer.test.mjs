// Gespeicherte Partien gegen frühere Computergegner müssen nach dem Umbau auf Modell 4 Wurf für Wurf gleich bleiben.
// Sollwerte: Prüfsummen, erzeugt mit dem Stand 302b8bf (vor Modell 4). Nur ändern, wenn eine alte Engine-Kennung bewusst entfällt.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const wurzel=process.env.BC_WURZEL?pathToFileURL(process.env.BC_WURZEL+'/').href:new URL('../',import.meta.url).href;
const S=await import(wurzel+'web/store.mjs'),V=await import(wurzel+'web/modes.mjs');
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0,16),STILE=['balanced','scorer','doubles','consistent','streaky'];
export function pruefsummen(){
 const o={};
 for(const botVersion of [undefined,2])for(const [i,type] of STILE.entries()){
  const a={kind:'match',id:'a',playerIds:['bot:1','bot:2'],engineVersion:botVersion===2?'0.10.0':'0.2.2',options:{mode:i%2?301:501,start:i%2?'double':'straight',end:i===4?'master':'double',legs:{type:'firstTo',n:1},sets:{type:'firstTo',n:1},starter:{policy:'fixed',first:0},...(botVersion?{botVersion}:{}),players:[{name:'A',bot:6,...(botVersion?{type}:{})},{name:'B',bot:8,...(botVersion?{type:'balanced'}:{})}],seed:900+i}};
  let n=20,m;for(;;n+=10){try{m=S.replay({...a,actions:Array.from({length:n},()=>({type:'bot'}))});}catch{break;}if(m.finished)break;}
  // Aktionen nach dem Ende sind ungültig: die längste gültige Folge zählt
  let l=n;while(l>0){try{m=S.replay({...a,actions:Array.from({length:l},()=>({type:'bot'}))});break;}catch{l--;}}
  o['x01/'+(botVersion??1)+'/'+type]=l+':'+m.finished+':'+hash([m.log,m.players]);
 }
 for(const game of Object.keys(V.GAMES))for(const engineVersion of V.GAMES[game][1]==='party'?[]:game==='shootout170'?['0.8.0-shootout']:['0.3.0-variant-bots',...(V.LEGACY_MODE_VERSION?[V.LEGACY_MODE_VERSION]:[])]){
  const a={...V.newMode({id:'m',game,players:[{name:'A',bot:6,type:'balanced'},{name:'B',bot:8,type:'balanced'}],playerIds:['bot:1','bot:2'],seed:77,slots:9}),engineVersion};
  // Zwölf Computerzüge, bei früherem Spielende so viele wie gültig
  let s=null;for(let n=12;!s;n--)try{s=V.replayMode({...a,actions:Array.from({length:n},()=>({type:'bot'}))});}catch(e){if(n<2)throw e;}
  o[game+'/'+engineVersion]=s.log.length+':'+hash([s.log,s.players]);
 }
 return o;
}
const SOLL={
 "x01/1/balanced": "8:true:201744f5ac3df3ee",
 "x01/1/scorer": "12:true:15f85db804ae7fa0",
 "x01/1/doubles": "12:true:5784935d11d3a5c1",
 "x01/1/consistent": "6:true:13b383594b04c0d0",
 "x01/1/streaky": "14:true:2c9f76353f09e4f1",
 "x01/2/balanced": "10:true:5f8e4be8ccbae419",
 "x01/2/scorer": "9:true:91612cfb7b462065",
 "x01/2/doubles": "12:true:79eb4371133e72e4",
 "x01/2/consistent": "6:true:61667dcc68c1117e",
 "x01/2/streaky": "11:true:ceebc79e1e099f55",
 "atc-standard/0.3.0-variant-bots": "36:bb911e9dbc8360cb",
 "atc-standard/0.3.0-interim": "36:a640886a3d14918f",
 "atc-double/0.3.0-variant-bots": "36:a0d84c8a9fd564e5",
 "atc-double/0.3.0-interim": "36:8fdadf1dd6c4af54",
 "atc-triple/0.3.0-variant-bots": "36:7bb523e9b99c7eff",
 "atc-triple/0.3.0-interim": "36:63ac5200ee44979d",
 "cricket-standard/0.3.0-variant-bots": "33:fee3de104dca0f7c",
 "cricket-standard/0.3.0-interim": "22:c23341d4421cafe0",
 "cricket-cutthroat/0.3.0-variant-bots": "33:8d1adbfa65a3b3fb",
 "cricket-cutthroat/0.3.0-interim": "22:ac2fdf4383c5b8b3",
 "cricket-noscore/0.3.0-variant-bots": "32:ec28ebdeeebbb563",
 "cricket-noscore/0.3.0-interim": "22:6d8117e89a743b65",
 "cricket-tactics/0.3.0-variant-bots": "33:fee3de104dca0f7c",
 "cricket-tactics/0.3.0-interim": "25:8388877d820f017b",
 "killer/0.3.0-variant-bots": "20:ed516a716abf1a58",
 "killer/0.3.0-interim": "12:3f9e90acc9d8a8f5",
 "countup/0.3.0-variant-bots": "36:c7488322b85ff50c",
 "countup/0.3.0-interim": "36:8db7eea72fffec2e",
 "highscore/0.3.0-variant-bots": "36:c7488322b85ff50c",
 "highscore/0.3.0-interim": "36:8db7eea72fffec2e",
 "halveit/0.3.0-variant-bots": "36:4194779b47fc1270",
 "halveit/0.3.0-interim": "36:ec691a473ed49136",
 "shanghai/0.3.0-variant-bots": "6:941c148fa61cbdfa",
 "shanghai/0.3.0-interim": "18:17400bbfeedfe6bd",
 "shootout170/0.8.0-shootout": "31:2d43e91f9ded811c"
};
if(process.env.BC_WURZEL)console.log('SOLL='+JSON.stringify(pruefsummen(),null,1));
else test('Partien mit Computer 1 und 2 und alle früheren Spielversionen bleiben unverändert',()=>{const ist=pruefsummen();assert.ok(Object.keys(SOLL).length>=20);assert.deepEqual(ist,SOLL);});
