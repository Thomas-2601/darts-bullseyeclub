// Browser-side same-origin read-only access. No remote URL or credentials.
export const localCameraAllowed=loc=>['127.0.0.1','localhost'].includes(loc?.hostname)&&loc?.protocol==='http:';
const digest=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
async function get(path,loc,request){
 if(!localCameraAllowed(loc))throw Error('Kamera-Brücke nur am lokalen Windows-PC verfügbar');
 const response=await request(path,{method:'GET',cache:'no-store',credentials:'same-origin',redirect:'error'});
 if(!response.ok)throw Error('Kamera-Brücke nicht erreichbar oder Daten geändert');
 return response.json();
}
export async function localCameraStatus(loc,request=fetch){
 const r=await get('/api/local-camera/status',loc,request);
 if(typeof r?.enabled!=='boolean'||!Array.isArray(r.journals)||!Array.isArray(r.files)||r.journals.length>100||r.files.length>200||r.journals.some(j=>!digest(j.id)||!digest(j.version)||!Number.isInteger(j.cursor)))throw Error('Ungültiger Brückenstatus');
 return r;
}
export async function localCameraJournal(j,loc,request=fetch){
 if(!digest(j?.id)||!digest(j?.version))throw Error('Ungültige Journal-ID');
 return get('/api/local-camera/journal/'+j.id+'?version='+j.version,loc,request);
}
