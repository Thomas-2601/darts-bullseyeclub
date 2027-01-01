// Kleine SVG-Diagramme ohne Fremdbibliothek. Alle Elemente mit data-tip zeigen beim Darüberfahren/Tippen einen Hinweis.
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const nice=(max)=>{if(max<=0)return 1;const p=10**Math.floor(Math.log10(max)),n=max/p;return (n<=1?1:n<=2?2:n<=5?5:10)*p;};
const fmt=n=>(Math.round(n*10)/10).toString().replace('.',',');

// Liniendiagramm. series: [{name,color,points:[{x:0..n-1 Index,y,tip}]}], labels: Beschriftung je Index.
export function lineChart({series,labels=[],unit='',w=720,h=260,max:fest=null}){
  const pad={l:44,r:14,t:14,b:30},iw=w-pad.l-pad.r,ih=h-pad.t-pad.b;
  const all=series.flatMap(s=>s.points.map(p=>p.y));if(!all.length)return empty();
  const max=fest??nice(Math.max(...all)*1.05),n=Math.max(1,...series.map(s=>s.points.length),labels.length);
  const X=i=>pad.l+(n<=1?iw/2:i*iw/(n-1)),Y=v=>pad.t+ih-(v/max)*ih;
  let g='';for(let k=0;k<=4;k++){const v=max*k/4,y=Y(v);g+=`<line x1="${pad.l}" x2="${w-pad.r}" y1="${y}" y2="${y}" class="ch-grid"/><text x="${pad.l-6}" y="${y+4}" class="ch-axis" text-anchor="end">${fmt(v)}</text>`;}
  const step=Math.ceil(n/8);let xl='';for(let i=0;i<n;i+=step)if(labels[i]!==undefined)xl+=`<text x="${X(i)}" y="${h-8}" class="ch-axis" text-anchor="middle">${esc(labels[i])}</text>`;
  const lines=series.map(s=>{
    const d=s.points.map((p,i)=>(i?'L':'M')+X(p.x).toFixed(1)+' '+Y(p.y).toFixed(1)).join(' ');
    const dots=s.points.map(p=>`<circle cx="${X(p.x).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="${s.dots===false?0:3.5}" fill="${s.color}" class="ch-dot" data-tip="${esc(p.tip??(s.name+': '+fmt(p.y)+unit))}"/>`+(s.dots===false?`<circle cx="${X(p.x).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="9" fill="transparent" data-tip="${esc(p.tip??'')}"/>`:'')).join('');
    return `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.width??2}" ${s.dash?'stroke-dasharray="5 4"':''}/>${dots}`;
  }).join('');
  const legend=series.map(s=>`<span class="ch-key"><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('');
  return `<div class="chart"><svg viewBox="0 0 ${w} ${h}" role="img" class="ch">${g}${xl}${lines}</svg><div class="ch-legend">${legend}</div></div>`;
}

// Balkendiagramm. bars: [{label,value,tip,color?}]
export function barChart({bars,unit='',w=720,h=240,max:fixedMax}){
  if(!bars.length)return empty();
  const pad={l:40,r:10,t:12,b:34},iw=w-pad.l-pad.r,ih=h-pad.t-pad.b;
  const max=fixedMax??nice(Math.max(1,...bars.map(b=>b.value))*1.05),bw=iw/bars.length;
  let g='';for(let k=0;k<=4;k++){const v=max*k/4,y=pad.t+ih-(v/max)*ih;g+=`<line x1="${pad.l}" x2="${w-pad.r}" y1="${y}" y2="${y}" class="ch-grid"/><text x="${pad.l-6}" y="${y+4}" class="ch-axis" text-anchor="end">${fmt(v)}</text>`;}
  const step=Math.ceil(bars.length/16);
  const rects=bars.map((b,i)=>{const bh=(b.value/max)*ih,x=pad.l+i*bw+bw*0.12,y=pad.t+ih-bh;
    return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(bw*0.76).toFixed(1)}" height="${Math.max(0,bh).toFixed(1)}" rx="3" fill="${b.color??'var(--accent)'}" class="ch-bar" data-tip="${esc(b.tip??(b.label+': '+fmt(b.value)+unit))}"/>`+(bars.length<=20&&b.value>0?`<text x="${(x+bw*0.38).toFixed(1)}" y="${(y-4).toFixed(1)}" class="ch-val" text-anchor="middle">${fmt(b.value)}</text>`:'')+(i%step===0?`<text x="${(x+bw*0.38).toFixed(1)}" y="${h-12}" class="ch-axis" text-anchor="middle">${esc(b.label)}</text>`:'');}).join('');
  return `<div class="chart"><svg viewBox="0 0 ${w} ${h}" role="img" class="ch">${g}${rects}</svg></div>`;
}

