// Versionsstand überall setzen, Changelog-Block einfügen, generierte Dateien und Prüfsummen erneuern.
// Für ein Release „npm run release“ benutzen, das ruft bumpFiles selbst auf. Einzeln: node tools/bump-version.mjs <neue Version> <Notizdatei mit Changelog-Bullets>
// Die Datei mit den Bullets ist eine Textdatei; eine Zeile je Punkt, beginnend mit "- ".
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {ohneOffen} from './release/lib/notizen.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');

export function bumpFiles(r,ver,date,bullets){
 const p=(...x)=>path.join(r,...x);
 const cur=(()=>{const s=fs.readFileSync(p('app','web','release-safety.mjs'),'utf8');const m=s.match(/APP_VERSION='([^']+)'/);if(!m)throw Error('APP_VERSION nicht gefunden');return m[1];})();
 if(cur===ver)throw Error('Version ist schon '+ver);
 const sub=(f,from,to)=>{const q=p(f),a=fs.readFileSync(q,'utf8');if(!a.includes(from))throw Error(f+': '+from);fs.writeFileSync(q,a.split(from).join(to));};
 sub('app/web/release-safety.mjs',`APP_VERSION='${cur}'`,`APP_VERSION='${ver}'`);
 sub('app/web/index.html',cur,ver);
 sub('desktop/package.json',`"version": "${cur}"`,`"version": "${ver}"`);
 sub('desktop/INSTALLATION.md',cur,ver);
 const lock=JSON.parse(fs.readFileSync(p('desktop','package-lock.json'),'utf8'));lock.version=ver;if(lock.packages?.[''])lock.packages[''].version=ver;
 fs.writeFileSync(p('desktop','package-lock.json'),JSON.stringify(lock,null,2)+'\n');
 const [vc]=fs.readFileSync(p('android','app','build.gradle'),'utf8').match(/versionCode (\d+)/)?.slice(1)||[];
 const [a,b,c]=ver.split('.').map(Number);const code=a*10000+b*100+c;
 sub('android/app/build.gradle',`versionName "${cur}"`,`versionName "${ver}"`);
 sub('android/app/build.gradle',`versionCode ${vc}`,`versionCode ${code}`);
 const md=p('CHANGELOG.md'),changelog=ohneOffen(fs.readFileSync(md,'utf8')); // offener Abschnitt wird durch die fertige Version ersetzt
 const block=`# ${ver} – ${date}\n${bullets.trim()}\n\n`;
 fs.writeFileSync(md,block+changelog);
 const full=block+changelog;
 fs.writeFileSync(p('app','web','changelog-data.mjs'),'// Automatisch aus CHANGELOG.md erzeugt (Test prüft, dass sie aktuell ist).\nexport const CHANGELOG='+JSON.stringify(full)+';\n');
 const list=fs.readFileSync(p('SHA256SUMS.txt'),'utf8').split(/\r?\n/).filter(Boolean).map(l=>l.replace(/^[0-9a-f]{64}\s+/,''));
 fs.writeFileSync(p('SHA256SUMS.txt'),[...new Set(list)].filter(f=>fs.existsSync(p(f))).sort().map(f=>crypto.createHash('sha256').update(fs.readFileSync(p(f))).digest('hex')+'  '+f).join('\n')+'\n');
 return {version:ver,versionCode:code};
}

// Nur beim direkten Aufruf: Argumente prüfen und die Version setzen.
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [,, version, notesFile, dateArg] = process.argv;
 if(!/^\d+\.\d+\.\d+$/.test(version||''))throw Error('Version im Format x.y.z angeben');
 if(!notesFile)throw Error('Notizdatei angeben');
 const now=dateArg||new Date().toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'});
 const res=bumpFiles(root,version,now,fs.readFileSync(notesFile,'utf8'));
 console.log('Version '+res.version+' (Android-Code '+res.versionCode+') gesetzt. Jetzt npm run test:geraet, dann Build.');
}
