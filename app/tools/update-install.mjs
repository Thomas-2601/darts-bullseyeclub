// Update des PC-Programms: Installer von GitHub laden, Signatur prüfen und starten.
// Sicherheit: nur Adressen dieses Repositorys, nur Windows, und die Datei muss mit dem BullseyeClub-Zertifikat
// (fester Fingerabdruck) signiert und unverändert sein. Sonst wird nichts gestartet.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {spawn,execFile} from 'node:child_process';

export const ALLOWED_URL=/^https:\/\/github\.com\/Thomas-2601\/darts-bullseyeclub\/releases\/download\/v\d+\.\d+\.\d+\/BullseyeClub-Setup-\d+\.\d+\.\d+\.exe$/;
export const CERT_SHA1='08DEBA4F6A1B1E2BEAA5D5921FB3B558EFC03663';
export const MAX_BYTES=400*1024*1024;
// Stiller Update-Lauf: ohne Fragen installieren und danach BullseyeClub von selbst wieder starten.
export const INSTALLER_ARGS=Object.freeze(['/S','--updated','--force-run']);

// Prüft per Windows (Get-AuthenticodeSignature). Gibt {ok,reason} zurück.
export function verifySignature(file,exec=execFile){
  const q=String(file).replace(/'/g,"''");
  const ps="$s=Get-AuthenticodeSignature -LiteralPath '"+q+"';$t=if($s.SignerCertificate){$s.SignerCertificate.Thumbprint}else{''};Write-Output ($s.Status.ToString()+'|'+$t)";
  return new Promise(resolve=>{
    exec('powershell.exe',['-NoProfile','-NonInteractive','-Command',ps],{timeout:60000,windowsHide:true},(err,out)=>{
      if(err)return resolve({ok:false,reason:'Signatur konnte nicht geprüft werden'});
      const [status,thumb]=String(out).trim().split('|');
      if(String(thumb).toUpperCase()!==CERT_SHA1)return resolve({ok:false,reason:'Der Installer ist nicht mit dem BullseyeClub-Zertifikat signiert'});
      if(/HashMismatch|NotSigned/.test(status))return resolve({ok:false,reason:'Die Signatur des Installers ist ungültig'});
      resolve({ok:true});
    });
  });
}

export async function installUpdate({url,fetcher=globalThis.fetch,tmpDir=path.join(os.tmpdir(),'BullseyeClub-Update'),verify=verifySignature,launch=f=>{spawn(f,[...INSTALLER_ARGS],{detached:true,stdio:'ignore'}).unref();},platform=process.platform,onProgress=()=>{}}){
  if(platform!=='win32')throw new Error('Das automatische Update gibt es nur unter Windows.');
  if(typeof url!=='string'||!ALLOWED_URL.test(url))throw new Error('Diese Adresse ist nicht erlaubt.');
  const r=await fetcher(url,{redirect:'follow'});
  if(!r.ok)throw new Error('Download fehlgeschlagen ('+r.status+')');
  const len=Number(r.headers.get('content-length')||0);
  if(len>MAX_BYTES)throw new Error('Datei zu groß');
  let buf;
  if(r.body?.getReader){
    const rd=r.body.getReader(),parts=[];let got=0;
    for(;;){const {done,value}=await rd.read();if(done)break;got+=value.length;if(got>MAX_BYTES)throw new Error('Datei zu groß');parts.push(value);onProgress({phase:'download',received:got,total:len});}
    buf=Buffer.concat(parts);
  }else buf=Buffer.from(await r.arrayBuffer());
  onProgress({phase:'download',received:buf.length,total:len||buf.length});
  if(buf.length>MAX_BYTES||buf.length<1024*1024)throw new Error('Unerwartete Dateigröße');
  if(buf[0]!==0x4d||buf[1]!==0x5a)throw new Error('Keine Programmdatei');
  await fs.rm(tmpDir,{recursive:true,force:true});await fs.mkdir(tmpDir,{recursive:true});
  const file=path.join(tmpDir,path.basename(new URL(url).pathname));
  await fs.writeFile(file,buf);
  onProgress({phase:'verify',received:buf.length,total:buf.length});
  const v=await verify(file);
  if(!v.ok){await fs.rm(tmpDir,{recursive:true,force:true});throw new Error(v.reason);}
  launch(file);
  return {file,bytes:buf.length};
}
