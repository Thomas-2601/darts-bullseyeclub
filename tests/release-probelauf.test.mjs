import test from 'node:test';import assert from 'node:assert/strict';
import {gleichBisAufQuelle as gleich} from '../tools/release/probe/probelauf.mjs';
const g={version:1,epoch:'aaaa1111',nr:0,erledigt:{},warte:[],zug:null,fall:null,training:null,pause:false,archiv:[]};
test('Update-Probe: Nur die neue Kennung der Autodarts-Quelle darf sich am Wurf-Eingang ändern',()=>{
 assert.ok(gleich('wurfEingang',g,{...g,epoch:'bbbb2222'}));
 for(const x of [{erledigt:{a:1}},{warte:[{typ:'wurf'}]},{fall:{id:'x'}},{pause:true},{archiv:[1]},{nr:3}])assert.ok(!gleich('wurfEingang',{...g,...x},{...g,epoch:'bbbb2222'}),JSON.stringify(x));
 assert.ok(!gleich('wurfEingang',g,undefined));
});
test('Update-Probe: Alle übrigen Daten müssen unverändert sein',()=>{
 assert.ok(gleich('matches',[{id:'a'}],[{id:'a'}]));assert.ok(!gleich('matches',[{id:'a'}],[]));
 assert.ok(!gleich('active',{epoch:'a'},{epoch:'b'}));
});
