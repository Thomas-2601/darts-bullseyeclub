import fs from 'node:fs/promises';
import {analyzeShots,compareShotAnalyses} from '../src/shot-analysis.mjs';
const paths=process.argv.slice(2).filter(x=>!x.startsWith('--single=')),singleRegion=process.argv.find(x=>x.startsWith('--single='))?.slice(9)??'unspecified';
if(paths.length<1||paths.length>2){console.error('Aufruf: node tools/analyze-session.mjs SITZUNG.json [ZWEITE-SITZUNG.json] [--single=inner|outer]');process.exit(2);}
try{const reports=[];for(const p of paths){const st=await fs.stat(p);if(!st.isFile()||st.size>4*1024*1024)throw Error('Datei zu groß');reports.push(analyzeShots(JSON.parse(await fs.readFile(p,'utf8')),{singleRegion}));}console.log(JSON.stringify({reports,comparison:reports.length===2?compareShotAnalyses(...reports):null},null,2));}catch(e){console.error('Messsitzung abgelehnt: '+e.message);process.exitCode=1;}
