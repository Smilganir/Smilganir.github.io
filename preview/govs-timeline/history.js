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
const econ=[
 {key:'gdp',label:'צמיחת התמ״ג לנפש',range:[-10,18],ticks:[-10,0,10],color:'--hist-eco'},
 {key:'inflation',label:'אינפלציה',range:[-30,480],ticks:[0,200,400],color:'--hist-infl'}
];
function drawEcon(c,x,L,R,W,top,bottom,compact){
 const y=v=>+(bottom-(100*v-c.range[0])*(bottom-top)/(c.range[1]-c.range[0])).toFixed(2);
 const ticks=c.ticks.map(v=>`<line class="hist-rule${v===0?' zero':''}" x1="${L}" x2="${W-R}" y1="${y(v/100)}" y2="${y(v/100)}"/><text x="${L-3}" y="${y(v/100)+3}" text-anchor="end">${v}%</text>`).join('');
 const curves=[0,1].map(k=>{
  const color=k?'--hist-neutral':c.color, rows=data[c.key]; let prev=null,paths={'':[],'2 3':[],'4 4':[]};
  for(const row of rows){const a=row[0],v=row[k+1];if(!Number.isFinite(v)){prev=null;continue}if(prev&&prev[0]===a-1){const dash=c.key==='inflation'&&k===1&&a===2025||c.key==='gdp'&&a<=1961?'2 3':k?'4 4':'';paths[dash].push(`M${x(yr(prev[0]))} ${y(prev[k+1])} L${x(yr(a))} ${y(v)}`)}prev=row;}
  return Object.entries(paths).map(([dash,d])=>d.length?`<path class="hist-econ-line" data-econ-path="${c.key}" fill="none" stroke="var(${color})" stroke-width="${k?1.2:1.7}" ${dash?`stroke-dasharray="${dash}"`:''} d="${d.join(' ')}"/>`:'').join('');
 }).join('');
 const points=data[c.key].map(([yr0,il,us],i)=>{const v=Number.isFinite(il)?il:us;if(!Number.isFinite(v))return '';const label=`${c.label}, ${yr0}: ישראל ${Number.isFinite(il)?format.format(il*100)+'%':'אין מידע'}`;return `<circle class="hist-point" data-point="${i}" data-econ="${c.key}" role="button" tabindex="0" aria-label="${label}" cx="${x(yr(yr0))}" cy="${y(v)}" r="3.3" fill="var(${c.color})" fill-opacity="0"><title>${label}</title></circle>`;}).join('');
 const keyY=top-8, titleY=keyY-(compact?13:0), legend=[['ישראל',c.color,L],['ארה״ב','--hist-neutral',L+49]].map(([name,color,l],i)=>`<line class="hist-swatch" x1="${l}" x2="${l+11}" y1="${keyY-3}" y2="${keyY-3}" stroke="var(${color})" ${i?'stroke-dasharray="2 2"':''}/><text class="hist-key" x="${l+15}" y="${keyY}">${name}</text>`).join('');
 return `<g class="hist-econ-band" data-econ-band="${c.key}" aria-label="${c.label}">${ticks}<text class="hist-econ-title" x="${W-R}" y="${titleY}" text-anchor="end">${c.label}</text>${legend}${curves}${points}</g>`;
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
 const divider=laneY[lanes.at(-1)]+12, top=divider+30, bottom=top+(compact?74:88), step=compact?109:105, econBottom=bottom+step*2, H=econBottom+18, max=5000, y=v=>+(bottom-v*(bottom-top)/max).toFixed(2);
 const events=filtered(), labels=eventLabels(events,x,L,W-R);
 const rules=D.g.map(g=>`<line class="hist-guide" x1="${x(day(g.s))}" x2="${x(day(g.s))}" y1="3" y2="${econBottom}"/>`).join('')+Object.values(laneY).map(v=>`<line class="hist-guide" x1="${L}" x2="${W-R}" y1="${v}" y2="${v}"/>`).join('')+`<line class="hist-rule" x1="${L}" x2="${W-R}" y1="${divider}" y2="${divider}"/>`;
 const marks=events.map(e=>{const X=x(day(e.d)),Y=laneY[e.c],r=compact?3.4:4.7,label=labels.get(e.i);return `<g class="hist-mark" role="button" tabindex="0" data-event="${e.i}" aria-label="${safe(e.t)}: ${date(e.d)}"><title>${safe(e.t)} · ${date(e.d)}</title><circle cx="${X}" cy="${Y}" r="7" fill="transparent"/><path d="M${X} ${Y-r}l${r} ${r}l-${r} ${r}l-${r} -${r}Z" fill="${catColors[e.c]}" pointer-events="none"/>${label?`<text class="hist-event-label" text-anchor="middle" x="${label.x}" y="${Y+3.4}">${safe(label.text)}</text>`:''}</g>`}).join('');
 const tickValues=[0,1000,2000,3000,4000,5000];
 const yTicks=tickValues.map(v=>`<line class="hist-rule${v===0?' zero':''}" x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L-4}" y="${y(v)+3}" text-anchor="end">${format.format(v)}</text>`).join('');
 const years=compact?[1950,1968,1986,2004,2022]:[1950,1959,1968,1977,1986,1995,2004,2013,2022];
 const xTicks=years.map(v=>`<text x="${x(day(`${v}-01-01`))}" y="${H-5}" text-anchor="middle">${v}</text>`).join('');
 const series=[['civilian','אזרחים','חללי פעולות איבה אזרחיים','--hist-burgundy',data.btl],['memorial','חללי מערכות ישראל','חללי מערכות ישראל','--hist-memorial',data.memorialSource]];
 const display=series.map(([key,label,desc,color])=>{
  const values=data[key];const path=values.map(([a,v],i)=>`${i?'L':'M'}${x(yr(a))} ${y(v)}`).join(' ');
  const points=values.map(([a,v],i)=>{const partial=a===2026,txt=`${label}, ${a}: ${format.format(v)}${partial?' · שנה חלקית':''}`;return `<circle class="hist-point" data-point="${i}" data-series="${key}" tabindex="0" role="button" aria-label="${txt}" cx="${x(yr(a))}" cy="${y(v)}" r="${partial?3.1:compact?1.8:2.3}" ${partial?`stroke="var(${color})" fill="var(--card)"`:`fill="var(${color})"`}><title>${txt}</title></circle>`}).join('');
  return `<g class="hist-deaths-series" data-series-line="${key}" aria-label="${desc}">${key==='memorial'?`<path class="hist-memorial-outline" d="${path}"/>`:``}<path class="hist-line" style="--series:var(${color})" d="${path}"/>${points}</g>`;
 }).join('');
 const headingY=divider+17, legend=[['אזרחים','--hist-burgundy',L],['חללי מערכות ישראל','--hist-memorial',L+55]].map(([label,color,left])=>`${color==='--hist-memorial'?`<line class="hist-memorial-key" x1="${left}" x2="${left+11}" y1="${headingY-3}" y2="${headingY-3}"/>`:``}<line class="hist-swatch" stroke="var(${color})" x1="${left}" x2="${left+11}" y1="${headingY-3}" y2="${headingY-3}"/><text class="hist-key" x="${left+16}" y="${headingY}">${label}</text>`).join('');
 host.innerHTML=`<svg class="hist-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-label="אירועים מרכזיים והרוגים לפי שנה"><rect class="hist-selected-period" aria-hidden="true"/>${rules}${yTicks}${marks}<g id="hist-casualty" aria-label="הרוגים לפי שנה"><text class="hist-casualty-title" x="${W-R}" y="${headingY}" text-anchor="end">הרוגים</text>${legend}${display}</g>${econ.map((c,i)=>drawEcon(c,x,L,R,W,bottom+step*i+(compact?43:32),bottom+step*(i+1),compact)).join('')}${xTicks}</svg><p class="hist-series-note">חללי מערכות ישראל כוללים גם מוות לא מבצעי · 2026 חלקית בשני המקורות</p>`;
 bounds={x,top:3,bottom:econBottom};syncPeriod();
}
function selectPoint(e){
 const el=e.target.closest('[data-event],[data-point]');if(!el)return;
 if(el.hasAttribute('data-event')){const a=data.events[+el.dataset.event];setTip(a.t,`${date(a.d)} · ${data.cats[a.c]}`,a.note,a.u,a.extra);if(eventList.contains(el))tip.scrollIntoView({block:'nearest'});}
 else if(el.dataset.econ){const key=el.dataset.econ,c=econ.find(q=>q.key===key),[a,il,us]=data[key][+el.dataset.point],src=data.sources,pct=v=>Number.isFinite(v)?format.format(v*100)+'%':'אין מידע';const note=key==='gdp'?(a<=1960?' · שחזור היסטורי של Maddison':''):(a===2025?' · ארה״ב: 11 חודשים (אוקטובר חסר)':'');const primary=key==='gdp'?(a<=1960?src.madd:src.gdp):(a<1960?(a===1952?src.boi55:src.boicpi):src.cpi);setTip(c.label,String(a),`ישראל: ${pct(il)} · ארה״ב: ${pct(us)}${note}`,primary,key==='inflation'?(a===2025?src.bls:a<1960?src.fred:null):null);}
 else {const m=el.dataset.series==='memorial',[a,v]=data[el.dataset.series][+el.dataset.point];const partial=a===2026?(m?' · עד 16.4.2026':' · שנה חלקית'):'';setTip(m?'חללי מערכות ישראל':'חללי פעולות איבה אזרחיים',String(a),`${format.format(v)} חללים לפי שנת פטירה${partial}${m?' · כולל מוות לא מבצעי':''}`,m?data.memorialSource:data.btl,m?data.memorialScope:null);}
}
root.addEventListener('click',selectPoint);root.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('svg [data-event], svg [data-point]')){e.preventDefault();selectPoint(e)}});
select.addEventListener('change',()=>{renderList();draw();setTip(null)});
document.addEventListener('gov-period-change',syncPeriod);renderList();draw();let lastWidth=host.clientWidth;
new ResizeObserver(()=>{if(host.clientWidth===lastWidth)return;lastWidth=host.clientWidth;draw()}).observe(host);
})();
