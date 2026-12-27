// Veröffentlichungsvorschau: eine lokale HTML-Seite mit allem, was öffentlich würde, und dem Freigabecode.
import fs from 'node:fs';import {esc,mb,schreib,zeit} from './werkzeug.mjs';
const bild=f=>'data:image/png;base64,'+fs.readFileSync(f).toString('base64');
export function vorschau(ziel,m,{bilder=[]}={}){
 const geaendert=bilder.filter(b=>b.status!=='gleich'),zeile=(...z)=>'<tr>'+z.map(x=>'<td>'+x+'</td>').join('')+'</tr>',t=m.tests,summe=k=>t.reduce((a,x)=>a+x[k],0);
 schreib(ziel,`<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Vorschau BullseyeClub ${m.version}</title><style>
:root{color-scheme:light dark;--r:#8884;--a:#157347;--w:#b45309}body{font:16px/1.5 system-ui,"Segoe UI",sans-serif;max-width:960px;margin:0 auto;padding:24px}h1{margin:0 0 4px}h2{margin-top:36px}
table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid var(--r);padding:6px 10px 6px 0;text-align:left;vertical-align:top}td:not(:first-child){font-variant-numeric:tabular-nums}code{font-size:.9em;overflow-wrap:anywhere}
.kasten{border:1px solid var(--r);border-radius:10px;padding:14px 18px;margin:16px 0}.gut{border-left:6px solid var(--a)}.warn{border-left:6px solid var(--w)}.paar{display:grid;grid-template-columns:1fr 1fr;gap:12px}img{width:100%;border:1px solid var(--r);border-radius:6px}figure{margin:0}
</style></head><body><h1>BullseyeClub ${m.version}</h1><p>Vorbereitet am ${esc(m.datum)}, bisher veröffentlicht: ${esc(m.vorher)}. Noch nichts davon ist öffentlich.</p>
${m.sperren.length?`<div class="kasten warn"><b>Noch gesperrt.</b> Vor der Veröffentlichung fehlt:<ul>${m.sperren.map(s=>'<li>'+esc(s.text)+'</li>').join('')}</ul></div>`:`<div class="kasten gut"><b>Bereit zur Freigabe.</b> Alle Prüfungen sind bestanden.</div>`}
<p>Freigabecode: <code><b>${m.code}</b></code>. Er gilt nur für genau diese Dateien.</p>
${m.hinweise.length?`<div class="kasten warn"><b>Bitte ansehen</b><ul>${m.hinweise.map(h=>'<li>'+esc(h)+'</li>').join('')}</ul></div>`:''}
<h2>Versionsnotizen</h2><p>So stehen sie auf GitHub und im Update-Verlauf der App.</p><ul>${m.punkte.map(p=>'<li>'+esc(p)+'</li>').join('')}</ul>
<h2>Dateien</h2><table><tr><th>Datei</th><th>Größe</th><th>SHA-256</th></tr>${m.dateien.map(d=>zeile(esc(d.name),mb(d.groesse),'<code>'+d.sha256+'</code>')).join('')}</table>
<h2>Prüfungen</h2><table><tr><th>Gruppe</th><th>Bestanden</th><th>Übersprungen</th><th>Dauer</th></tr>${t.map(x=>zeile(esc(x.name),x.bestanden,x.uebersprungen,zeit(x.sekunden))).join('')}${zeile('<b>Zusammen</b>','<b>'+summe('bestanden')+'</b>','<b>'+summe('uebersprungen')+'</b>','')}</table>
<ul>${m.pruefungen.map(p=>'<li>'+esc(p)+'</li>').join('')}</ul>
<h2>Handbuchbilder</h2>${geaendert.length?geaendert.map(b=>`<h3>${esc(b.name)}: ${esc(b.status)}</h3><div class="paar">${b.alt?`<figure><img src="${bild(b.alt)}" alt="bisher"><figcaption>bisher</figcaption></figure>`:'<p>bisher kein Bild</p>'}<figure><img src="${bild(b.neu)}" alt="neu"><figcaption>neu</figcaption></figure></div>`).join(''):`<p>Alle ${bilder.length} Bilder neu aufgenommen, keines hat sich sichtbar geändert.</p>`}
<h2>Änderungen im Programm</h2><p>${m.commits.length} Commits seit ${esc(m.vorher)}, neuer Stand <code>${m.commit.slice(0,10)}</code></p><ul>${m.commits.map(c=>'<li>'+esc(c.titel)+'</li>').join('')}</ul>
<h2>Dauer</h2><table>${m.zeiten.map(z=>zeile(esc(z.titel),z.uebernommen?'übernommen':zeit(z.sekunden))).join('')}${zeile('<b>Gesamt</b>','<b>'+zeit(m.sekunden)+'</b>')}</table></body></html>\n`);
}
