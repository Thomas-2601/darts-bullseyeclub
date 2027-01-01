// Kleine Bedien-Effekte (alle per Delegation, überleben Neuaufbau der Seite). Bei „weniger Bewegung“ bleiben sie aus.
const reduced=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let lastPage='',squashKey='',menuEl=null,cfg=null;

// 1 Toggle Squash: der Schalter wird beim Umlegen kurz gestaucht, danach federt er.
function onSquashClick(e){const b=e.target.closest?.('.entry-toggles button');if(b)squashKey=b.dataset.action;}

// 2 Hold-to-confirm: Füllbalken läuft schon in app.mjs (.hold.holding). Hier nur Rückmeldung per Vibration.
function onHold(e){const b=e.target.closest?.('button[data-hold]');if(b&&navigator.vibrate)try{navigator.vibrate(12);}catch{}}

// 3 Magnetic Button: Hauptknöpfe ziehen leicht zum Zeiger.
function onMagnet(e){
  if(reduced())return;const b=e.target.closest?.('button.primary,button.full');
  document.querySelectorAll('.magnet-on').forEach(x=>{if(x!==b){x.style.transform='';x.classList.remove('magnet-on');}});
  if(!b||b.disabled)return;const r=b.getBoundingClientRect(),dx=(e.clientX-(r.left+r.width/2))/r.width,dy=(e.clientY-(r.top+r.height/2))/r.height;
  b.classList.add('magnet-on');b.style.transform=`translate(${(dx*10).toFixed(1)}px,${(dy*8).toFixed(1)}px)`;
}

// 4 Tab pill glide: eine Pille gleitet in der Seitenleiste zum gewählten Eintrag.
function glide(){
  const aside=document.querySelector('aside'),sel=document.querySelector('#nav button.selected');if(!aside)return;
  let pill=document.getElementById('navpill');
  if(!pill){pill=document.createElement('span');pill.id='navpill';pill.setAttribute('aria-hidden','true');aside.appendChild(pill);}
  if(!sel||!sel.offsetParent||innerWidth<=800){pill.style.opacity='0';return;}
  // Bezug ist der tatsächliche Positionierungs-Container der Pille (nicht immer die Seitenleiste): dessen Scroll-Stand zählt mit.
  const op=pill.offsetParent||aside,o=op.getBoundingClientRect(),r=sel.getBoundingClientRect();
  const x=r.left-o.left+(op.scrollLeft||0)-(op.clientLeft||0),y=r.top-o.top+(op.scrollTop||0)-(op.clientTop||0);
  pill.style.opacity='1';pill.style.width=r.width+'px';pill.style.height=r.height+'px';pill.style.transform=`translate(${x}px,${y}px)`;
}

// 5 Skeleton handoff: beim Seitenwechsel blendet ein Platzhalter weich in den Inhalt über.
function handoff(page){
  if(page===lastPage||reduced()){lastPage=page;return;}lastPage=page;
  const app=document.getElementById('app');if(!app)return;app.classList.remove('handoff');void app.offsetWidth;app.classList.add('handoff');setTimeout(()=>app.classList.remove('handoff'),700);
}

// 6 Button to progress: Speichern-Knöpfe füllen sich kurz, dann läuft die Aktion.
const PROGRESS=new Set(['finish-match','finish-training']);
function onProgress(e){
  const b=e.target.closest?.('button[data-action]');if(!b||!PROGRESS.has(b.dataset.action)||b.dataset.fxGo||reduced()||!e.isTrusted)return;
  e.preventDefault();e.stopImmediatePropagation();b.classList.add('progressing');b.disabled=true;
  setTimeout(()=>{b.disabled=false;b.classList.remove('progressing');b.classList.add('progress-done');b.dataset.fxGo='1';b.click();},520);
}

