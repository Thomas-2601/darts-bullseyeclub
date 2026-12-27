import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {handbuchTeile} from '../web/handbuch-inhalt.mjs';import {groups,pages,descriptions} from '../web/navigation.mjs';
// Neue Seiten müssen ohne Handarbeit im Handbuch stehen, Bilder müssen vorhanden sein.
test('Handbuch nennt jede Menüseite mit Beschreibung und zeigt nur vorhandene Bilder',()=>{
 const teile=handbuchTeile(),alle=teile.at(-1).b;assert.equal(teile.at(-1).t,'Alle Seiten auf einen Blick');
 for(const p of groups.flatMap(g=>g[1]).filter(p=>p!=='home')){assert.ok(descriptions[p],'Beschreibung fehlt: '+p);assert.ok(alle.includes('<b>'+pages[p]+'</b>: '),pages[p]);}
 for(const t of teile)if(t.img){assert.ok(fs.existsSync(new URL('../web/handbuch/'+t.img[0],import.meta.url)),t.img[0]);assert.ok(t.img[1]);}
});
