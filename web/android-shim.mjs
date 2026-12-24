// Nur in der Android-App aktiv: Blob-Downloads (Sicherungen, Exporte) laufen über die Datei-Auswahl des Handys.
if(typeof window!=='undefined'&&window.BullseyeAndroid&&typeof HTMLAnchorElement!=='undefined'){
  const orig=HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click=function(){
    if(this.download&&String(this.href).startsWith('blob:')){
      const name=this.download;
      if(/\.png$/i.test(name)&&window.BullseyeAndroid.saveBinary){
        fetch(this.href).then(r=>r.blob()).then(b=>new Promise(ok=>{const f=new FileReader();f.onload=()=>ok(String(f.result).split(',')[1]);f.readAsDataURL(b);})).then(b64=>window.BullseyeAndroid.saveBinary(name,b64,'image/png')).catch(()=>{});
        return;
      }
      fetch(this.href).then(r=>r.text()).then(t=>window.BullseyeAndroid.save(name,t)).catch(()=>{});
      return;
    }
    return orig.call(this);
  };
}