// 7 + 8 Suche mit Aufklappfeld; Ergebnisliste und Profilmenü öffnen sich vom Auslöser aus.
function menuAt(trigger,html,onPick){
  closeMenu();const m=document.createElement('div');m.className='fx-menu';m.setAttribute('role','menu');m.innerHTML=html;document.body.appendChild(m);
  const r=trigger.getBoundingClientRect(),w=m.offsetWidth,left=Math.min(Math.max(8,r.right-w),innerWidth-w-8);
  m.style.left=left+'px';m.style.top=(r.bottom+6)+'px';m.style.transformOrigin=`${Math.round(r.left+r.width/2-left)}px 0`;
  requestAnimationFrame(()=>m.classList.add('open'));menuEl=m;
  m.addEventListener('click',e=>{const it=e.target.closest('[data-pick]');if(it){onPick(it.dataset.pick);closeMenu();}});
  return m;
}
function closeMenu(){if(menuEl){menuEl.remove();menuEl=null;}}
function buildHeader(){
  const head=document.querySelector('main>header');if(!head||document.getElementById('fx-search'))return;
  const box=document.createElement('div');box.id='fx-search';box.innerHTML='<button type="button" class="quiet fx-search-btn" aria-label="Suchen (Taste /)">⌕</button><input type="search" placeholder="Seite suchen…" aria-label="Seite suchen" autocomplete="off">';
  head.insertBefore(box,document.getElementById('profile'));
  const input=box.querySelector('input'),btn=box.querySelector('button');
  const list=q=>{const s=q.trim().toLowerCase();return Object.entries(cfg.pages).filter(([k,t])=>!s||t.toLowerCase().includes(s)||(cfg.descriptions[k]??'').toLowerCase().includes(s)).slice(0,8);};
  const show=()=>{const items=list(input.value);if(!items.length){closeMenu();return;}menuAt(input,items.map(([k,t])=>`<button type="button" role="menuitem" data-pick="${esc(k)}"><b>${esc(t)}</b><small>${esc(cfg.descriptions[k]??'')}</small></button>`).join(''),k=>{input.value='';input.blur();box.classList.remove('open');cfg.go(k);});};
  btn.addEventListener('click',()=>{box.classList.add('open');input.focus();});
  input.addEventListener('focus',()=>{box.classList.add('open');show();});
  input.addEventListener('input',show);
  input.addEventListener('keydown',e=>{if(e.key==='Escape'){input.value='';input.blur();closeMenu();}if(e.key==='Enter'){const it=list(input.value)[0];if(it){e.preventDefault();input.value='';input.blur();closeMenu();cfg.go(it[0]);}}});
  input.addEventListener('blur',()=>setTimeout(()=>{if(!menuEl?.matches(':hover')){closeMenu();if(!input.value)box.classList.remove('open');}},150));
  const prof=document.getElementById('profile');
  if(prof&&!prof.dataset.fxMenu){prof.dataset.fxMenu='1';prof.removeAttribute('data-nav');
    prof.addEventListener('click',e=>{e.stopPropagation();if(menuEl){closeMenu();return;}const keys=['settings','equipment','help'];
      menuAt(prof,keys.map(k=>`<button type="button" role="menuitem" data-pick="${k}"><b>${esc(cfg.pages[k]??k)}</b><small>${esc(cfg.descriptions[k]??'')}</small></button>`).join(''),k=>cfg.go(k));});}
  document.addEventListener('click',e=>{if(menuEl&&!e.target.closest('.fx-menu,#profile,#fx-search'))closeMenu();});
  document.addEventListener('keydown',e=>{if(e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)){e.preventDefault();btn.click();}});
}

// 9 Velocity tilt: Kacheln neigen sich mit der Zeigergeschwindigkeit und federn zurück.
const tilt=new WeakMap();
function onTilt(e){
  if(reduced())return;const t=e.target.closest?.('.tile,[data-tilt]');
  const prev=tilt.get(document);if(prev&&prev.el!==t){prev.el.style.transform='';}
  if(!t){tilt.delete(document);return;}
  const now=performance.now(),p=prev?.el===t?prev:{el:t,x:e.clientX,y:e.clientY,t:now};
  const dt=Math.max(8,now-p.t),vx=(e.clientX-p.x)/dt,vy=(e.clientY-p.y)/dt;
  const rx=Math.max(-7,Math.min(7,-vy*6)),ry=Math.max(-7,Math.min(7,vx*6));
  t.style.transform=`perspective(600px) rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg)`;
  tilt.set(document,{el:t,x:e.clientX,y:e.clientY,t:now});
  clearTimeout(t._tt);t._tt=setTimeout(()=>{t.style.transform='';},140);
}
function onTiltLeave(e){const t=e.target.closest?.('.tile,[data-tilt]');if(t)t.style.transform='';}

// 10 Liquid Heart: Herz füllt sich wie eine Flüssigkeit (Favoriten). Markup liefert heartSvg().
export function heartSvg(on){
  return `<svg class="heart${on?' on':''}" viewBox="0 0 32 30" aria-hidden="true"><defs><clipPath id="hc${on?1:0}"><path d="M16 28 C4 19 1 13 1 9 A7.5 7.5 0 0 1 16 6 A7.5 7.5 0 0 1 31 9 C31 13 28 19 16 28Z"/></clipPath></defs><g clip-path="url(#hc${on?1:0})"><rect class="heart-bg" x="0" y="0" width="32" height="30"/><g class="liquid"><path class="wave" d="M-32 6 q8 -4 16 0 t16 0 t16 0 t16 0 t16 0 V40 H-32Z"/></g></g><path class="heart-line" d="M16 28 C4 19 1 13 1 9 A7.5 7.5 0 0 1 16 6 A7.5 7.5 0 0 1 31 9 C31 13 28 19 16 28Z"/></svg>`;
}

export function init(c){
  cfg=c;
  if(typeof document==='undefined'||typeof document.addEventListener!=='function'||typeof addEventListener!=='function'||typeof document.createElement!=='function')return;
  document.addEventListener('click',onSquashClick,true);
  document.addEventListener('click',onProgress,true);
  // Die Pille sitzt in festen Koordinaten; scrollt die Seitenleiste, muss sie neu gesetzt werden.
  for(const el of [document.querySelector('nav'),document.querySelector('aside')])el?.addEventListener('scroll',()=>requestAnimationFrame(glide),{passive:true});
  addEventListener('resize',()=>requestAnimationFrame(glide));
  document.addEventListener('pointerdown',onHold);
  document.addEventListener('pointermove',onMagnet);
  document.addEventListener('pointermove',onTilt);
  document.addEventListener('pointerout',onTiltLeave);
  addEventListener('resize',glide);
}
export function afterRender(page){
  if(!cfg||typeof document?.querySelector!=='function'||typeof document.createElement!=='function')return;
  try{buildHeader();glide();handoff(page);}catch{}
  if(squashKey){const b=document.querySelector(`.entry-toggles button[data-action="${CSS.escape(squashKey)}"]`);if(b&&!reduced()){b.classList.add('squash');setTimeout(()=>b.classList.remove('squash'),520);}squashKey='';}
}
