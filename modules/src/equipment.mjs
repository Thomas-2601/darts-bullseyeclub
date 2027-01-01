const str=(x,n,max=80,optional=false)=>{if(optional&&(x==null||x===''))return '';if(typeof x!=='string'||!x.trim()||x.trim().length>max||/[\u0000-\u001f]/.test(x))throw Error('Ungültig: '+n);return x.trim();};
const iso=x=>{if(typeof x!=='string'||!Number.isFinite(Date.parse(x)))throw Error('Ungültiger Zeitpunkt');return new Date(x).toISOString();};
export function createEquipment({id,playerId,name,weightGrams,barrel='',shaft='',flight='',point='',notes='',createdAt}={}){
 if(weightGrams!==null&&weightGrams!==undefined&&(!Number.isFinite(weightGrams)||weightGrams<5||weightGrams>50))throw Error('Gewicht 5–50 g, oder unbekannt');
 return {schemaVersion:1,id:str(id,'ID',100),playerId:str(playerId,'Spieler',100),name:str(name,'Name'),weightGrams:weightGrams??null,barrel:str(barrel,'Barrel',100,true),shaft:str(shaft,'Shaft',100,true),flight:str(flight,'Flight',100,true),point:str(point,'Spitze',100,true),notes:str(notes,'Notiz',500,true),createdAt:iso(createdAt),archivedAt:null};
}
export function addEquipment(list,e){
 if(!Array.isArray(list)||list.length>=100||list.some(a=>a.id===e.id))throw Error('Ausrüstungslimit oder doppelte ID');
 const c=createEquipment(e);
 if(JSON.stringify(c)!==JSON.stringify(e))throw Error('Nicht kanonisches Setup');
 return [...list,c];
}
export function archiveEquipment(list,id,{playerId,at}={}){
 const x=list.find(e=>e.id===id&&e.playerId===playerId);
 if(!x||x.archivedAt||Date.parse(at)<Date.parse(x.createdAt))throw Error('Setup nicht verfügbar');
 return list.map(e=>e===x?{...e,archivedAt:iso(at)}:e);
}
export function equipmentUsage(setups,latestSessions,{playerId}={}){
 const owned=setups.filter(e=>e.playerId===playerId);
 const sessions=latestSessions.filter(s=>s.playerId===playerId&&s.source!=='demo');
 return {setups:owned.map(e=>({...e,sessions:sessions.filter(s=>s.equipmentId===e.id).length,darts:sessions.filter(s=>s.equipmentId===e.id).reduce((n,s)=>n+s.darts.length,0)})),unregistered:[...new Set(sessions.filter(s=>!owned.some(e=>e.id===s.equipmentId)).map(s=>s.equipmentId))]};
}
