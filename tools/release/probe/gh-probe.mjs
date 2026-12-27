// Nachgebautes „gh“ für Probelauf und Tests: speichert Releases in einem Ordner statt bei GitHub und versteht genau die Aufrufe aus veroeffentlichen.mjs.
// Unbekannte Aufrufe und Schalter sind Fehler, damit die Nachbildung nichts durchwinkt. GH_PROBE_FEHLER=upload|ci|digest baut Störungen ein.
import fs from 'node:fs';import path from 'node:path';import {execFileSync} from 'node:child_process';import {sha} from '../lib/werkzeug.mjs';
const D=process.env.GH_PROBE,FERN=process.env.GH_PROBE_FERN,STOER=process.env.GH_PROBE_FEHLER??'';if(!D||!FERN)throw Error('GH_PROBE und GH_PROBE_FERN fehlen');
const f=path.join(D,'releases.json'),l=fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):[],sichern=()=>{fs.mkdirSync(D,{recursive:true});fs.writeFileSync(f,JSON.stringify(l,null,1));};
const ende=(t,c=1)=>{(c?process.stderr:process.stdout).write(t+'\n');process.exit(c);},git=(...a)=>execFileSync('git',['-C',FERN,...a],{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
const MIT={'--repo':1,'--title':1,'--notes-file':1,'--json':1,'--target':1,'--workflow':1,'--commit':1,'--jq':1},OHNE=['--draft','--draft=false','--latest','--clobber'],o={},pos=[];
for(let i=2;i<process.argv.length;i++){const a=process.argv[i];if(MIT[a])o[a]=process.argv[++i];else if(OHNE.includes(a))o[a]=true;else if(a.startsWith('--'))ende('unknown flag: '+a);else pos.push(a);}
const [a,b,tag,...dateien]=pos,r=l.find(x=>x.tagName===tag),einmal=n=>{const m=path.join(D,'gestoert-'+n);if(!STOER.split(',').includes(n)||fs.existsSync(m))return false;fs.mkdirSync(D,{recursive:true});fs.writeFileSync(m,'');return true;};
fs.mkdirSync(D,{recursive:true});fs.appendFileSync(path.join(D,'aufrufe.txt'),process.argv.slice(2).map(x=>path.isAbsolute(x)?path.basename(x):x).join(' ')+'\n');
if(a==='api'){const n=l.filter(x=>!x.isDraft).at(-1);n?ende(n.tagName,0):ende('gh: Not Found (HTTP 404)');}
if(a==='run'&&b==='list')ende(JSON.stringify([{status:'completed',conclusion:STOER.includes('ci')?'failure':'success',url:'probe://ci'}]),0);
if(a!=='release')ende('unknown command '+a);
if(b==='view'){if(!r)ende('release not found');ende(JSON.stringify(r),0);}
if(b==='create'){if(r)ende('a release with the same tag name already exists');if(!o['--draft'])ende('Probe erlaubt nur Entwürfe');l.push({tagName:tag,name:o['--title'],body:fs.readFileSync(o['--notes-file'],'utf8'),isDraft:true,targetCommitish:'main',assets:[],url:'probe://'+tag});sichern();ende('ok',0);}
if(b==='upload'){if(!r)ende('release not found');fs.mkdirSync(path.join(D,tag),{recursive:true});
 for(const [i,d] of dateien.entries()){if(i&&einmal('upload'))ende('connection reset by peer');const n=path.basename(d),z=path.join(D,tag,n);fs.copyFileSync(d,z);r.assets=r.assets.filter(x=>x.name!==n);
  r.assets.push({name:n,size:fs.statSync(z).size,state:'uploaded',digest:'sha256:'+(STOER.includes('digest')?'0'.repeat(64):sha(fs.readFileSync(z))),url:'https://github.com/'+o['--repo']+'/releases/download/'+tag+'/'+n});sichern();}ende('ok',0);}
if(b==='edit'){if(!r)ende('release not found');if(!o['--draft=false']||!o['--target'])ende('unerwarteter Aufruf');git('cat-file','-e',o['--target']+'^{commit}');git('tag',tag,o['--target']);r.isDraft=false;r.targetCommitish=o['--target'];l.splice(l.indexOf(r),1);l.push(r);sichern();ende('ok',0);}
ende('unknown command release '+b);
