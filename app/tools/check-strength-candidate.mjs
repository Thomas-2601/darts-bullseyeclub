// Diagnostic only, accepts an explicitly extracted Claude engine folder.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
if(!process.argv[2])throw Error('Usage: node tools/check-strength-candidate.mjs /path/to/engine');
const {levelForVisit,targetFromProfile,adjustTarget}=await import(pathToFileURL(resolve(process.argv[2],'src/engine/strength.js')));
let allLow=0,allHigh=0,upper=0,switches=0;
for(let seed=0;seed<1000;seed++){
 const levels=Array.from({length:12},(_,i)=>levelForVisit(45,seed,i+1));
 const high=levels.filter(l=>l===4).length;
 upper+=high;if(high===0)allLow++;if(high===12)allHigh++;
 switches+=levels.slice(1).filter((l,i)=>l!==levels[i]).length;
}
console.log(JSON.stringify({target:45,seeds:1000,visits:12,allLow,allHigh,allSame:allLow+allHigh,upperFraction:upper/12000,switchFraction:switches/11000,invalidStringProfile:targetFromProfile('40','plus5'),invalidNaNAdjustment:String(adjustTarget({current:40,proposed:NaN}).target)},null,2));
