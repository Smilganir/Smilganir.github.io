(()=>{
const root=document.querySelector('#historical-context'),data=JSON.parse(document.querySelector('#history-data').textContent),format=new Intl.NumberFormat('en-GB',{maximumFractionDigits:1}),dateFmt=new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeZone:'UTC'});
const day=s=>Date.parse(s+'T00:00:00Z'), yr=y=>day(`${y}-07-01`), date=s=>dateFmt.format(day(s)), start=day('1948-01-01'),end=day('2027-01-01');
const firstDeathsYear=1950;for(const key of ['civilian','memorial'])data[key]=data[key].filter(([y])=>y>=firstDeathsYear);
const host=root.querySelector('.hist-panels'), tip=root.querySelector('.hist-detail'), eventList=root.querySelector('.hist-event-list');
const listWrap=eventList.closest('details'),listScroll=eventList.closest('.hist-list-scroll'),listEmpty=root.querySelector('.hist-list-empty');
const catColors=['var(--hist-state)','var(--hist-agreement)','var(--hist-soc)','var(--hist-pol)','var(--hist-disaster)','var(--hist-war)'];
const setTip=(title,meta,body,url,extra)=>{tip.replaceChildren();tip.hidden=!title;for(const [tag,text] of [['b',title],['small',meta],['p',body]]){if(text){const n=document.createElement(tag);n.textContent=text;tip.append(n)}}for(const [link,label] of [[url,'Source'],[extra,'Additional source']]){if(!link)continue;const a=document.createElement('a');a.href=link;a.textContent=label;a.target='_blank';a.rel='noopener';tip.append(a)}};
const events=data.events.map((e,i)=>({...e,i}));
// Use dates in office, not the Knesset at the formation of the cabinet.
function eventOffice(date){
 const chamber=D.k.findLastIndex(start=>start<=date)+1;
 const gov=D.g.find(g=>g.s<=date&&(!g.e||date<g.e));
 if(!gov)return {chamber,number:null,pm:2198}; // Provisional cabinet, before Government 1.
 const transitions={
  13:[['1969-02-26',2142,true]],
  25:[['1995-11-05',456,false]],
  30:[['2006-01-04',1064,true],['2006-04-14',1064,false]],
  36:[['2022-07-01',23594,false]],
 };
 const next=transitions[gov.n]?.findLast(([start])=>start<=date);
 return {chamber,number:gov.n,pm:next?.[1]??gov.pm[0],acting:next?.[2]??false};
}
function renderList(){
 eventList.replaceChildren();
 for(const e of [...events].reverse()){
  const office=eventOffice(e.d), row=document.createElement('tr'), b=document.createElement('button'), time=document.createElement('time');
  row.dataset.eventDate=e.d;row.dataset.eventCategory=e.c; row.style.setProperty('--event-color',catColors[e.c]);
  b.type='button';b.dataset.event=e.i;b.setAttribute('aria-expanded',String(e.i===openEvent));
  const dot=document.createElement('i'),label=document.createElement('span');dot.className='hist-dot';dot.setAttribute('aria-hidden','true');label.textContent=e.t;b.append(dot,label);b.setAttribute('aria-label',`${e.t} · ${data.cats[e.c]}`);b.title=data.cats[e.c];
  time.dateTime=e.d;time.textContent=date(e.d);
  const officeName=EN_NAMES[office.pm];
  const vals=[time,b,office.chamber||'Not yet seated',office.number??'Provisional',officeName+(office.acting?' (acting)':'')];
  for(const [i,v] of vals.entries()){const cell=row.insertCell();cell.append(v);if(i===2&&!office.chamber)cell.className='hist-no-office';}
  eventList.append(row);
 }
}
let shownListTerm;
function syncListTerm(scroll=false){
 const g=D.g[selG],finish=g.e||utcDay.format(new Date());
 const key=`${g.n}|${g.s}|${finish}`, changed=shownListTerm!==key;
 if(!changed&&!scroll)return;
 shownListTerm=key;
 const rows=[...eventList.rows],matches=rows.filter(row=>row.dataset.eventDate>=g.s&&row.dataset.eventDate<(g.e||'9999-12-31')&&row.dataset.eventDate<=finish);
 if(changed){
  for(const row of rows)delete row.dataset.term;
  matches.forEach((row,i)=>{row.dataset.term=matches.length===1?'only':i===0?'first':i===matches.length-1?'last':'middle';});
  listEmpty.hidden=!!matches.length;
  listEmpty.textContent=matches.length?'':`No events are listed for Government ${g.n}.`;
 }
 if(!listWrap.open||histContent.hidden)return;
 const target=matches[0]||rows.find(row=>row.dataset.eventDate<g.s);
 const heading=eventList.previousElementSibling;
 listScroll.scrollTop=target?listScroll.scrollTop+target.getBoundingClientRect().top-listScroll.getBoundingClientRect().top-heading.getBoundingClientRect().height-listScroll.clientTop-2:0;
}
listWrap.addEventListener('toggle',()=>{if(listWrap.open)syncListTerm(true);});
const marker=(i)=>`<span class="hist-dot" style="--dot:${catColors[i]}"></span>`;
let activeCats=new Set(data.cats.keys());
root.querySelector('.hist-legend').innerHTML=data.cats.map((c,i)=>`<button type="button" class="hist-cat-toggle on" data-cat="${i}" aria-pressed="true">${marker(i)}${safe(c)}</button>`).join('');
root.querySelector('.hist-legend').addEventListener('click',e=>{const b=e.target.closest('.hist-cat-toggle');if(!b)return;const c=+b.dataset.cat;if(activeCats.has(c))activeCats.delete(c);else activeCats.add(c);b.classList.toggle('on',activeCats.has(c));b.setAttribute('aria-pressed',String(activeCats.has(c)));if(events[openEvent]?.c===c&&!activeCats.has(c)){setEventExpanded(null);setTip(null);}draw();});
const ruler=document.createElement('canvas').getContext('2d');
function eventLabels(events,x,left,right){
 const labels=new Map(),font=getComputedStyle(host);ruler.font=`10px ${font.fontFamily}`;
 for(const cat of data.cats.keys()){
  const lane=events.filter(e=>e.c===cat).map(e=>({...e,X:x(day(e.d))})).sort((a,b)=>a.X-b.X||a.i-b.i);
  const used=lane.map(e=>[e.X-8,e.X+8]);
  const candidates=lane.filter(e=>!e.direct).flatMap(e=>[...new Set([e.s,e.t].filter(Boolean))].flatMap(text=>{
   const w=Math.ceil(ruler.measureText(text).width)+5;
   return [[e.X+10,e.X+10+w],[e.X-10-w,e.X-10]].filter(([a,b])=>a>=left&&b<=right&&!used.some(([lo,hi])=>lo<b&&hi>a)).map(([a,b])=>({i:e.i,text,a,b,w,abbr:text!==e.t}));
  })).sort((a,b)=>a.w-b.w||a.i-b.i||Number(a.abbr)-Number(b.abbr)||b.a-a.a);
  for(const {i,text,a,b} of candidates){if(labels.has(i)||used.some(([lo,hi])=>lo<b+2&&hi>a-2))continue;labels.set(i,{text,x:(a+b)/2});used.push([a-2,b+2]);}
 }
 return labels;
}
const period=document.querySelector('.hist-selected'), utcDay=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jerusalem'});
const termCivilian=root.querySelector('.hist-term-civilian');
const countToggle=termCivilian.querySelector('.hist-count-toggle');
const method=document.getElementById('gov-header-method'), methodSummary=method.querySelector('summary');
let openedFromCount=false;
function syncCountExpanded(){countToggle.setAttribute('aria-expanded',String(method.open));}
function returnToCount(){
 openedFromCount=false;
 countToggle.scrollIntoView({block:'start',inline:'nearest'});
 countToggle.focus({preventScroll:true});
}
countToggle.addEventListener('click',()=>{
 if(method.open){method.open=false;syncCountExpanded();returnToCount();return;}
 openedFromCount=true;
 method.open=true;
 syncCountExpanded();
 method.scrollIntoView({block:'start',inline:'nearest'});
 methodSummary.focus({preventScroll:true});
});
method.addEventListener('toggle',()=>{
 syncCountExpanded();
 if(!method.open&&openedFromCount)returnToCount();
});
let bounds=null, openEvent=null;
function setEventExpanded(id){openEvent=id;for(const el of root.querySelectorAll('[data-event]'))el.setAttribute('aria-expanded',String(+el.dataset.event===id));updateEventHighlight();}
function updateEventHighlight(){
 const selected=host.querySelector('.hist-mark[aria-expanded="true"]'), overlay=host.querySelector('.hist-event-highlight');if(!overlay)return;
 if(!selected){overlay.setAttribute('visibility','hidden');return;}
 const hit=selected.firstElementChild,X=hit.getAttribute('cx'),Y=+hit.getAttribute('cy');
 const [line,ring,dot]=overlay.children;
 for(const attr of ['x1','x2'])line.setAttribute(attr,X);
 line.setAttribute('y1',Y+10);line.setAttribute('y2',bounds.eventBottom);
 ring.setAttribute('cx',X);ring.setAttribute('cy',Y);
 dot.setAttribute('d',selected.querySelector('.hist-diamond').getAttribute('d'));
 overlay.style.setProperty('--hist-event-color',catColors[events[openEvent].c]);overlay.setAttribute('visibility','visible');
}
function revealListSelection(id){
 const hit=host.querySelector(`.hist-mark[data-event="${id}"] circle`);if(!hit)return;
 const chart=hit.ownerSVGElement,scroller=usesSharedScroll()?sharedTimeline:host;
 const chartBox=chart.getBoundingClientRect(),scale=chartBox.width/historyChartUnits();
 const center=chartBox.left-scroller.getBoundingClientRect().left+scroller.scrollLeft+Number(hit.getAttribute('cx'))*scale;
 showHorizontal(scroller,center-17,34);
 const guide=host.querySelector('.hist-event-highlight line').getBoundingClientRect();
 if(guide.bottom>innerHeight-16)window.scrollBy({top:guide.bottom-innerHeight+16,behavior:'instant'});
}
function syncPeriod(){
 if(!bounds)return;const g=D.g[selG];if(!g)return;const {x,top,bottom}=bounds, finish=g.e||utcDay.format(new Date()),[lo,span]=periodSpan(g);
 const rect=host.querySelector('.hist-selected-period');rect.dataset.gov=g.n;rect.dataset.start=g.s;rect.dataset.end=finish;rect.setAttribute('x',lo);rect.setAttribute('width',span);rect.setAttribute('y',top);rect.setAttribute('height',bottom-top);rect.style.strokeDasharray=g.e?'none':'2 1';
 period.textContent=`Government ${g.n} · ${date(g.s)} to ${g.e?date(g.e)+' (exclusive)':'today'}`;
 const [count,partial]=D.headerStats[g.n].civilian;
 termCivilian.dataset.coverage=count===null?'none':partial?'partial':'observed';
 const termText=count===null?'Civilian deaths from hostile acts during this term: no data':`${count.toLocaleString('en-GB')}${partial?'*':''} civilian deaths from hostile acts during this term`;
 if(termCivilian.firstElementChild.textContent!==termText)termCivilian.firstElementChild.textContent=termText;
}
let headingOffset=0;
function placeSharedHeading(heading){const scroll=usesSharedScroll()?sharedTimeline:host;const units=historyChartUnits()/(host.querySelector('.hist-svg')?.getBoundingClientRect().width||LM+WW+6);heading?.setAttribute('transform',`translate(${scroll.scrollLeft*units+headingOffset},0)`);}
function draw(){
 const shared=sharedPortrait.matches;const visibleWidth=sharedTimeline.clientWidth;
 sharedTimeline.style.setProperty('--shared-visible',`${visibleWidth}px`);
 if(histContent.hidden){syncPeriod();return;}
 const W=historyChartUnits(),compact=shared||W<550,L=LM,R=W-LM-WW;
 const x=t=>+(L+(t-start)/(end-start)*(W-L-R)).toFixed(3), lanes=data.cats.map((_,i)=>i);
 const laneY=Object.fromEntries(lanes.map((c,i)=>[c,12+i*(compact?17:19)]));
 const divider=laneY[lanes.at(-1)]+(activeCats.has(5)?31:12), top=divider+30, bottom=top+(compact?74:88), H=bottom+18, max=3000, y=v=>+(bottom-v*(bottom-top)/max).toFixed(2);
 const shownEvents=events.filter(e=>activeCats.has(e.c));
 const labels=eventLabels(shownEvents,x,L,W-R);
 const rules=D.g.map(g=>`<line class="hist-guide" x1="${x(day(g.s))}" x2="${x(day(g.s))}" y1="3" y2="${bottom}"/>`).join('')+Object.values(laneY).map(v=>`<line class="hist-guide" x1="${L}" x2="${W-R}" y1="${v}" y2="${v}"/>`).join('')+`<line class="hist-rule" x1="${L}" x2="${W-R}" y1="${divider}" y2="${divider}"/>`;
 const marks=shownEvents.map(e=>{const X=x(day(e.d)),Y=laneY[e.c],r=compact?3.4:4.7,label=labels.get(e.i),directX=Math.min(W-R-ruler.measureText(e.direct||'').width/2-7,X);return `<g class="hist-mark" style="--hist-event-color:${catColors[e.c]}" role="button" tabindex="0" data-event="${e.i}" aria-expanded="${e.i===openEvent}" data-chart-tip="${safe(e.t)} · ${date(e.d)}" aria-label="${safe(e.t)}: ${date(e.d)}"><circle cx="${X}" cy="${Y}" r="7" fill="transparent"/><path class="hist-diamond" d="M${X} ${Y-r}l${r} ${r}l-${r} ${r}l-${r} -${r}Z" fill="var(--hist-event-color)" pointer-events="none"/>${e.direct?`<path class="hist-direct-leader" d="M${X} ${Y+6} V${Y+10} L${directX} ${Y+13}" fill="none"/><text class="hist-event-label hist-direct-label" text-anchor="middle" x="${directX}" y="${Y+24}">${safe(e.direct)}</text>`:label?`<text class="hist-event-label" text-anchor="middle" x="${label.x}" y="${Y+3.4}">${safe(label.text)}</text>`:''}</g>`}).join('');
 const tickValues=compact?[0,1000,2000,3000]:[0,500,1000,1500,2000,2500,3000];
 const yTicks=tickValues.map(v=>`<line class="hist-rule${v===0?' zero':''}" x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L-4}" y="${y(v)+3}" text-anchor="end">${format.format(v)}</text>`).join('');
 const years=compact?[1950,1970,1990,2010,2023]:[1950,1960,1970,1980,1990,2000,2010,2020,2023];
 const xTicks=years.map(v=>`<text class="${v===2023?'hist-2023-tick':''}" x="${x(day(`${v}-01-01`))}" y="${H-5}" text-anchor="${compact&&v===2023?'end':'middle'}">${v}</text>`).join('');
 const memorial=new Map(data.memorial);
 const peaks=[1973,2023].map(a=>{const c=data.civilian.find(([year])=>year===a)?.[1]??0,m=memorial.get(a)??0;return `<text class="hist-peak-label" x="${x(yr(a))}" y="${y(c+m)-4}" style="direction:ltr;unicode-bidi:isolate" text-anchor="middle"><tspan class="hist-peak-year" font-weight="400">${a}</tspan><tspan font-weight="400"> · </tspan><tspan class="hist-peak-count" fill="var(--hist-burgundy)" font-weight="700">${format.format(c)}</tspan><tspan font-weight="400"> / </tspan><tspan class="hist-peak-count" fill="var(--hist-memorial)" font-weight="700">${format.format(m)}</tspan></text>`;}).join('');
 const display=data.civilian.map(([a,c],i)=>{
  const m=memorial.get(a); if(m==null)return '';
  const lo=x(day(`${a}-01-01`)),hi=x(day(`${a+1}-01-01`)),span=hi-lo,pad=span*.13,left=lo+pad,width=span-2*pad,partial=a>=2025;
  const txt=`${a}: ${format.format(c)} civilian deaths from hostile acts, ${format.format(m)} security-force deaths${a>=2025?' · partial security-force register':''}`;
  return `<g class="hist-year-stack" data-stack-year="${a}"><rect class="hist-bar" data-series="civilian" data-value="${c}" x="${left}" y="${y(c)}" width="${width}" height="${bottom-y(c)}" fill="var(--hist-burgundy)"/><rect class="hist-bar hist-memorial-bar${partial?' hist-partial':''}" data-series="memorial" data-value="${m}" ${partial?'data-coverage="partial"':''} x="${left}" y="${y(c+m)}" width="${width}" height="${y(c)-y(c+m)}" fill="var(--hist-memorial)"/><rect class="hist-year-hit" data-point="${i}" data-chart-tip="${safe(txt)}" data-deaths-year="${a}" data-civilian="${c}" data-memorial="${m}" x="${lo}" y="${top}" width="${span}" height="${bottom-top}" fill="transparent" tabindex="0" role="button" aria-label="${txt}"><title>${txt}</title></rect></g>`;
 }).join('');
 const headingY=divider+16, legend=[['Civilians','--hist-burgundy',71],['Security-force deaths','--hist-memorial',129]].map(([label,color,right])=>`<rect class="${color==='--hist-memorial'?'hist-memorial-swatch':''}" x="${right-9}" y="${headingY-7}" width="9" height="8" fill="var(${color})"/><text class="hist-swatch-text" direction="ltr" x="${right+3}" y="${headingY}" text-anchor="start">${label}</text>`).join('');
 host.innerHTML=`<svg class="hist-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-label="Key events and deaths by year"><rect class="hist-selected-period" aria-hidden="true"/>${rules}${yTicks}${marks}<g id="hist-casualty" aria-label="Deaths by year"><g class="hist-casualty-heading"><text class="hist-casualty-title" x="0" y="${headingY}" direction="ltr" text-anchor="start">Deaths</text>${legend}<text class="hist-omission-note" direction="ltr" x="250" y="${headingY}" text-anchor="start">* <tspan direction="ltr" unicode-bidi="embed">1948–1949</tspan> omitted</text></g>${display}${peaks}</g>${xTicks}<g class="hist-event-highlight" aria-hidden="true" visibility="hidden"><line/><circle r="8.5"/><path/></g></svg>`;
 const heading=host.querySelector('.hist-casualty-heading'),legendLeft=Math.min(...[...heading.querySelectorAll('.hist-swatch-text')].map(el=>el.getBBox().x));const note=heading.querySelector('.hist-omission-note');note.setAttribute('text-anchor','start');note.setAttribute('x',240);const headingWidth=shared?visibleWidth*W/host.querySelector('.hist-svg').getBoundingClientRect().width:W;if(heading.getBBox().width>headingWidth-10){heading.classList.add('hist-heading-compact');let cursor=0;for(const el of [...heading.children].sort((a,b)=>a.getBBox().x-b.getBBox().x)){const r=el.getBBox();el.setAttribute('x',+el.getAttribute('x')+cursor-r.x);cursor+=r.width+(el.tagName==='rect'?4:2);}}const box=heading.getBBox(); headingOffset=(headingWidth-box.width)/2-box.x;
 if(shared)placeSharedHeading(heading);else heading.setAttribute('transform',`translate(${headingOffset},0)`);
 bounds={x,top:3,bottom,eventBottom:divider};syncPeriod();updateEventHighlight();
}
function selectPoint(e){
 const el=e.target.closest('[data-event],[data-point]');if(!el)return;host.querySelectorAll('.is-active').forEach(x=>x.classList.remove('is-active'));el.closest('.hist-year-stack')?.classList.add('is-active');
 if(el.hasAttribute('data-event')){const id=+el.dataset.event,a=data.events[id],wasOpen=openEvent===id;clearChartHover();mutedEventHover=el.matches('.hist-mark')?el:null;setEventExpanded(wasOpen?null:id);if(wasOpen){setTip(null);return;}setTip(a.t,`${date(a.d)} · ${data.cats[a.c]}`,a.note,a.u,a.extra);if(eventList.contains(el)){if(!activeCats.has(a.c)){activeCats.add(a.c);const toggle=root.querySelector(`.hist-cat-toggle[data-cat="${a.c}"]`);toggle.classList.add('on');toggle.setAttribute('aria-pressed','true');draw();}revealListSelection(id);}else tip.scrollIntoView({block:'nearest'});}
 else {setEventExpanded(null);const [a,c]=data.civilian[+el.dataset.point];const m=data.memorial.find(([year])=>year===a)?.[1];setTip('Deaths by year',String(a),`Civilians: ${format.format(c)} · security-force deaths: ${format.format(m)} (includes non-operational deaths)${a===2025?' · 2025 partial (IDF: 88 soldiers killed in operational activity in 2025)':a===2026?' · 2026 partial (security-force deaths through Apr 16, 2026)':''}`,data.btl,data.memorialSource);const body=tip.querySelector('p');if(body){body.replaceChildren();for(const [k,name,n] of [['civilian','civilian deaths',c],['memorial','security-force deaths',m]]){const item=document.createElement('span'),sw=document.createElement('i');item.className=`death-tip-item ${k}`;item.append(sw,`${name}: ${format.format(n)}${k==='memorial'?' (includes non-operational deaths)':''}`);body.append(item);}if(a===2023)body.append("All of 2023, not October 7 alone.");if(a===2025){const n=document.createElement('p'),link=document.createElement('a');n.className='death-idf-context';link.href='https://idfspokesperson.substack.com/p/2025-an-operational-year-in-review';link.target='_blank';link.rel='noopener';link.textContent="IDF year in review";n.append("The 64 shown are the partial register count. Separately, the IDF reported 88 soldiers killed in action in 2025. The two counts have different scope. ",link);body.after(n);}if(a===2026)body.append('2026 partial (security-force deaths through Apr 16, 2026)');}const links=tip.querySelectorAll('a:not(.death-idf-context a)');if(links.length===2){links[0].textContent='Source: National Insurance';links[1].textContent='Source: Israel’s fallen security forces database';}}

}
root.addEventListener('click',selectPoint);root.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('svg [data-event], svg [data-point]')){e.preventDefault();selectPoint(e)}});
root.addEventListener('history-reopen',()=>{draw();syncListTerm(true);});
document.addEventListener('gov-period-change',()=>{if(+host.querySelector('.hist-svg')?.getAttribute('width')!==historyChartUnits())draw();else syncPeriod();syncListTerm();});renderList();syncListTerm();draw();panTimeline(selG);let lastWidth=sharedTimeline.clientWidth;
new ResizeObserver(()=>{if(sharedTimeline.clientWidth===lastWidth)return;lastWidth=sharedTimeline.clientWidth;draw()}).observe(sharedTimeline);
sharedPortrait.addEventListener('change',()=>{draw();panTimeline(selG)});
for(const scroller of [sharedTimeline,host])scroller.addEventListener('scroll',()=>{if(sharedPortrait.matches)placeSharedHeading(host.querySelector('.hist-casualty-heading'));},{passive:true});
})();
