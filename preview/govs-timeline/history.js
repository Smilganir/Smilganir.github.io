(()=>{
const root=document.querySelector('#historical-context'),data=JSON.parse(document.querySelector('#history-data').textContent),format=new Intl.NumberFormat('he-IL',{maximumFractionDigits:1}),dateFmt=new Intl.DateTimeFormat('he-IL',{dateStyle:'medium',timeZone:'UTC'});
const day=s=>Date.parse(s+'T00:00:00Z'), yr=y=>day(`${y}-07-01`), date=s=>dateFmt.format(day(s)), start=day('1948-01-01'),end=day('2027-01-01');
const host=root.querySelector('.hist-panels'), tip=root.querySelector('.hist-detail'), select=root.querySelector('select'), eventList=root.querySelector('.hist-event-list');
const catColors=['var(--hist-state)','var(--hist-agreement)','var(--hist-soc)','var(--hist-pol)','var(--hist-disaster)','var(--hist-war)'];
data.cats.forEach((c,i)=>select.add(new Option(c,i)));
const setTip=(title,meta,body,url,extra)=>{tip.replaceChildren();tip.hidden=!title;for(const [tag,text] of [['b',title],['small',meta],['p',body]]){if(text){const n=document.createElement(tag);n.textContent=text;tip.append(n)}}for(const [link,label] of [[url,'למקור'],[extra,'למקור משלים']]){if(!link)continue;const a=document.createElement('a');a.href=link;a.textContent=label;a.target='_blank';a.rel='noopener';tip.append(a)}};
const filtered=()=>data.events.map((e,i)=>({...e,i})).filter(e=>select.value===''||+select.value===e.c);
function renderList(){eventList.replaceChildren();[...filtered()].reverse().forEach(e=>{const li=document.createElement('li'),b=document.createElement('button'),time=document.createElement('time');b.type='button';b.dataset.event=e.i;b.textContent=e.t;time.dateTime=e.d;time.textContent=date(e.d);li.append(time,b);eventList.append(li)})}
const marker=(i)=>`<span class="hist-dot" style="--dot:${catColors[i]}"></span>`;
root.querySelector('.hist-legend').innerHTML=data.cats.map((c,i)=>`<span>${marker(i)}${safe(c)}</span>`).join('');
const ruler=document.createElement('canvas').getContext('2d');
function eventLabels(events,x,left,right){
 const labels=new Map(),font=getComputedStyle(host);ruler.font=`10px ${font.fontFamily}`;
 for(const cat of data.cats.keys()){
  const lane=events.filter(e=>e.c===cat).map(e=>({...e,X:x(day(e.d))})).sort((a,b)=>a.X-b.X||a.i-b.i);
  const used=lane.map(e=>[e.X-8,e.X+8]);
  const candidates=lane.flatMap(e=>[...new Set([e.s,e.t].filter(Boolean))].flatMap(text=>{
   const w=Math.ceil(ruler.measureText(text).width)+5;
   return [[e.X+10,e.X+10+w],[e.X-10-w,e.X-10]].filter(([a,b])=>a>=left&&b<=right&&!used.some(([lo,hi])=>lo<b&&hi>a)).map(([a,b])=>({i:e.i,text,a,b,w,abbr:text!==e.t}));
  })).sort((a,b)=>a.w-b.w||a.i-b.i||Number(a.abbr)-Number(b.abbr)||b.a-a.a);
  for(const {i,text,a,b} of candidates){if(labels.has(i)||used.some(([lo,hi])=>lo<b+2&&hi>a-2))continue;labels.set(i,{text,x:(a+b)/2});used.push([a-2,b+2]);}
 }
 return labels;
}
const period=document.querySelector('.hist-selected'), utcDay=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jerusalem'});
let bounds=null;
function syncPeriod(){
 if(!bounds)return;const g=D.g[selG];if(!g)return;const {x,top,bottom}=bounds, finish=g.e||utcDay.format(new Date()),lo=x(day(g.s)),hi=x(Math.max(day(g.s),Math.min(end,day(finish))));
 const rect=host.querySelector('.hist-selected-period');rect.dataset.gov=g.n;rect.dataset.start=g.s;rect.dataset.end=finish;rect.setAttribute('x',lo);rect.setAttribute('width',Math.max(0,hi-lo));rect.setAttribute('y',top);rect.setAttribute('height',bottom-top);rect.style.strokeDasharray=g.e?'none':'2 1';
 period.textContent=`ממשלה ${g.n} · ${date(g.s)} עד ${g.e?date(g.e):'היום'}`;
}
function draw(){
 const W=Math.max(Math.floor(host.clientWidth),252),compact=W<550,L=34,R=12;
 const x=t=>+(L+(t-start)/(end-start)*(W-L-R)).toFixed(3), lanes=select.value===''?data.cats.map((_,i)=>i):[+select.value];
 const laneY=Object.fromEntries(lanes.map((c,i)=>[c,12+i*(compact?17:19)]));
 const divider=laneY[lanes.at(-1)]+12, top=divider+8, bottom=top+(compact?57:68), H=bottom+18, y=v=>+(bottom-v*(bottom-top)/1000).toFixed(2);
 const events=filtered(), labels=eventLabels(events,x,L,W-R);
 const rules=D.g.map(g=>`<line class="hist-guide" x1="${x(day(g.s))}" x2="${x(day(g.s))}" y1="3" y2="${bottom}"/>`).join('')+Object.values(laneY).map(v=>`<line class="hist-guide" x1="${L}" x2="${W-R}" y1="${v}" y2="${v}"/>`).join('')+`<line class="hist-rule" x1="${L}" x2="${W-R}" y1="${divider}" y2="${divider}"/>`;
 const marks=events.map(e=>{const X=x(day(e.d)),Y=laneY[e.c],r=compact?3.4:4.7,label=labels.get(e.i);return `<g class="hist-mark" role="button" tabindex="0" data-event="${e.i}" aria-label="${safe(e.t)}: ${date(e.d)}"><title>${safe(e.t)} · ${date(e.d)}</title><circle cx="${X}" cy="${Y}" r="7" fill="transparent"/><path d="M${X} ${Y-r}l${r} ${r}l-${r} ${r}l-${r} -${r}Z" fill="${catColors[e.c]}" pointer-events="none"/>${label?`<text class="hist-event-label" text-anchor="middle" x="${label.x}" y="${Y+3.4}">${safe(label.text)}</text>`:''}</g>`}).join('');
 const tickValues=compact?[0,500,1000]:[0,250,500,750,1000];
 const yTicks=tickValues.map(v=>`<line class="hist-rule${v===0?' zero':''}" x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L-4}" y="${y(v)+3}" text-anchor="end">${format.format(v)}</text>`).join('');
 const years=compact?[1950,1968,1986,2004,2022]:[1950,1959,1968,1977,1986,1995,2004,2013,2022];
 const xTicks=years.map(v=>`<text x="${x(day(`${v}-01-01`))}" y="${H-5}" text-anchor="middle">${v}</text>`).join('');
 const points=data.civilian.map(([a,v],i)=>{const partial=a===2026, txt=`${a}: ${format.format(v)}${partial?' · שנה חלקית':''}`;return `<circle class="hist-point" data-point="${i}" tabindex="0" role="button" aria-label="${txt}" cx="${x(yr(a))}" cy="${y(v)}" r="${partial?3.1:compact?1.7:2.2}" ${partial?'stroke="var(--hist-burgundy)" fill="var(--card)"':'fill="var(--hist-burgundy)"'}><title>${txt}</title></circle>`}).join('');
 const path=data.civilian.map(([a,v],i)=>`${i?'L':'M'}${x(yr(a))} ${y(v)}`).join(' ');
 host.innerHTML=`<svg class="hist-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-label="אירועים מרכזיים ואזרחים הרוגים מפעולות איבה לפי שנה"><rect class="hist-selected-period" aria-hidden="true"/>${rules}${yTicks}${marks}<g id="hist-casualty" aria-label="אזרחים הרוגים מפעולות איבה"><path class="hist-line" d="${path}"/>${points}</g>${xTicks}</svg><p class="hist-series-note">הקו הבורדו: חללי פעולות איבה אזרחיים לפי שנת פטירה · 2026 חלקית</p>`;
 bounds={x,top:3,bottom};syncPeriod();
}
function selectPoint(e){
 const el=e.target.closest('[data-event],[data-point]');if(!el)return;
 if(el.hasAttribute('data-event')){const a=data.events[+el.dataset.event];setTip(a.t,`${date(a.d)} · ${data.cats[a.c]}`,a.note,a.u,a.extra);if(eventList.contains(el))tip.scrollIntoView({block:'nearest'});}
 else {const [a,v]=data.civilian[+el.dataset.point];setTip('אזרחים הרוגים מפעולות איבה',String(a),`${format.format(v)} חללים לפי שנת פטירה${a===2026?' · שנה חלקית':''}`,data.btl);}
}
root.addEventListener('click',selectPoint);root.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('svg [data-event], svg [data-point]')){e.preventDefault();selectPoint(e)}});
select.addEventListener('change',()=>{renderList();draw();setTip(null)});
document.addEventListener('gov-period-change',syncPeriod);renderList();draw();let lastWidth=host.clientWidth;
new ResizeObserver(()=>{if(host.clientWidth===lastWidth)return;lastWidth=host.clientWidth;draw()}).observe(host);
})();
