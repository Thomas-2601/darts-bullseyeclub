// Nimmt die Handbuchbilder in Chrome ohne Fenster auf. Aufruf: node tools/release/bilder.mjs <Zielordner> [Bild,Bild]
// Zeit ist fest eingestellt und die Versionsnummer ausgeblendet, damit sich ein Bild nur ändert, wenn sich die Oberfläche ändert.
const FEST=Date.parse('2026-12-27T18:30:00.000Z'),ECHT=Date;
const zeitquelle=(fest,D)=>{const versatz=fest-D.now();return class extends D{constructor(...a){a.length?super(...a):super(D.now()+versatz);}static now(){return D.now()+versatz;}};};
globalThis.Date=zeitquelle(FEST,ECHT);
const [{app,browser,pause},{szenen},{KEY},path]=await Promise.all([import('../../desktop/test/ui/stand.mjs'),import('./szenen.mjs'),import('../../app/web/store.mjs'),import('node:path')]);
const ziel=process.argv[2],nur=process.argv[3]?.split(',');if(!ziel)throw Error('Zielordner angeben');
const VORHER=`globalThis.Date=(${zeitquelle})(${FEST},Date);Math.random=(()=>{let z=7;return()=>(z=(z*48271)%2147483647)/2147483647;})();
addEventListener('DOMContentLoaded',()=>{const e=document.createElement('style');e.textContent='.ver-chip,.upd-chip,.aside-foot{display:none!important}*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}';document.head.append(e);});`;
const B=await browser(),fehler=[];
async function aufnahme(x){
 const a=await app(),k=await B.kontext(),s=await k.seite(undefined,{...x.fenster,vorher:VORHER});
 try{
  await s.ruf('Emulation.setTimezoneOverride',{timezoneId:'Europe/Berlin'});
  await s.ruf('Page.navigate',{url:a.url+'style.css'});await s.warte("location.pathname.endsWith('style.css')&&document.readyState==='complete'");
  await s.js(`for(const [k,v] of Object.entries(${JSON.stringify({[KEY]:JSON.stringify(x.db),'bullseyeclub.welcomed':'1',...x.ls})}))localStorage.setItem(k,v)`);
  await s.lade(a.url+'#'+(x.seite??'home'));await s.warte("document.querySelector('#topinfo').innerText.includes('Verbunden')",'Autodarts verbunden');await pause(700);
  if(x.tun)await x.tun({s,a,pause});await pause(400);
  await s.warte("[...document.images].every(i=>i.complete)");await s.js('document.fonts.ready.then(()=>true)');
  if(s.fehler.length)throw Error('Fehler auf der Seite: '+s.fehler[0]);
  await s.bild(path.join(ziel,x.bild+'.png'));
 }catch(e){fehler.push(x.bild+': '+e.message.slice(0,500));}finally{await s.zu().catch(()=>{});await a.zu();}
}
const l=szenen().filter(x=>!nur||nur.includes(x.bild));for(let i=0;i<l.length;i+=6)await Promise.all(l.slice(i,i+6).map(aufnahme));
await B.zu();for(const f of fehler)console.error('FEHLER '+f);console.log(l.length-fehler.length+' von '+l.length+' Bildern aufgenommen');process.exit(fehler.length?1:0);