const ORDER=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
function arc(cx,cy,r0,r1,a0,a1){
  const p=(r,a)=>[cx+r*Math.sin(a),cy-r*Math.cos(a)];
  const [x0,y0]=p(r1,a0),[x1,y1]=p(r1,a1),[x2,y2]=p(r0,a1),[x3,y3]=p(r0,a0);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r1} ${r1} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}A${r0} ${r0} 0 0 0 ${x3.toFixed(2)} ${y3.toFixed(2)}Z`;
}
// Heatmap auf dem Dartboard. counts: {T20:5,S20:9,D16:2,SB:1,DB:0,MISS:3}
export function boardHeat(counts,{size=420}={}){
  const total=Object.values(counts).reduce((a,b)=>a+b,0);if(!total)return empty('Noch keine Treffer erfasst.');
  const max=Math.max(1,...Object.entries(counts).filter(([k])=>k!=='MISS').map(([,v])=>v));
  const c=size/2,R={bull:0.045,sbull:0.105,t0:0.58,t1:0.65,d0:0.93,d1:1.0},sc=c*0.82;
  const col=n=>n?`color-mix(in srgb, var(--accent) ${Math.round(18+82*Math.sqrt(n/max))}%, var(--surface))`:'color-mix(in srgb, var(--line) 70%, var(--surface))';
  const tip=(k,label)=>{const n=counts[k]??0;return label+': '+n+' Treffer ('+(100*n/total).toFixed(1).replace('.',',')+' %)';};
  let paths='';
  ORDER.forEach((num,i)=>{
    const a0=(i-0.5)*Math.PI/10,a1=(i+0.5)*Math.PI/10;
    const ring=(k,r0,r1,label)=>`<path d="${arc(c,c,r0*sc,r1*sc,a0,a1)}" fill="${col(counts[k]??0)}" class="ch-seg" data-tip="${esc(tip(k,label))}"/>`;
    paths+=ring('S'+num,R.sbull,R.t0,'Single '+num)+ring('T'+num,R.t0,R.t1,'Triple '+num)+ring('S'+num,R.t1,R.d0,'Single '+num)+ring('D'+num,R.d0,R.d1,'Double '+num);
    const am=i*Math.PI/10,num_=(k,rad)=>{const n=counts[k]??0;return n?'<text x="'+(c+sc*rad*Math.sin(am)).toFixed(1)+'" y="'+(c-sc*rad*Math.cos(am)+3).toFixed(1)+'" class="ch-count" text-anchor="middle">'+n+'</text>':'';};
    paths+=num_('S'+num,0.79)+num_('T'+num,0.615)+num_('D'+num,0.965);
    const lx=c+(sc*1.13)*Math.sin(i*Math.PI/10),ly=c-(sc*1.13)*Math.cos(i*Math.PI/10);
    paths+=`<text x="${lx.toFixed(1)}" y="${(ly+4).toFixed(1)}" class="ch-num" text-anchor="middle">${num}</text>`;
  });
  paths+=`<circle cx="${c}" cy="${c}" r="${R.sbull*sc}" fill="${col(counts.SB??0)}" class="ch-seg" data-tip="${esc(tip('SB','Single Bull'))}"/><circle cx="${c}" cy="${c}" r="${R.bull*sc}" fill="${col(counts.DB??0)}" class="ch-seg" data-tip="${esc(tip('DB','Bullseye'))}"/>`;
  const miss=counts.MISS??0;
  return `<div class="chart board-heat"><svg viewBox="0 0 ${size} ${size}" role="img" class="ch ch-board">${paths}</svg><div class="ch-legend"><span class="ch-key"><i style="background:var(--accent)"></i>viele Treffer</span><span class="ch-key"><i style="background:var(--field);border:1px solid var(--line)"></i>keine</span><span class="ch-key">Fehlwürfe: ${miss}</span><span class="ch-key">Gesamt: ${total} Darts</span></div></div>`;
}
// Streudiagramm der Abweichungen vom Zielmittelpunkt (mm). points: [{dx,dy}], mean: {x,y}
export function scatterChart({points,mean,size=380,range=60,label=''}){
  if(!points.length)return empty();
  const c=size/2,S=(c-14)/range,P=(v)=>c+v*S;
  let g='';for(const r of [10,20,40,60].filter(r=>r<=range)){g+=`<circle cx="${c}" cy="${c}" r="${r*S}" fill="none" class="ch-grid"/><text x="${c+r*S*0.71+2}" y="${c-r*S*0.71}" class="ch-axis">${r} mm</text>`;}
  g+=`<line x1="${c}" x2="${c}" y1="8" y2="${size-8}" class="ch-grid"/><line x1="8" x2="${size-8}" y1="${c}" y2="${c}" class="ch-grid"/><circle cx="${c}" cy="${c}" r="4" fill="none" stroke="var(--accent)" stroke-width="1.5"/>`;
  const dots=points.map(p=>{const x=Math.max(8,Math.min(size-8,P(p.dx))),y=Math.max(8,Math.min(size-8,P(-p.dy)));return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="var(--series-2)" fill-opacity=".75" class="ch-dot" data-tip="${esc(Math.round(Math.hypot(p.dx,p.dy))+' mm vom Ziel ('+Math.round(p.dx)+' / '+Math.round(p.dy)+')')}"/>`;}).join('');
  const m=mean?`<circle cx="${P(mean.x).toFixed(1)}" cy="${P(-mean.y).toFixed(1)}" r="7" fill="none" stroke="var(--accent)" stroke-width="2.5" data-tip="${esc('Mittelwert: '+Math.round(mean.x)+' / '+Math.round(mean.y)+' mm')}"/>`:'';
  return `<div class="chart"><svg viewBox="0 0 ${size} ${size}" role="img" class="ch ch-board" aria-label="${esc(label)}">${g}${dots}${m}</svg></div>`;
}
// Ganzes Dartboard mit jedem einzelnen Dart als Punkt (x,y in mm, Mitte = Bull, y nach oben).
// points: [{x,y,tip,age:0..1 (1 = neu),hit:boolean,highlight?:true}] ; target: Zielfeld wird umrandet (z. B. 'T20')
export function boardDots({points,target=null,size=520}){
  const c=size/2,sc=c*0.84/170,P=(v)=>c+v*sc;
  const ring=(r0,r1,a0,a1)=>arc(c,c,r0*sc,r1*sc,a0,a1);
  let g='';
  ORDER.forEach((num,i)=>{
    const a0=(i-0.5)*Math.PI/10,a1=(i+0.5)*Math.PI/10,dark=i%2===0;
    const fill=dark?'color-mix(in srgb, var(--line) 85%, var(--surface))':'color-mix(in srgb, var(--line) 40%, var(--surface))',acc=dark?'color-mix(in srgb, var(--accent) 38%, var(--surface))':'color-mix(in srgb, var(--accent) 20%, var(--surface))';
    const isT=target&&Number(String(target).slice(1))===num;
    g+=`<path d="${ring(15.9,99,a0,a1)}" fill="${fill}"/><path d="${ring(99,107,a0,a1)}" fill="${acc}"/><path d="${ring(107,162,a0,a1)}" fill="${fill}"/><path d="${ring(162,170,a0,a1)}" fill="${acc}"/>`;
    if(isT){const r=target[0]==='T'?[99,107]:target[0]==='D'?[162,170]:[107,162];g+=`<path d="${ring(r[0],r[1],a0,a1)}" fill="none" stroke="var(--accent)" stroke-width="2.5"/>`;}
    const lx=c+(170*1.1*sc)*Math.sin(i*Math.PI/10),ly=c-(170*1.1*sc)*Math.cos(i*Math.PI/10);
    g+=`<text x="${lx.toFixed(1)}" y="${(ly+4).toFixed(1)}" class="ch-num" text-anchor="middle">${num}</text>`;
  });
  g+=`<circle cx="${c}" cy="${c}" r="${15.9*sc}" fill="color-mix(in srgb, var(--accent) 30%, var(--surface))"/><circle cx="${c}" cy="${c}" r="${6.35*sc}" fill="color-mix(in srgb, var(--accent) 60%, var(--surface))"/>`;
  if(target==='DB'||target==='SB')g+=`<circle cx="${c}" cy="${c}" r="${(target==='DB'?6.35:15.9)*sc}" fill="none" stroke="var(--accent)" stroke-width="2.5"/>`;
  const dots=points.map(p=>{const x=P(p.x),y=P(-p.y);if(!Number.isFinite(x)||!Number.isFinite(y))return '';
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="${p.hit?'var(--accent)':'var(--series-2)'}" fill-opacity="${(0.3+0.7*(p.age??1)).toFixed(2)}" stroke="var(--bg)" stroke-width="1.2" class="ch-dot" data-tip="${esc(p.tip??'')}"/>`;}).join('');
  return `<div class="chart"><svg viewBox="0 0 ${size} ${size}" role="img" class="ch ch-board" aria-label="Alle Darts auf dem Dartboard">${g}${dots}</svg><div class="ch-legend"><span class="ch-key"><i style="background:var(--accent)"></i>Ziel getroffen</span><span class="ch-key"><i style="background:var(--series-2)"></i>daneben</span><span class="ch-key">kräftig = neu, blass = alt</span><span class="ch-key">${points.length} Darts</span></div></div>`;
}
function empty(t='Noch keine Daten für dieses Diagramm.'){return `<p class="muted ch-empty">${esc(t)}</p>`;}

// Tooltip: ein Element, per Delegation gesteuert.
export function installTooltips(doc=document){
  if(doc.__chTip||typeof doc.createElement!=='function'||!doc.body?.appendChild||typeof doc.addEventListener!=='function')return;doc.__chTip=true;
  const tip=doc.createElement('div');tip.id='chart-tip';tip.setAttribute('role','tooltip');tip.hidden=true;doc.body.appendChild(tip);
  const show=(e)=>{const t=e.target.closest?.('[data-tip]');if(!t||!t.dataset.tip){tip.hidden=true;return;}tip.textContent=t.dataset.tip;tip.hidden=false;const x=Math.min(e.clientX+14,innerWidth-tip.offsetWidth-8),y=Math.max(8,e.clientY-tip.offsetHeight-12);tip.style.left=x+'px';tip.style.top=y+'px';};
  doc.addEventListener('mousemove',show);doc.addEventListener('focusin',e=>{const t=e.target.closest?.('.help[data-tip]');if(!t)return;const r=t.getBoundingClientRect();show({target:t,clientX:r.left,clientY:r.bottom});});doc.addEventListener('focusout',()=>{tip.hidden=true;});doc.addEventListener('click',show);doc.addEventListener('mouseleave',()=>{tip.hidden=true;});
}
