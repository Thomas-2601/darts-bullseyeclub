// Prüft das Handbuch und schreibt es als eine einzelne HTML-Datei mit eingebetteten Bildern.
import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import {esc,schreib} from './werkzeug.mjs';
const frisch=(f)=>import(pathToFileURL(f).href+'?t='+fs.statSync(f).mtimeMs);
export async function handbuchPruefen(wurzel){
 const web=path.join(wurzel,'app','web'),{handbuchTeile}=await frisch(path.join(web,'handbuch-inhalt.mjs')),{groups,pages,descriptions}=await frisch(path.join(web,'navigation.mjs')),teile=handbuchTeile(),fehler=[],hinweise=[];
 const vorhanden=fs.readdirSync(path.join(web,'handbuch')).filter(f=>f.endsWith('.png')),benutzt=teile.filter(t=>t.img).map(t=>t.img[0]);
 for(const b of benutzt)if(!vorhanden.includes(b))fehler.push('Bild fehlt: '+b);
 for(const b of vorhanden)if(!benutzt.includes(b))hinweise.push('Bild wird im Handbuch nicht benutzt: '+b);
 for(const t of teile){if(!t.t||!t.b)fehler.push('Abschnitt ohne Titel oder Text: '+(t.t??'?'));if(t.img&&!t.img[1])fehler.push('Bild ohne Beschreibung: '+t.img[0]);}
 const ohne=groups.flatMap(g=>g[1]).filter(p=>!pages[p]||p!=='home'&&!descriptions[p]);if(ohne.length)hinweise.push('Menüseiten ohne Namen oder Beschreibung (navigation.mjs), sie stehen auch im Handbuch ohne Erklärung: '+ohne.map(p=>pages[p]??p).join(', '));
 return {teile,fehler,hinweise};
}
export function handbuchDatei(wurzel,teile,version,ziel){
 const bild=n=>'data:image/png;base64,'+fs.readFileSync(path.join(wurzel,'app','web','handbuch',n)).toString('base64');
 const html=`<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>BullseyeClub Handbuch ${version}</title><style>
body{font:16px/1.55 system-ui,"Segoe UI",sans-serif;max-width:880px;margin:0 auto;padding:24px;color:#1b1f1a}h2{margin-top:40px;border-bottom:2px solid #d9dcd3;padding-bottom:4px}
figure{margin:16px 0}img{max-width:100%;border:1px solid #d9dcd3;border-radius:10px}figcaption{font-size:.9em;color:#566152}nav ol{columns:2}@media(max-width:600px){nav ol{columns:1}}@media print{section{break-inside:avoid}}
</style></head><body><h1>BullseyeClub Handbuch</h1><p>Version ${version}. Dasselbe Handbuch steht im Programm unter System → Hilfe &amp; Version.</p>
<nav aria-label="Inhalt"><ol>${teile.map((t,i)=>`<li><a href="#a${i+1}">${esc(t.t)}</a></li>`).join('')}</ol></nav>
${teile.map((t,i)=>`<section id="a${i+1}"><h2>${i+1}. ${esc(t.t)}</h2>${t.b}${t.img?`<figure><img src="${bild(t.img[0])}" alt="${esc(t.img[1])}"><figcaption>${esc(t.img[1])}</figcaption></figure>`:''}</section>`).join('\n')}
</body></html>\n`;
 schreib(ziel,html);return ziel;
}
