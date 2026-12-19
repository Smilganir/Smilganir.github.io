(()=>{
 'use strict';
 const en=document.documentElement.lang==='en', t=(he,english)=>en?english:he;
 const day=iso=>Date.parse(`${iso}T00:00:00Z`), locale=t('he-IL','en-GB');
 const count=new Intl.NumberFormat(locale,{maximumFractionDigits:1});
 const shortDate=new Intl.DateTimeFormat(locale,{day:'numeric',month:'numeric',year:'numeric',timeZone:'UTC'});
 const formDate=iso=>shortDate.format(day(iso));
 const rows=D.g.flatMap((g,i)=>{
  const vote=voteRows[i],yes=vote?.[0];
  if(!g.e||!Number.isInteger(yes)||yes<0||yes>120||!(day(g.e)>day(g.s)))return [];
  return [{g,i,vote,yes,pct:100*yes/120,years:(day(g.e)-day(g.s))/86400000/365.2425}];
 });
 if(rows.length<2)return;
 const mean=(attr)=>rows.reduce((s,r)=>s+r[attr],0)/rows.length;
 const a=mean('pct'),b=mean('years'), dx=rows.map(q=>q.pct-a),dy=rows.map(q=>q.years-b);
 const ssx=dx.reduce((s,v)=>s+v*v,0),ssy=dy.reduce((s,v)=>s+v*v,0),xy=dx.reduce((s,v,i)=>s+v*dy[i],0),r=xy/Math.sqrt(ssx*ssy),slope=xy/ssx;
 const govTitle=q=>t(`ממשלה ${q.g.n}`,`Government ${q.g.n}`);
 const people=q=>en?(EN_NAMES[q.g.pm[0]]??''):(D.p[q.g.pm[0]]?.[0]??'');
 const colors={right:B2.right,center:B2.center,left:B2.left};
 const blocs={right:t('ימין','Right'),center:t('מרכז','Center'),left:t('שמאל','Left')};
 const esc=s=>String(s).replace(/[&<>\"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const svgNS='http://www.w3.org/2000/svg';
 const title=t('תמיכה בהשבעה ומשך כהונה','Investiture support and time in office');
 const marksTitle=t('תרשים פיזור: תמיכה בהשבעה מול משך כהונה','Scatter plot: investiture support versus time in office');
 const dialog=document.createElement('dialog');dialog.id='investiture-scatter';dialog.className='gov-summary investiture-scatter';dialog.dir=t('rtl','ltr');dialog.setAttribute('aria-labelledby','investiture-scatter-title');dialog.setAttribute('aria-describedby','investiture-scatter-subtitle');
 dialog.innerHTML=`<header class="gov-summary-bar"><h2 id="investiture-scatter-title">${title}</h2><form method="dialog"><button class="gov-summary-close" autofocus>${t('סגירה','Close')}</button></form></header>
  <div class="gov-summary-body"><p id="investiture-scatter-subtitle" class="scatter-subtitle"><bdi dir="ltr">r = ${r.toFixed(2)}</bdi><span>${Math.abs(r)<.1?t('כמעט אין מתאם ליניארי','Almost no linear correlation'):t('מתאם ליניארי','Linear correlation')} · ${t(`${rows.length} ממשלות שסיימו לכהן`,`${rows.length} completed governments`)}</span></p>
  <div class="scatter-layout"><div class="scatter-main"><p class="scatter-axis-y">${t('משך כהונה (שנים)','Time in office (years)')}</p><div class="scatter-plot"></div><p class="scatter-axis-x">${t('תמיכה בהשבעה (% מתוך 120 מושבים)','Investiture support (% of 120 seats)')}</p><div class="scatter-key" aria-label="${t('גוש הממשלה','Government bloc')}">${Object.keys(blocs).map(k=>`<span><i style="--scatter-bloc:${colors[k]}"></i>${blocs[k]}</span>`).join('')}</div></div>
  <aside class="scatter-side" aria-label="${t('פרטי ממשלה','Government details')}"><label for="investiture-scatter-picker">${t('בחירה לפי מספר ממשלה','Choose by government number')}</label><select id="investiture-scatter-picker"><option value="">${t('בחרו ממשלה','Choose a government')}</option>${rows.map(q=>`<option value="${q.g.n}">${govTitle(q)}</option>`).join('')}</select><div class="scatter-preview" aria-live="polite"></div></aside></div>
  <p class="scatter-note">${t('ממשלה 38 עדיין מכהנת ואינה נכללת. הקו המקווקו הוא קו מגמה ליניארי.','Government 38 is still in office and is excluded. The dashed line is a linear trend.')}</p></div>`;
 document.body.append(dialog);
 const plot=dialog.querySelector('.scatter-plot'), picker=dialog.querySelector('select'), detail=dialog.querySelector('.scatter-preview');
 let opener=null,active=null,points=[],svg=null,renderWidth=0,navigating=false,pressed=null,lastPointer=0;
 const selected=n=>rows.find(q=>q.g.n===Number(n));
 const preciseDates=q=>t(`${formDate(q.g.s)} עד ${formDate(q.g.e)}`,`${formDate(q.g.s)} to ${formDate(q.g.e)}`);
 function markerText(q){return `${govTitle(q)} · ${count.format(q.pct)}% · ${count.format(q.years)} ${t('שנים','years')}`;}
 function buildPlot(){
  if(!dialog.open)return;
  const W=Math.floor(plot.clientWidth);if(W<140||W===renderWidth)return;renderWidth=W;
  const small=W<390, low=window.innerHeight<=460, H=low?205:small?257:318,L=32,R=W-16,T=12,B=H-24;
  const xmin=45,xmax=76,ymax=5.35,x=v=>L+(v-xmin)*(R-L)/(xmax-xmin),y=v=>B-v*(B-T)/ymax;
  const set=rows.map(q=>({...q,x:x(q.pct),y:y(q.years)}));points=set;
  const trend=v=>b+slope*(v-a),lo=Math.min(...rows.map(q=>q.pct)),hi=Math.max(...rows.map(q=>q.pct));
  const ticksY=[0,1,2,3,4,5].map(v=>`<line x1="${L}" x2="${R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L-6}" y="${y(v)+3.8}" text-anchor="end">${v}</text>`).join('');
  const ticksX=[45,50,55,60,65,70,75].map(v=>`<line x1="${x(v)}" x2="${x(v)}" y1="${B}" y2="${B+4}"/><text x="${x(v)}" y="${B+17}" text-anchor="middle">${v}%</text>`).join('');
  const bubble=q=>{const near=Math.min(...set.filter(o=>o.i!==q.i).map(o=>Math.hypot(o.x-q.x,o.y-q.y)));return Math.min(small?7.05:8.3,Math.max(small?4.5:5.1,near*.57));};
  const dots=set.map(q=>{const radius=bubble(q),selected=active===q.g.n;return `<g data-scatter-point="${q.g.n}" data-votes="${q.yes}" data-term-days="${Math.round(q.years*365.2425)}" class="scatter-point" role="button" tabindex="0" aria-label="${esc(markerText(q))}"${selected?' data-active="true"':''}><title>${esc(markerText(q))}</title><circle class="scatter-dot" cx="${q.x}" cy="${q.y}" r="${radius}" style="--scatter-bloc:${colors[q.g.b]||'var(--mut)'}"/><text x="${q.x}" y="${q.y}" class="scatter-point-num" font-size="${Math.min(9,Math.max(6.6,radius+1))}" aria-hidden="true">${q.g.n}</text></g>`;}).join('');
  svg=document.createElementNS(svgNS,'svg');svg.setAttribute('dir','ltr');svg.setAttribute('width',W);svg.setAttribute('height',H);svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.setAttribute('role','group');svg.setAttribute('aria-label',marksTitle);
  svg.innerHTML=`<rect class="scatter-field" x="${L}" y="${T}" width="${R-L}" height="${B-T}" rx="5"/><g class="scatter-ticks" aria-hidden="true">${ticksY}${ticksX}</g><line class="scatter-trend" x1="${x(lo)}" x2="${x(hi)}" y1="${y(trend(lo))}" y2="${y(trend(hi))}" aria-hidden="true"/>${dots}<g class="scatter-focus-ring" aria-hidden="true" pointer-events="none"><circle r="10" fill="none"/></g>`;
  plot.replaceChildren(svg);syncActive();
 }
 function syncActive(){
  if(!svg)return;
  const q=points.find(o=>o.g.n===active);const ring=svg.querySelector('.scatter-focus-ring');
  svg.querySelector('[data-active]')?.removeAttribute('data-active');
  ring.toggleAttribute('hidden',!q);if(!q)return;
  svg.querySelector(`[data-scatter-point="${q.g.n}"]`)?.setAttribute('data-active','true');
  ring.setAttribute('transform',`translate(${q.x},${q.y})`);
 }
 function show(q,{updatePicker=false}={}){
  active=q?.g.n??null;if(updatePicker)picker.value=active===null?'':String(active);syncActive();
  if(!q){detail.innerHTML=`<p class="scatter-note">${t('לחצו על נקודה למעבר לכרטיס הממשלה, או בחרו מספר להצגת פרטים כאן.','Select a point to open its government card, or choose a number to preview its details here.')}</p>`;return;}
  const p=people(q),slug=D.p[q.g.pm[0]]?.[2],inRange=inGovRange(q.i);
  const dateNote=q.vote[3]!==q.g.s?`<p class="scatter-note">${t('הצבעת הכינון:','Investiture vote:')} <bdi dir="ltr">${formDate(q.vote[3])}</bdi></p>`:'';
  const viaRange=inRange?t('מעבר לכרטיס הממשלה','Open government card'):t('הרחבת הטווח ומעבר לכרטיס','Extend range and open card');
  const link=q.vote[4]&&/^https:\/\/fs\.knesset\.gov\.il\//.test(q.vote[4])?`<a href="${esc(q.vote[4])}" target="_blank" rel="noopener noreferrer">${t('פרוטוקול ההצבעה','Vote record')}</a>`:'';
  const qPoint=points.find(p=>p.g.n===q.g.n);const nearby=qPoint?points.filter(p=>p.g.n!==q.g.n&&Math.hypot(p.x-qPoint.x,p.y-qPoint.y)<15).slice(0,4):[];
  detail.innerHTML=`<div class="scatter-person">${slug?`<img alt="" src="/govs-timeline/pm-grid/${esc(slug)}.webp" width="42" height="42" style="--scatter-bloc:${colors[q.g.b]||'var(--line)'}">`:''}<div><strong>${govTitle(q)}</strong><span>${esc(p)}</span></div></div>
   <dl class="scatter-readings"><div><dt>${t('תמיכה בהשבעה','Investiture support')}</dt><dd><bdi dir="ltr">${count.format(q.pct)}%</bdi> · ${t(`${q.yes} מתוך 120`,`${q.yes} of 120`)}</dd></div><div><dt>${t('משך הכהונה','Time in office')}</dt><dd>${count.format(q.years)} ${t('שנים','years')} · <bdi title="${t('מתאריך תחילת הכהונה עד מועד העברת הכהונה','From the term’s start to the date of handover')}">${preciseDates(q)}</bdi></dd></div></dl>${dateNote}
   ${inRange?'':`<p class="scatter-note scatter-outside">${t('הממשלה מחוץ לטווח שנבחר בציר.','This government is outside the timeline’s selected range.')}</p>`}
   <div class="scatter-actions"><button type="button" class="gov-summary-close" data-scatter-open-card="${q.g.n}">${viaRange}</button>${link}</div>${nearby.length?`<div class="scatter-nearby">${t('נקודות סמוכות:','Nearby points:')} ${nearby.map(p=>`<button type="button" data-scatter-nearby="${p.g.n}" aria-label="${govTitle(p)}">${p.g.n}</button>`).join('')}</div>`:''}`;
 }
 function navigate(q,mayExpand=false){
  if(!q)return;
  if(!inGovRange(q.i)){if(!mayExpand){show(q,{updatePicker:true});detail.querySelector('button')?.focus({preventScroll:true});return;}setGovRange(Math.min(rangeFrom,q.i),Math.max(rangeTo,q.i));}
  if(knFilter!==null&&kn[q.i]!==knFilter)knFilter=null;
  statSelection=null;clearStackTip();navigating=true;dialog.close();chooseGov(q.i);panTimeline(q.i);
  const card=document.getElementById('roster-panel'), heading=card?.querySelector('#info');
  requestAnimationFrame(()=>{heading?.setAttribute('tabindex','-1');heading?.focus({preventScroll:true});card?.scrollIntoView({block:'start',behavior:'instant'});});
 }
 function nearPoint(e,limit){
  if(!svg)return null;
  const box=svg.getBoundingClientRect(),scaleX=svg.viewBox.baseVal.width/box.width,scaleY=svg.viewBox.baseVal.height/box.height;
  const x=(e.clientX-box.left)*scaleX,y=(e.clientY-box.top)*scaleY;
  let best=limit,result=null;for(const q of points){const d=Math.hypot(q.x-x,q.y-y);if(d<best){best=d;result=q;}}
  return result;
 }
 document.addEventListener('click',e=>{const b=e.target.closest('[data-investiture-scatter]');if(!b||dialog.open)return;
  opener=b;navigating=false;renderWidth=0;pressed=null;lastPointer=0;opener.setAttribute('aria-expanded','true');show(null,{updatePicker:true});dialog.showModal();dialog.scrollTop=0;buildPlot();
 });
 const observer=new ResizeObserver(buildPlot);observer.observe(plot);
 window.addEventListener('resize',()=>{renderWidth=0;buildPlot();});
 dialog.addEventListener('close',()=>{const b=opener?.isConnected?opener:document.querySelector('[data-investiture-scatter]');opener?.setAttribute('aria-expanded','false');b?.setAttribute('aria-expanded','false');if(!navigating)b?.focus({preventScroll:true});});
 picker.addEventListener('change',()=>show(selected(picker.value)));
 detail.addEventListener('click',e=>{const b=e.target.closest('button[data-scatter-open-card]');if(b){navigate(selected(b.dataset.scatterOpenCard),true);return;}const near=e.target.closest('button[data-scatter-nearby]');if(near){show(selected(near.dataset.scatterNearby),{updatePicker:true});picker.focus({preventScroll:true});}});
 plot.addEventListener('focusin',e=>{const b=e.target.closest('[data-scatter-point]');if(b&&performance.now()-lastPointer>450)show(selected(b.dataset.scatterPoint));});
 plot.addEventListener('keydown',e=>{const b=e.target.closest('[data-scatter-point]');if(b&&['Enter',' '].includes(e.key)){e.preventDefault();navigate(selected(b.dataset.scatterPoint));}});
 plot.addEventListener('pointerdown',e=>{lastPointer=performance.now();const q=nearPoint(e,e.pointerType==='touch'?17:13);pressed=q?{q,x:e.clientX,y:e.clientY,id:e.pointerId,time:lastPointer}:null;});
 plot.addEventListener('pointercancel',()=>{pressed=null;});
 plot.addEventListener('pointermove',e=>{if(e.buttons||e.pointerType!=='mouse')return;const q=nearPoint(e,13);if(q&&q.g.n!==active)show(q);});
 plot.addEventListener('click',e=>{
  const target=e.target.closest('[data-scatter-point]'), down=pressed;pressed=null;
  const q=e.detail===0&&target?selected(target.dataset.scatterPoint):down&&performance.now()-down.time<1000&&Math.hypot(down.x-e.clientX,down.y-e.clientY)<9?down.q:nearPoint(e,13);
  if(q)navigate(q);
 });
})();
