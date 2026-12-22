// Stores a browser-issued directory handle, not a path string or access credential.
const DB='darts-camera-preferences-v1',STORE='preferences',KEY='video-folder';
export function isDirectoryHandle(value){return value?.kind==='directory'&&typeof value.name==='string'&&typeof value.getFileHandle==='function';}
export function createFolderStore(idb=globalThis.indexedDB){
 async function transact(mode,operation){
  if(!idb)throw Error('Dauerhafte Ordnerwahl wird von diesem Browser nicht unterstützt.');
  const db=await new Promise((resolve,reject)=>{
   const r=idb.open(DB,1);let settled=false;
   r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(STORE))r.result.createObjectStore(STORE);};
   r.onsuccess=()=>{if(settled){r.result.close();return;}settled=true;resolve(r.result);};
   r.onerror=()=>{settled=true;reject(r.error??Error('Ordnerspeicher nicht verfügbar'));};
   r.onblocked=()=>{settled=true;reject(Error('Ordnerspeicher blockiert. Andere Tabs schließen.'));};
  });
  try{return await new Promise((resolve,reject)=>{
   const tx=db.transaction(STORE,mode),request=operation(tx.objectStore(STORE));
   tx.oncomplete=()=>resolve(request.result);tx.onabort=tx.onerror=()=>reject(tx.error??request.error??Error('Ordnerspeicher fehlgeschlagen'));
  });}finally{db.close();}
 }
 return {
  async read(){const h=await transact('readonly',s=>s.get(KEY));if(h===undefined)return null;if(!isDirectoryHandle(h))throw Error('Gespeicherter Ordner ungültig. Bitte neu auswählen.');return h;},
  async write(h){if(!isDirectoryHandle(h))throw Error('Nur echte Browser-Ordnerfreigaben können gemerkt werden.');await transact('readwrite',s=>s.put(h,KEY));},
  async clear(){await transact('readwrite',s=>s.delete(KEY));}
 };
}
export async function folderPermission(handle,{request=false}={}){
 if(!isDirectoryHandle(handle))return 'unavailable';
 const method=request?'requestPermission':'queryPermission';
 if(typeof handle[method]!=='function')return 'unavailable';
 const result=await handle[method]({mode:'readwrite'});
 return ['granted','denied','prompt'].includes(result)?result:'unavailable';
}
