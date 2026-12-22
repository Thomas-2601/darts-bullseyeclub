import fs from 'node:fs/promises';
import {replayEvidence,LIMITS} from '../src/evidence-set.mjs';
const path=process.argv[2];if(!path){console.error('Aufruf: node tools/evidence-replay.mjs DATEI.json');process.exit(2);}
try{
 const stat=await fs.stat(path);if(!stat.isFile()||stat.size>Math.ceil(LIMITS.rawBytes*4/3)+1024*1024)throw Error('Datei zu groß oder ungültig');
 const data=JSON.parse(await fs.readFile(path,'utf8'));const report=process.argv.includes('--compare')?{schema:'darts-tracker.evidence-comparison.v1',recorded:replayEvidence(data),baseline:replayEvidence(data,{modeOverride:'baseline'}),experimental:replayEvidence(data,{modeOverride:'experimental-v1'})}:replayEvidence(data);
 console.log(JSON.stringify(report,null,2));
}catch(e){console.error('Evidenzdatei abgelehnt: '+e.message);process.exitCode=1;}
