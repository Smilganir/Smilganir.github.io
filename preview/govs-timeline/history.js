(()=>{
const root=document.querySelector('#historical-context'),data=JSON.parse(document.querySelector('#history-data').textContent),format=new Intl.NumberFormat('he-IL',{maximumFractionDigits:1}),dateFmt=new Intl.DateTimeFormat('he-IL',{dateStyle:'medium',timeZone:'UTC'});
const day=s=>Date.parse(s+'T00:00:00Z'), yr=y=>day(`${y}-07-01`), date=s=>dateFmt.format(day(s)), start=day('1948-01-01'),end=day('2027-01-01');
const host=root.querySelector('.hist-panels'), tip=root.querySelector('.hist-detail'), select=root.querySelector('select'), eventList=root.querySelector('.hist-event-list');
const catColors=['var(--hist-state)','var(--hist-agreement)','var(--hist-soc)','var(--hist-pol)','var(--hist-disaster)','var(--hist-war)'];
data.cats.forEach((c,i)=>select.add(new Option(c,i)));
const measures=[
 {id:'defense',title:'הוצאה ציבורית: אזרחית וביטחון',sub:'אחוזים, לפי הסדרה המקורית',rows:data.spend,labels:['אזרחית','ביטחון'],colors:['var(--hist-eco)','var(--hist-neutral)'],range:[0,100],ticks:[0,50,100],pct:true},
 {id:'growth',title:'צמיחת התמ״ג לנפש',sub:'שינוי שנתי באחוזים',rows:data.gdp,labels:['ישראל','ארצות הברית'],colors:['var(--hist-eco)','var(--hist-neutral)'],range:[-10,18],ticks:[-10,0,10],pct:true},
 {id:'inflation',title:'אינפלציה',sub:'שינוי שנתי באחוזים, לפי הסדרה המקורית',rows:data.inflation,labels:['ישראל','ארצות הברית'],colors:['var(--hist-infl)','var(--hist-neutral)'],range:[-30,480],ticks:[0,200,400],pct:true},
 {id:'casualty',title:'אזרחים הרוגים מפעולות איבה',sub:'כולל מלחמות · מספר חללים לפי שנת פטירה',rows:data.civilian,labels:['חללים לפי המאגר'],colors:['var(--hist-burgundy)'],range:[0,1000],ticks:[0,250,500,750,1000],pct:false},
];
const setTip=(title,meta,body,url,extra)=>{tip.replaceChildren();for(const [tag,text] of [['b',title],['small',meta],['p',body]]){if(text){const n=document.createElement(tag);n.textContent=text;tip.append(n)}}for(const [link,label] of [[url,'למקור'],[extra,'למקור משלים']]){if(!link)continue;const a=document.createElement('a');a.href=link;a.textContent=label;a.target='_blank';a.rel='noopener';tip.append(a)}};
const filtered=()=>data.events.map((e,i)=>({...e,i})).filter(e=>select.value===''||+select.value===e.c);
function renderList(){eventList.replaceChildren();[...filtered()].reverse().forEach(e=>{const li=document.createElement('li'),b=document.createElement('button'),time=document.createElement('time');b.type='button';b.dataset.event=e.i;b.textContent=e.t;time.dateTime=e.d;time.textContent=date(e.d);li.append(time,b);eventList.append(li)})}
const govLines=(x,y1,y2)=>D.g.map(g=>`<line class="hist-guide" x1="${x(day(g.s))}" x2="${x(day(g.s))}" y1="${y1}" y2="${y2}"/>`).join('');
const ticks=(x,W,y,compact)=>Array.from({length:compact?5:9},(_,i)=>1950+i*(compact?18:9)).map(t=>`<text x="${x(day(`${t}-01-01`))}" y="${y}" text-anchor="middle">${t}</text>`).join('');
const marker=(i)=>`<span class="hist-dot" style="--dot:${catColors[i]}"></span>`;
root.querySelector('.hist-legend').innerHTML=data.cats.map((c,i)=>`<span>${marker(i)}${safe(c)}</span>`).join('');
function draw(){const W=Math.max(Math.floor(host.clientWidth),276),compact=W<550,L=44,R=10,x=t=>+(L+(t-start)/(end-start)*(W-L-R)).toFixed(2);
 let rows=data.cats.map((_,i)=>17+i*21),height=154;
 const evSvg=`<svg class="hist-svg" width="${W}" height="${height}" viewBox="0 0 ${W} ${height}" aria-label="אירועים מרכזיים לפי תאריך">${govLines(x,4,132)}${rows.map(y=>`<line class="hist-guide" x1="${L}" x2="${W-R}" y1="${y}" y2="${y}"/>`).join('')}${ticks(x,W,149,compact)}${filtered().map(e=>{const X=x(day(e.d)),Y=rows[e.c],r=compact?3.7:5.3;return `<g class="hist-mark" role="button" tabindex="0" data-event="${e.i}" aria-label="${safe(e.t)}: ${date(e.d)}"><title>${safe(e.t)} · ${date(e.d)}</title><circle cx="${X}" cy="${Y}" r="9" fill="transparent"/><path d="M${X} ${Y-r}l${r} ${r}l-${r} ${r}l-${r} -${r}Z" fill="${catColors[e.c]}" pointer-events="none"/></g>`}).join('')}</svg>`;
 let html=`<section class="hist-mini hist-events"><h3>אירועים מרכזיים</h3>${evSvg}</section>`;
 for(const [j,c] of measures.entries()){const H=118,top=8,bottom=H-21, y=v=>+(bottom-(v-c.range[0])/(c.range[1]-c.range[0])*(bottom-top)).toFixed(2),px=t=>x(yr(t)),mult=c.pct?100:1;
 let content=govLines(x,top,bottom);
 for(const v of c.ticks){content+=`<line class="hist-rule${v===0?' zero':''}" x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L-5}" y="${y(v)+3}" text-anchor="end">${v}${c.pct?'%':''}</text>`;}
 c.labels.forEach((label,k)=>{let p='',last=null;for(const row of c.rows){const t=row[0],value=row[k+1];if(!Number.isFinite(value)){last=null;continue}p+=`${last!==null&&t===last+1?'L':'M'}${px(t)} ${y(value*mult)} `;last=t;}content+=`<path class="hist-line" d="${p}" stroke="${c.colors[k]}"${k?' stroke-dasharray="4 4"':''}/>`});
 content+=c.rows.map((row,i)=>{let k=c.labels.findIndex((_,k)=>Number.isFinite(row[k+1]));if(k<0)return '';const value=row[k+1]*mult,txt=c.pct?`${row[0]}: ${format.format(value)}%`:`${row[0]}: ${format.format(value)}`;return `<circle class="hist-point" data-metric="${j}" data-point="${i}" tabindex="${c.pct?'-1':'0'}" role="button" aria-label="${txt}" cx="${px(row[0])}" cy="${y(value)}" r="${c.pct?5.5:(compact?1.9:2.5)}" fill="${c.colors[k]}" fill-opacity="${c.pct?0:1}"><title>${txt}</title></circle>`}).join('');
 html+=`<section class="hist-mini" id="hist-${c.id}"><h3>${c.title}</h3><p>${c.sub}</p><div class="hist-key">${c.labels.map((a,i)=>`<span><i style="--dot:${c.colors[i]}" ${i?'class="dashed"':''}></i>${a}</span>`).join('')}</div><svg class="hist-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-label="${c.title}">${content}${ticks(x,W,H-3,compact)}</svg>${c.pct?'':`<p>2026 חלקית, לפי המאגר כפי שנבדק ב־10 בדצמבר. נתוני שנים קודמות עשויים להתעדכן בעקבות הכרה מאוחרת.</p>`}</section>`;
 }
 host.innerHTML=html;
}
const activate=el=>{if(!el)return;if(el.dataset.event!==undefined){const e=data.events[+el.dataset.event];setTip(e.t,`${date(e.d)} · ${data.cats[e.c]}`,e.note,e.u,e.extra);return}const i=+el.dataset.metric,j=+el.dataset.point,c=measures[i],row=c.rows[j];if(c.pct){setTip(c.title,String(row[0]),c.labels.map((l,k)=>l+': '+(Number.isFinite(row[k+1])?format.format(100*row[k+1])+'%':'אין מידע')).join(' · '),data.old)}else{setTip(c.title,String(row[0]),`${format.format(row[1])} חללים לפי שנת פטירה${row[0]===2026?' · שנה חלקית':''}.`,`https://laad.btl.gov.il/Web/He/TerrorVictims/Default.aspx`)}};
function selectPoint(e){const el=e.target.closest('[data-event],[data-point]');activate(el);if(el?.hasAttribute('data-point')){const chart=el.closest('.hist-mini');chart.append(tip)}else if(el){host.querySelector('.hist-events').append(tip);if(eventList.contains(el))tip.scrollIntoView({block:'nearest'})}}
root.addEventListener('click',selectPoint);root.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('svg [data-event], svg [data-point]')){e.preventDefault();selectPoint(e)}});select.addEventListener('change',()=>{renderList();draw();root.querySelector('.hist-events').append(tip);setTip('בחרו אירוע','לחצו על יהלום או בחרו אירוע מהרשימה.',null,null)});
renderList();draw();host.querySelector('.hist-events').append(tip);let lastWidth=host.clientWidth;
new ResizeObserver(()=>{if(host.clientWidth===lastWidth)return;lastWidth=host.clientWidth;const id=tip.closest('.hist-mini')?.id;draw();(id?document.getElementById(id):host.querySelector('.hist-events')).append(tip)}).observe(host);
})();
