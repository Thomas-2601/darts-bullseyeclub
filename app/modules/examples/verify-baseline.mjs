// Integration smoke test with real legacy game output, no copy of game logic.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {adaptLegacyMatches,summarizeLegs} from '../src/index.mjs';
const path=process.argv[2];if(!path)throw new Error('Usage: node examples/verify-baseline.mjs /path/to/darts-tracker-updated.html');
const html=fs.readFileSync(path,'utf8');
const script=html.slice(html.indexOf('<script>')+8,html.lastIndexOf('</script>'));
const el={innerHTML:'',classList:{toggle(){}}};
const ctx={console,document:{getElementById:()=>el,addEventListener(){},body:el},window:{innerWidth:400},localStorage:{getItem:()=>null,setItem(){}},setTimeout(){},clearTimeout(){}};
vm.createContext(ctx);vm.runInContext(script,ctx);
const raw=vm.runInContext(`
render=()=>{}; save=()=>{};
ui.game={type:'x01',id:'bridge-test',mode:101,doubleOut:true,players:[{name:'Test A',visits:[],rem:101,ai:false},{name:'Test B',visits:[],rem:101,ai:false}],active:0,winner:null,undo:[]};
ui.xd={darts:[]};ui.xm=3;xDart(19);ui.xm=1;xDart(4);endVisit();
xMiss();endVisit();
ui.xm=2;xDart(20);
JSON.stringify(db);`,ctx);
const data=JSON.parse(raw),before=JSON.stringify(data);
const {legs,issues}=adaptLegacyMatches(data);assert.equal(issues.length,0);assert.equal(legs.length,1);
const [a,b]=summarizeLegs(legs);assert.equal(a.average3,101);assert.equal(a.knownDarts,3);assert.equal(a.checkoutDartPct,null);assert.equal(b.average3,0);
assert.equal(JSON.stringify(data),before);
console.log('PASS: production X01 -> matchRecord -> legacy adapter -> statistics; early finish, early visit, miss, data unchanged');
