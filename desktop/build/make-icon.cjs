// Läuft mit Electron: erzeugt build-res/icon.ico (PNG-Einträge 256/64/48/32/16) aus dem Logo.
const {app,nativeImage}=require('electron');const fs=require('fs');const path=require('path');
app.whenReady().then(()=>{
  const src=nativeImage.createFromPath(path.join(__dirname,'..','..','app','web','icon-512.png'));
  const sizes=[256,64,48,32,16],pngs=sizes.map(s=>src.resize({width:s,height:s,quality:'best'}).toPNG());
  const head=Buffer.alloc(6);head.writeUInt16LE(1,2);head.writeUInt16LE(sizes.length,4);
  let off=6+16*sizes.length;const dir=[];
  sizes.forEach((s,i)=>{const e=Buffer.alloc(16);e[0]=s===256?0:s;e[1]=s===256?0:s;e.writeUInt16LE(1,4);e.writeUInt16LE(32,6);e.writeUInt32LE(pngs[i].length,8);e.writeUInt32LE(off,12);off+=pngs[i].length;dir.push(e);});
  fs.mkdirSync(path.join(__dirname,'..','build-res'),{recursive:true});
  fs.writeFileSync(path.join(__dirname,'..','build-res','icon.ico'),Buffer.concat([head,...dir,...pngs]));
  app.quit();
});
