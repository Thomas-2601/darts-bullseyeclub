import {normalizeLabSession,LAB_SCHEMA} from './performance-lab.mjs';
// Private interchange; intentionally not a vendor format. Exact header and one session per file.
export const LAB_CSV_HEADER='source,sessionId,revision,boardId,calibrationId,equipmentId,startedAt,endedAt,eventId,visitId,dartNo,capturedAt,hit,target,xMm,yMm,targetXMm,targetYMm';
export const labCsvTemplate=()=>LAB_CSV_HEADER+'\r\n';
function parse(raw){
 if(typeof raw!=='string'||raw.length>2_000_000)throw Error('CSV maximal 2 Millionen Zeichen');
 raw=raw.replace(/^\uFEFF/,'');const rows=[];let row=[],cell='',quoted=false,closed=false;
 const push=()=>{row.push(cell);cell='';closed=false;};
 const line=()=>{push();rows.push(row);row=[];if(rows.length>3001)throw Error('CSV maximal 3000 Darts');};
 for(let i=0;i<raw.length;i++){
  const c=raw[i];
  if(quoted){if(c==='"'){if(raw[i+1]==='"'){cell+='"';i++;}else{quoted=false;closed=true;}}else cell+=c;continue;}
  if(c===','){push();continue;}
  if(c==='\n'||c==='\r'){if(c==='\r'&&raw[i+1]==='\n')i++;line();continue;}
  if(closed)throw Error('Ungültiges Zeichen nach CSV-Anführungszeichen');
  if(c==='"'){if(cell)throw Error('Ungültiges Anführungszeichen');quoted=true;}else cell+=c;
 }
 if(quoted)throw Error('CSV-Anführungszeichen nicht geschlossen');
 if(row.length||cell||closed)line();
 return rows;
}
const integer=s=>{if(!/^\d+$/.test(s)||!Number.isSafeInteger(+s))throw Error('Ganzzahl erwartet');return +s;};
const number=s=>{if(!/^-?(?:\d+(?:\.\d+)?|\.\d+)$/.test(s)||!Number.isFinite(+s))throw Error('Dezimalzahl mit Punkt erwartet');return +s;};
const point=(x,y)=>{if(x===''&&y==='')return null;if(!x||!y)throw Error('Koordinaten nur als vollständiges Paar');return {x:number(x),y:number(y)};};
export function importLabCsv(raw,{playerId}={}){
 const [header,...rows]=parse(raw);
 if(header?.length!==18||header.join(',')!==LAB_CSV_HEADER||!rows.length||rows.some(r=>r.length!==18))throw Error('CSV-Header oder Spalten stimmen nicht mit der Vorlage überein');
 const m=rows[0].slice(0,8);
 if(rows.some(r=>!m.every((x,i)=>r[i]===x)))throw Error('CSV darf nur eine Sitzung und Revision enthalten');
 const [source,sessionId,revision,boardId,calibrationId,equipmentId,startedAt,endedAt]=m;
 const darts=rows.map(r=>({id:r[8],visitId:r[9],dartNo:integer(r[10]),capturedAt:r[11],hit:r[12],target:r[13]||null,position:point(r[14],r[15]),targetPosition:point(r[16],r[17])}));
 return normalizeLabSession({schema:LAB_SCHEMA,coordinates:'board-mm-x-right-y-down',source,sessionId,revision:integer(revision),boardId,calibrationId,equipmentId,startedAt,endedAt,darts},{playerId});
}
