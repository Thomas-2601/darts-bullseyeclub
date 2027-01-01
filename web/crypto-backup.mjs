// Sicherung mit Passwort verschlüsseln (optional). PBKDF2-SHA256 (310.000 Runden) + AES-256-GCM aus WebCrypto.
// Das Passwort wird nirgends gespeichert. Ohne Passwort ist die Datei nicht lesbar – es gibt keine Wiederherstellung.
export const FORMAT='bullseyeclub-encrypted-v1';
export const MIN_PASSWORD=8,ITER=310000;
const enc=new TextEncoder(),dec=new TextDecoder();
const b64=u=>{let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode(...u.subarray(i,i+0x8000));return btoa(s);};
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function key(pw,salt,iter,usage){
  const base=await crypto.subtle.importKey('raw',enc.encode(pw.normalize('NFKC')),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:iter,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,[usage]);
}
export function isEncryptedBackup(raw){
  try{const j=typeof raw==='string'?JSON.parse(raw):raw;return j?.format===FORMAT&&typeof j.data==='string';}catch{return false;}
}
export async function encryptBackup(text,password){
  if(typeof password!=='string'||password.length<MIN_PASSWORD)throw new Error('Das Passwort braucht mindestens '+MIN_PASSWORD+' Zeichen.');
  const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
  const k=await key(password,salt,ITER,'encrypt');
  const data=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,enc.encode(text)));
  return {format:FORMAT,kdf:'PBKDF2-SHA256',iter:ITER,salt:b64(salt),iv:b64(iv),data:b64(data),hint:'Verschlüsselte BullseyeClub-Sicherung. Zum Öffnen in der App das Passwort eingeben.'};
}
export async function decryptBackup(env,password){
  const j=typeof env==='string'?JSON.parse(env):env;
  if(j?.format!==FORMAT)throw new Error('Keine verschlüsselte BullseyeClub-Sicherung.');
  if(!Number.isInteger(j.iter)||j.iter<100000||j.iter>5000000)throw new Error('Ungültige Verschlüsselungsangaben.');
  try{
    const k=await key(String(password??''),unb64(j.salt),j.iter,'decrypt');
    return dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(j.iv)},k,unb64(j.data)));
  }catch{throw new Error('Passwort falsch oder Datei beschädigt.');}
}
