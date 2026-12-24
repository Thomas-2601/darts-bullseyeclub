// Existing profile/friends are the shared player registry. Never replace IDs.
export const players=d=>[d.profile,...d.friends];
// A corrupt registry must never be silently collapsed or used to assign a match.
export function assertProfileRegistry(d){
 const fail=reason=>{throw Error('Ungültige Spielerprofile: '+reason+'. Originaldaten bleiben erhalten.');};
 if(!Array.isArray(d?.friends))fail('Freundesliste fehlt');
 const all=players(d),seen=new Set();
 for(const [i,p] of all.entries()){
  if(!p||typeof p!=='object'||Array.isArray(p)||typeof p.id!=='string'||!p.id.trim()||p.id.length>200||/[\u0000-\u001f]/.test(p.id))fail('Profil ohne gültige ID');
  if(typeof p.name!=='string'||!p.name.trim()||p.name.length>80||/[\u0000-\u001f]/.test(p.name))fail('Profil ohne gültigen Namen');
  if(seen.has(p.id))fail(i>0&&p.id===d.profile.id?'Profil-ID kollidiert mit dem eigenen Profil':'doppelte Profil-ID');
  seen.add(p.id);
 }
 return d;
}
export function createPlayer(d,name,id){
 assertProfileRegistry(d);
 name=String(name??'').trim();
 if(!name||name.length>80||players(d).some(p=>p.name.toLocaleLowerCase('de')===name.toLocaleLowerCase('de')||p.id===id)||typeof id!=='string'||!id)throw Error('Name fehlt, ist zu lang oder existiert bereits.');
 return assertProfileRegistry({...d,friends:[...d.friends,{id,name}]});
}
export function renamePlayer(d,name){
 assertProfileRegistry(d);
 name=String(name??'').trim();
 if(!name||name.length>80||d.friends.some(p=>p.name.toLocaleLowerCase('de')===name.toLocaleLowerCase('de')))throw Error('Bitte eindeutigen Spielernamen eingeben.');
 return assertProfileRegistry({...d,profile:{...d.profile,name}});
}
export function switchPlayer(d,id){
 assertProfileRegistry(d);
 if(d.profile.id===id)return d;
 if(d.active)throw Error('Bitte laufende Einheit zuerst abschließen oder ausdrücklich verwerfen. Anschließend Profil wechseln.');
 const next=d.friends.find(p=>p.id===id);
 if(!next)throw Error('Spielerprofil nicht gefunden.');
 const prefs={...(d.playerPreferences??{}),[d.profile.id]:{sparringEstimate:d.sparringEstimate??40,performanceGoals:d.performanceGoals,matchDefaults:d.matchDefaults}};
 return {...d,profile:next,friends:[...d.friends.filter(p=>p.id!==id),d.profile],playerPreferences:prefs,sparringEstimate:prefs[id]?.sparringEstimate??40,performanceGoals:prefs[id]?.performanceGoals,matchDefaults:prefs[id]?.matchDefaults};
}
export function assertSessionOwner(d,session){
 const owner=[...(d.labHistory??[]),...(d.captureJournals??[])].find(s=>s.source===session.source&&s.boardId===session.boardId&&s.sessionId===session.sessionId&&s.playerId!==d.profile.id);
 if(owner)throw Error('Diese Messsitzung gehört bereits zu einem anderen Spielerprofil. Keine Kopie angelegt.');
}
export const ownCompetitions=d=>d.competitions.filter(c=>c.playerId===d.profile.id);
export const SOURCE_LABELS={manual:'Manuelle Eingabe',own:'Eigene Kamera (Messsitzung)',autodarts:'Autodarts (Diagnose / Import vorbereitet)'};
export function setSource(d,source){
 if(!Object.hasOwn(SOURCE_LABELS,source))throw Error('Unbekannte Eingabequelle');
 return {...d,cameraSourcePreference:source};
}

export function setMatchDefaults(d,v){
 const mode=Number(v.mode),legs=Number(v.legs),sets=Number(v.sets);
 if(![101,170,201,301,501,701,901].includes(mode)||![1,2,3,4,5].includes(legs)||![1,2,3,4,5].includes(sets)||!['straight','double','master'].includes(v.start)||!['straight','double','master'].includes(v.end)||!['alternate','random','fixed','loser','winner'].includes(v.starter))throw Error('Ungültige Spielvorgaben.');
 return {...d,matchDefaults:{mode,legs,sets,start:v.start,end:v.end,starter:v.starter}};
}
