(()=>{
const root=document.querySelector('#historical-context'),data=JSON.parse(document.querySelector('#history-data').textContent),format=new Intl.NumberFormat('he-IL',{maximumFractionDigits:1}),dateFmt=new Intl.DateTimeFormat('he-IL',{dateStyle:'medium',timeZone:'UTC'});
const day=s=>Date.parse(s+'T00:00:00Z'), yr=y=>day(`${y}-07-01`), date=s=>dateFmt.format(day(s)), start=day('1948-01-01'),end=day('2027-01-01');
const host=root.querySelector('.hist-panels'), tip=root.querySelector('.hist-detail'), select=root.querySelector('select'), eventList=root.querySelector('.hist-event-list');
const catColors=['var(--hist-state)','var(--hist-agreement)','var(--hist-soc)','var(--hist-pol)','var(--hist-disaster)','var(--hist-war)'];
data.cats.forEach((c,i)=>select.add(new Option(c,i)));
const measures=[
 {id:'defense',title:'צריכה ציבורית: אזרחית וביטחונית',sub:'חלק מהצריכה הציבורית, במחירים שוטפים · 1950–2025',rows:data.spend,labels:['אזרחית','ביטחון'],colors:['var(--hist-eco)','var(--hist-neutral)'],range:[0,100],ticks:[0,50,100],pct:true},
 {id:'growth',title:'צמיחת התמ״ג לנפש',sub:'שינוי שנתי בתמ״ג הריאלי לנפש · 1951–2025',rows:data.gdp,labels:['ישראל','ארצות הברית'],colors:['var(--hist-eco)','var(--hist-neutral)'],range:[-10,18],ticks:[-10,0,10],pct:true},
 {id:'inflation',title:'אינפלציה',sub:'שינוי בממוצע השנתי של מדד המחירים לצרכן · 1952–2025',rows:data.inflation,labels:['ישראל','ארצות הברית'],colors:['var(--hist-infl)','var(--hist-neutral)'],range:[-30,480],ticks:[0,200,400],pct:true},
 {id:'casualty',title:'אזרחים הרוגים מפעולות איבה',sub:'כולל מלחמות · מספר חללים לפי שנת פטירה',rows:data.civilian,labels:['חללים לפי המאגר'],colors:['var(--hist-burgundy)'],range:[0,1000],ticks:[0,250,500,750,1000],pct:false},
];
const partialUS=(c,y,k)=>c.id==='inflation'&&y===2025&&k===1;
const sourceBy=(c,y)=>c.id==='defense'?(y>=2014?[data.sources.cbs5]:[data.sources.cbs1,y>=2006?data.sources.cbs2:data.old]):c.id==='growth'?(y<=1960?[data.sources.madd]:[data.sources.gdp]):c.id==='inflation'?(y<1960?[y===1952?data.sources.boi55:data.sources.boicpi,data.sources.fred]:[data.sources.cpi,y===2025?data.sources.bls:null]):[data.sources.btl];
const noteBy=(c,y)=>c.id==='growth'&&y<=1960?' · שחזור היסטורי של Maddison':c.id==='inflation'&&y===2025?' · ארה״ב: 11 חודשים (אוקטובר חסר)':c.id==='inflation'&&y<1960?' · לישראל: הלמ״ס דרך בנק ישראל':c.id==='casualty'&&y===2026?' · שנה חלקית':'';
const caption={defense:'מכנה: סך הצריכה הציבורית, לא כלל תקציב המדינה. הלמ״ס; לפני 2006 הסך נלקח מחוברת המקור.',growth:'מ־1961: הבנק העולמי. 1951–1960: שחזור היסטורי של פרויקט Maddison (קו מנוקד).',inflation:'מ־1960: הבנק העולמי. לפני כן: בנק ישראל ו־BLS. ב־2025 הממוצע בארה״ב מבוסס על 11 חודשים בלבד (ללא אוקטובר).',casualty:'2026 חלקית, לפי המאגר כפי שנבדק ב־10 בדצמבר. נתוני שנים קודמות עשויים להתעדכן בעקבות הכרה מאוחרת.'};
const setTip=(title,meta,body,url,extra)=>{tip.replaceChildren();for(const [tag,text] of [['b',title],['small',meta],['p',body]]){if(text){const n=document.createElement(tag);n.textContent=text;tip.append(n)}}for(const [link,label] of [[url,'למקור'],[extra,'למקור משלים']]){if(!link)continue;const a=document.createElement('a');a.href=link;a.textContent=label;a.target='_blank';a.rel='noopener';tip.append(a)}};
const filtered=()=>data.events.map((e,i)=>({...e,i})).filter(e=>select.value===''||+select.value===e.c);
function renderList(){eventList.replaceChildren();[...filtered()].reverse().forEach(e=>{const li=document.createElement('li'),b=document.createElement('button'),time=document.createElement('time');b.type='button';b.dataset.event=e.i;b.textContent=e.t;time.dateTime=e.d;time.textContent=date(e.d);li.append(time,b);eventList.append(li)})}
const govLines=(x,y1,y2)=>D.g.map(g=>`<line class="hist-guide" x1="${x(day(g.s))}" x2="${x(day(g.s))}" y1="${y1}" y2="${y2}"/>`).join('');
const ticks=(x,W,y,compact)=>Array.from({length:compact?5:9},(_,i)=>1950+i*(compact?18:9)).map(t=>`<text x="${x(day(`${t}-01-01`))}" y="${y}" text-anchor="middle">${t}</text>`).join('');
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
function draw(){const W=Math.max(Math.floor(host.clientWidth),276),compact=W<550,L=44,R=10,x=t=>+(L+(t-start)/(end-start)*(W-L-R)).toFixed(2);
 let rows=data.cats.map((_,i)=>17+i*21),height=154;const events=filtered(),labels=eventLabels(events,x,L,W-R);
 const evSvg=`<svg class="hist-svg" width="${W}" height="${height}" viewBox="0 0 ${W} ${height}" aria-label="אירועים מרכזיים לפי תאריך">${govLines(x,4,132)}${rows.map(y=>`<line class="hist-guide" x1="${L}" x2="${W-R}" y1="${y}" y2="${y}"/>`).join('')}${ticks(x,W,149,compact)}${events.map(e=>{const X=x(day(e.d)),Y=rows[e.c],r=compact?3.7:5.3,label=labels.get(e.i);return `<g class="hist-mark" role="button" tabindex="0" data-event="${e.i}" aria-label="${safe(e.t)}: ${date(e.d)}"><title>${safe(e.t)} · ${date(e.d)}</title><circle cx="${X}" cy="${Y}" r="9" fill="transparent"/><path d="M${X} ${Y-r}l${r} ${r}l-${r} ${r}l-${r} -${r}Z" fill="${catColors[e.c]}" pointer-events="none"/>${label?`<text class="hist-event-label" text-anchor="middle" x="${label.x}" y="${Y+3.4}">${safe(label.text)}</text>`:''}</g>`}).join('')}</svg>`;
 let html=`<section class="hist-mini hist-events"><h3>אירועים מרכזיים</h3>${evSvg}</section>`;
 for(const [j,c] of measures.entries()){const H=118,top=8,bottom=H-21, y=v=>+(bottom-(v-c.range[0])/(c.range[1]-c.range[0])*(bottom-top)).toFixed(2),px=t=>x(yr(t)),mult=c.pct?100:1;
 let content=govLines(x,top,bottom);
 const partial=c.id==='inflation'&&c.rows.find(r=>r[0]===2025);
 if(partial){const prior=c.rows.find(r=>r[0]===2024);content+=`<line x1="${px(2024)}" x2="${px(2025)}" y1="${y(prior[2]*100)}" y2="${y(partial[2]*100)}" stroke="${c.colors[1]}" stroke-dasharray="1 3"/>`}
 for(const v of c.ticks){content+=`<line class="hist-rule${v===0?' zero':''}" x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L-5}" y="${y(v)+3}" text-anchor="end">${v}${c.pct?'%':''}</text>`;}
 c.labels.forEach((label,k)=>{const regimes=c.id==='growth'?[{test:t=>t<1961,dash:'2 3'},{test:t=>t>=1961,dash:k?'4 4':''}]:[{test:()=>true,dash:k?'4 4':''}];for(const {test,dash} of regimes){let p='',last=null;for(const row of c.rows){const t=row[0],value=row[k+1];if(!test(t)||!Number.isFinite(value)||partialUS(c,t,k)){last=null;continue}p+=`${last!==null&&t===last+1?'L':'M'}${px(t)} ${y(value*mult)} `;last=t;}content+=`<path class="hist-line" d="${p}" stroke="${c.colors[k]}"${dash?` stroke-dasharray="${dash}"`:''}/>`}});

 content+=c.rows.map((row,i)=>{let k=c.labels.findIndex((_,k)=>Number.isFinite(row[k+1]));if(k<0)return '';const value=row[k+1]*mult,txt=c.pct?`${row[0]}: ${format.format(value)}%`:`${row[0]}: ${format.format(value)}`;return `<circle class="hist-point" data-metric="${j}" data-point="${i}" tabindex="${c.pct?'-1':'0'}" role="button" aria-label="${txt}" cx="${px(row[0])}" cy="${y(value)}" r="${c.pct?5.5:(compact?1.9:2.5)}" fill="${c.colors[k]}" fill-opacity="${c.pct?0:1}"><title>${txt}</title></circle>`}).join('');
 if(partial)content+=`<circle class="hist-partial" cx="${px(2025)}" cy="${y(partial[2]*100)}" r="3.6" fill="var(--card)" stroke="${c.colors[1]}" pointer-events="none"/>`;
 html+=`<section class="hist-mini" id="hist-${c.id}"><h3>${c.title}</h3><p>${c.sub}</p><div class="hist-key">${c.labels.map((a,i)=>`<span><i style="--dot:${c.colors[i]}" ${i?'class="dashed"':''}></i>${a}</span>`).join('')}</div><svg class="hist-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-label="${c.title}">${content}${ticks(x,W,H-3,compact)}</svg><p>${caption[c.id]}</p></section>`;
 }
 host.innerHTML=html;
}
const activate=el=>{if(!el)return;if(el.dataset.event!==undefined){const e=data.events[+el.dataset.event];setTip(e.t,`${date(e.d)} · ${data.cats[e.c]}`,e.note,e.u,e.extra);return}const i=+el.dataset.metric,j=+el.dataset.point,c=measures[i],row=c.rows[j];const src=sourceBy(c,row[0]), body=c.pct?c.labels.map((l,k)=>l+': '+(Number.isFinite(row[k+1])?format.format(100*row[k+1])+'%':'אין מידע')).join(' · '):`${format.format(row[1])} חללים לפי שנת פטירה`;setTip(c.title,String(row[0]),body+noteBy(c,row[0]),...src)};
function selectPoint(e){const el=e.target.closest('[data-event],[data-point]');activate(el);if(el?.hasAttribute('data-point')){const chart=el.closest('.hist-mini');chart.append(tip)}else if(el){host.querySelector('.hist-events').append(tip);if(eventList.contains(el))tip.scrollIntoView({block:'nearest'})}}
root.addEventListener('click',selectPoint);root.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('svg [data-event], svg [data-point]')){e.preventDefault();selectPoint(e)}});select.addEventListener('change',()=>{renderList();draw();root.querySelector('.hist-events').append(tip);setTip('בחרו אירוע','לחצו על יהלום או בחרו אירוע מהרשימה.',null,null)});
renderList();draw();host.querySelector('.hist-events').append(tip);let lastWidth=host.clientWidth;
new ResizeObserver(()=>{if(host.clientWidth===lastWidth)return;lastWidth=host.clientWidth;const id=tip.closest('.hist-mini')?.id;draw();(id?document.getElementById(id):host.querySelector('.hist-events')).append(tip)}).observe(host);
})();
