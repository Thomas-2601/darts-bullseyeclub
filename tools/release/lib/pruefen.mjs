// Testgruppen gleichzeitig, Rechenkerne fest aufgeteilt. Die Oberfläche wartet auf die großen Gruppen, weil ihre Zeitgrenzen sonst schon beim Start der Browser ablaufen. Jede Gruppe muss laufen und mindestens so viele Tests enthalten wie zuletzt festgehalten.
import path from 'node:path';import {lauf} from './werkzeug.mjs';
export const GRUPPEN=[
 {name:'Engine',ordner:'app',args:['--test','--test-concurrency=7','engine/tests/*.test.js']},
 {name:'Module',ordner:'app',args:['--test','--test-concurrency=2','modules/tests/*.test.mjs']},
 {name:'App',ordner:'app',args:['--test','--test-concurrency=4','tests/*.test.mjs']},
 {name:'Projektstamm',ordner:'.',args:['--test','--test-concurrency=3','tests/*.test.mjs']},
 {name:'Kamera',ordner:'camera',args:['--test','--test-concurrency=2','tests/*.test.mjs']},
 {name:'Programmstart',ordner:'desktop',args:['--test','--test-concurrency=1','test/*.test.mjs']},
 {name:'Oberfläche',ordner:'desktop',args:['--test','--test-concurrency=3','test/ui/*.test.mjs'],erstNach:['Engine','App','Projektstamm']}
];
/** Mindestzahlen dürfen mit einer älteren Messung nie sinken: je Gruppe gilt der höhere Stand. */
export const hoechsterStand=(a={},b={})=>Object.fromEntries([...new Set([...Object.keys(a),...Object.keys(b)])].map(k=>[k,(b[k]?.gesamt??-1)>=(a[k]?.gesamt??-1)?b[k]:a[k]]));
export function lesen(text){
 const z=n=>{const m=[...text.matchAll(new RegExp('^(?:#|ℹ) '+n+' (\\d+)','gm'))].at(-1);return m?+m[1]:null;};
 return {bestanden:z('pass'),fehler:z('fail'),uebersprungen:(z('skipped')??0)+(z('todo')??0),abgebrochen:z('cancelled')??0,namen:[...new Set([...text.matchAll(/^\s*(?:✖|not ok \d+ -) (.+?)(?: \([\d.]+ms\))?$/gm)].map(m=>m[1]))].filter(n=>n!=='failing tests:').slice(0,20)};
}
export async function gruppe(g,{wurzel,protokoll,mindestens}){
 const t0=performance.now(),{code,text}=await lauf(process.execPath,g.args,{cwd:path.join(wurzel,g.ordner),log:path.join(protokoll,'test-'+g.name.toLowerCase().replace(/ä/g,'ae')+'.txt'),erlaubt:'alle',frist:5*60000,env:{NODE_TEST_CONTEXT:undefined,FORCE_COLOR:'0'}});
 const e={name:g.name,...lesen(text),sekunden:(performance.now()-t0)/1000};
 if(e.bestanden==null||e.bestanden+e.fehler===0)throw Error('Tests „'+g.name+'“ sind nicht gelaufen (Ende mit '+code+').');
 if(code||e.fehler||e.abgebrochen)throw Error('Tests „'+g.name+'“: '+(e.fehler+e.abgebrochen)+' fehlgeschlagen: '+(e.namen.join(' · ')||'siehe Protokoll'));
 if(mindestens&&e.bestanden+e.uebersprungen<mindestens.gesamt)throw Error('Tests „'+g.name+'“: nur '+(e.bestanden+e.uebersprungen)+' statt mindestens '+mindestens.gesamt+'. Wurden Tests entfernt?');
 if(mindestens&&e.uebersprungen>mindestens.uebersprungen)throw Error('Tests „'+g.name+'“: '+e.uebersprungen+' übersprungen, erlaubt sind '+mindestens.uebersprungen+'.');
 return e;
}
