// Nur in der Android-App aktiv: Blob-Downloads (Sicherungen, Exporte) laufen über die Datei-Auswahl des Handys.
if(typeof window!=='undefined'&&window.BullseyeAndroid&&typeof HTMLAnchorElement!=='undefined'){
  const orig=HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click=function(){
    if(this.download&&String(this.href).startsWith('blob:')){
      const name=this.download;
      fetch(this.href).then(r=>r.text()).then(t=>window.BullseyeAndroid.save(name,t)).catch(()=>{});
      return;
    }
    return orig.call(this);
  };
}
