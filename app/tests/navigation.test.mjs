// Alt-neu-Liste der Seitenleiste: jedes frühere Ziel bleibt erreichbar, auf- und zuklappen, Schnellzugriff.
import test from 'node:test';
import assert from 'node:assert/strict';
import {groups,descriptions,menueHtml,menuePlatz,gruppeOffen,schnellwahl} from '../web/navigation.mjs';
// Stand 1.18.11 (Commit 7ced560)
const ALT=['home','play','live','sparring','wm','cups','club','training','checkout','recovery','know','exam','program','stats','level','career','development','equipment','camera','kamera','connections','testlauf','settings','players','help','handbuch'];
const pages=Object.fromEntries([...ALT,'more','lab','lablong','kameratest'].map(p=>[p,'S:'+p])),esc=s=>String(s),icon=()=>'';
const html=(page,offen={},laufend='')=>menueHtml({page,offen,pages,icon,esc,laufend});
const sichtbar=h=>[...h.matchAll(/<button data-nav="([^"]+)" class="([^"]*)"/g)].filter(m=>!m[2].includes('nav-zu')).map(m=>m[1]);
test('Alle Ziele aus 1.18.11 genau einmal vorhanden, fünf Bereiche in der vorgegebenen Reihenfolge',()=>{
 assert.deepEqual(groups.map(g=>g[0]),['Start','Spielen','Training','Auswertung','System']);
 assert.deepEqual(groups.flatMap(g=>g[1]).sort(),[...ALT].sort());
 for(const p of ALT)assert.ok(html('home').includes('data-nav="'+p+'"'),p);
 for(const p of ALT.filter(p=>!['home','players'].includes(p)))assert.ok(descriptions[p],'Beschreibung '+p);
});
test('Zugeklappt bleibt das Wichtigste sichtbar, der aktive Bereich öffnet sich, eigene Wahl gewinnt',()=>{
 assert.deepEqual(sichtbar(html('home')),['home','play','sparring','training','program','level','stats','players','settings','more']);
 assert.ok(sichtbar(html('exam')).includes('know'));assert.ok(!sichtbar(html('exam')).includes('wm'));
 assert.ok(!sichtbar(html('training',{training:false})).includes('exam'));assert.ok(sichtbar(html('home',{system:true})).includes('live'));
 assert.equal((html('exam').match(/aria-expanded="true"/g)??[]).length,1);assert.equal(gruppeOffen('system','kameratest'),true);
});
test('Aktive Seite ist markiert, auch bei Unterseiten; laufendes Spiel steht oben',()=>{
 assert.match(html('exam'),/data-nav="exam" class="nav-secondary selected" aria-current="page"/);
 assert.deepEqual(menuePlatz('lab'),{seite:'camera',gruppe:'auswertung',versteckt:true});
 assert.equal(sichtbar(html('home',{},'Spiel fortsetzen'))[0],'active');assert.ok(!html('home').includes('data-nav="active"'));
});
test('Schnellzugriff: Standard, Grenze, unbekannte Ziele',()=>{
 assert.deepEqual(schnellwahl(null,pages),['sparring','checkout','camera','club']);assert.deepEqual(schnellwahl([],pages),[]);
 assert.deepEqual(schnellwahl(['wm','wm','gibtsnicht','home','__proto__'],pages),['wm']);assert.equal(schnellwahl(ALT,pages).length,8);
});
