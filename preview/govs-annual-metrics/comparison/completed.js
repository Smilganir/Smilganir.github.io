(()=>{
 'use strict';
 const inputUrl=new URL('term-input.json?v=gov-normalization-preview-20261219',document.currentScript.src), en=document.documentElement.lang==='en', t=(h,e)=>en?e:h;
 const loc=en?'en-GB':'he-IL', utc=864e5, num=(n,d=2)=>new Intl.NumberFormat(loc,{minimumFractionDigits:d,maximumFractionDigits:d}).format(n).replaceAll('-','−');
 const signed=(n,d=2)=>`${n>=.5*10**(-d)?'+':''}${num(Math.abs(n)<.5*10**(-d)?0:n,d)}`;
 const iso=d=>d.toISOString().slice(0,10), year=s=>+s.slice(0,4), date=s=>new Date(s+'T00:00:00Z'), L=s=>`<bdi dir="ltr">${s}</bdi>`;
 const fmt=(s,opt)=>new Intl.DateTimeFormat(loc,{timeZone:'UTC',...opt}).format(date(s));
 const fullDate=s=>fmt(s,{day:'numeric',month:'numeric',year:'numeric'});
 const span=(a,b)=>a===b?a:`${a}–${b}`;
 const bounds=(g,m)=>{const d=date(g.s), r=[];let x=new Date(Date.UTC(d.getUTCFullYear(),Math.floor(d.getUTCMonth()/m)*m,1));for(;iso(x)<g.e;){const z=new Date(Date.UTC(x.getUTCFullYear(),x.getUTCMonth()+m,1));if(iso(x)>=g.s&&iso(z)<=g.e)r.push(iso(x));x=z;}return r;};
 const avg=xs=>sum(xs)/xs.length, sum=xs=>xs.reduce((a,b)=>a+b,0), rates=n=>`${num(n)}%`, delta=(a,b,ratio)=>ratio?(b/a-1)*100:b-a;
 const countSource='https://www.cbs.gov.il/he/mediarelease/DocLib/2020/355/27_20_355t1.pdf', popSource='https://www.cbs.gov.il/he/publications/DocLib/2026/2.ShnatonPopulation/st02_01.xlsx';
 const link=(url,label)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
 const mono=(o,k)=>o[k]??[], annual=a=>Object.fromEntries(a.map(([y,...v])=>[`${y}-01-01`,v]));
 function coverage(g, periods, step, data, mk){
  const all=periods[step], used=all.filter(d=>data[d]!==undefined);if(!used.length)return null;
  const v=mk(used.map(d=>data[d]),used); if(!v)return null;
  const first=used[0],last=used.at(-1),contig=all.slice(all.indexOf(first),all.indexOf(last)+1).length===used.length;
  const period=(d)=>step===12?String(year(d)):step===3?t(`רבעון ${1+(+d.slice(5,7)-1)/3}, ${year(d)}`,`Q${1+(+d.slice(5,7)-1)/3} ${year(d)}`):fmt(d,{month:'short',year:'numeric'});
  return {...v,step,used,expected:all.length,complete:all.length===used.length,period:first===last?period(first):step===12?L(span(year(first),year(last))):`${period(first)} ${t('עד','to')} ${period(last)}`,gaps:!contig};
 }
 // Only the requested completed 36/37 comparison uses these fallbacks, never the first-year view.
 function estimates2022(g,index,d,out){
  const start='2022-01-01',end='2023-01-01',year=2022;
  const overlapStart=g.s>start?g.s:start,overlapEnd=g.e<end?g.e:end;
  const days=(+date(overlapEnd)-+date(overlapStart))/utc,whole=(+date(end)-+date(start))/utc;
  if(days!==362||overlapStart!==start||overlapEnd!=='2022-12-29')return;
  const {h,a}=index,f=days/whole,exposure=d.pop[year]*f;
  const row=rows=>rows?.find(row=>row[0]===year);
  const title=t('1.1–28.12.2022','Jan 1–Dec 28, 2022');
  const methods={
   proxy:t('נתון 2022 השנתי כקירוב','2022 full-year value as proxy'),
   december:t('השלמה לינארית ל־28 ימי דצמבר','December prorated to 28 days'),
   annual:t('חלוקה לינארית של הספירה השנתית','Full-year count prorated by days')
  };
  const record=(id,v,unit,series,method)=>{
   if(out[id]?.length||!Number.isFinite(v))return;
   out[id]=[{v,unit,series,step:12,complete:false,estimateKind:method==='proxy'?'proxy':'linear',period:title,method:methods[method]}];
  };
  const rate=(id,total,n,series,dec)=>{
   if(!Number.isFinite(total)||!(exposure>0))return;
   const hasDec=Number.isFinite(dec)&&dec>=0&&dec<=total;
   const count=hasDec?total-dec+(28/31)*dec:total*f;
   record(id,n*count/exposure,n===100000?'100k':'1k',series,hasDec?'december':'annual');
  };
  // Ratios and distribution statistics cannot be prorated by days.
  record('growthPC',100*row(h.gdp)?.[1],'pp','gdp-wb','proxy');
  record('deficit',row(a.deficit)?.[1],'pp','fiscal','proxy');
  record('poverty',row(a.poverty)?.[1],'pp','poverty-admin','proxy');
  record('gini',row(a.poverty)?.[2],'coeff','gini-admin','proxy');
  const weightedCPI=y=>Array.from({length:12},(_,i)=>d.macro.ISRCPIALLMINMEI[`${y}-${String(i+1).padStart(2,'0')}-01`]*(i===11?28/31:1)).reduce((a,b)=>a+b,0);
  const cpiBase=weightedCPI(2021),cpiCurrent=weightedCPI(2022);
  if(cpiBase>0)record('inflation',100*(cpiCurrent/cpiBase-1),'pp','annual-cpi','december');
  rate('roads',row(d.roads)?.[1],100000,'road');
  const aliyah=row(a.aliyah)?.[1],monthly=d.normalization2022?.aliyah;
  if(monthly?.annual===aliyah&&Number.isFinite(monthly?.december))rate('aliyah',aliyah,1000,'aliya-modern',monthly.december);
  const migration=row(a.migrationNew);
  rate('departures',migration?.[1],1000,'mig-modern');
  rate('returns',migration?.[2],1000,'mig-modern');
 }
 function calc(g,index,d,showEstimates){
  const P=Object.fromEntries([1,3,12].map(m=>[m,bounds(g,m)])), h=index.h, A=index.a, M=d.macro;
  const out={}, take=(key,step,rows,fn)=>{const v=coverage(g,P,step,rows,fn);if(v)(out[key]??=[]).push(v);};
  const Arows=(key,rows,fn)=>take(key,12,annual(rows),fn);
  function rate(key, rows, series, per, filter=()=>true){
   Arows(key,rows.filter(([y,v])=>y>=1950&&y<=2025&&Number.isFinite(v)&&Number.isFinite(d.pop[y])&&filter(y)),(xs,ds)=>{const count=sum(xs.map(x=>x[0]));const exposure=sum(ds.map(y=>d.pop[year(y)]));return {v:count*per/exposure,meta:t(`${num(count,0)} בסך הכול`,`${num(count,0)} total`),unit:per===100000?'100k':'1k',series};});
  }
  function annualMean(key, rows, col, series, scale=1, unit='pp'){
   Arows(key,rows.filter(r=>r[0]<=2025&&Number.isFinite(r[col])),xs=>({v:avg(xs.map(x=>x[col-1]))*scale,unit,series}));
  }
  function endpoints(key, step, data, ref, series, ratio=false, grade=0, region=''){
   take(key,step,data,(xs,ds)=>{
    const a=xs[0], b=xs.at(-1);if(xs.length===1)return {v:a,unit:ratio?'index':'pp',series,one:true};
    const c=ref[ds[0]],e=ref[ds.at(-1)], has=Number.isFinite(c)&&Number.isFinite(e);
    const v=delta(a,b,ratio);return {v,a,b,unit:ratio?'pct':'pp',series,endpoints:true,ratio,grade,region,ref:has?[c,e,delta(c,e,ratio),v-delta(c,e,ratio)]:null};
   });
  }
  endpoints('unemployment',1,M.LRHUTTTTILM156S,M.OECDLRHUTTTTSTSAM,'unemp-m',false,-1,'OECD');
  // Do not put the older labour-force survey snapshots on the monthly OECD basis.
  const uReg=y=>y>=2020?'2020+':y>=2012?'2012–19':y>=1995?'1995–2011':`snapshot-${y}`;
  for(const regime of new Set(A.unemployment.map(([y])=>uReg(y))))annualMean('unemployment',A.unemployment.filter(([y])=>uReg(y)===regime),1,'unemp-'+regime);
  endpoints('growth',3,M.ISRGDPRQPSMEI,M.USAGDPRQPSMEI,'gdp-q',false,1,t('ארה״ב','US'));
  for(const modern of [true,false])annualMean('growthPC',h.gdp.filter(([y])=>modern===(y>=1961)),1,modern?'gdp-wb':'gdp-madd',100);
  endpoints('cpi',1,M.ISRCPIALLMINMEI,M.OECDCPALTT01IXOBM,'cpi-m',true,0,'OECD');
  annualMean('inflation',h.inflation,1,'annual-cpi',100);
  const mix=(d,c)=>({v:100*d/(d+c),lead:t('ביטחונית','Defense'),meta:t(`אזרחית ${rates(100*c/(d+c))}`,`Civilian ${rates(100*c/(d+c))}`),unit:'pp',series:'cons'});
  take('consumption',3,d.consQ,xs=>mix(sum(xs.map(x=>x[0])),sum(xs.map(x=>x[1]))));
  Arows('consumption',h.spend.filter(([y,c,b])=>y<=2025&&Number.isFinite(c)&&Number.isFinite(b)),xs=>({...mix(avg(xs.map(x=>x[1])),avg(xs.map(x=>x[0]))),series:'cons-annual'}));
  annualMean('deficit',A.deficit,1,'fiscal');
  rate('roads',d.roads,'road',100000,y=>y>=1949);
  rate('homicide',d.homicide.vict,'murder-victims',100000);
  rate('homicideCases',d.homicide.files,'murder-cases',100000);
  rate('civilians',h.civilian,'hostile',100000);
  rate('security',h.memorial.filter(([y])=>!Array.isArray(h.memorialPartial)||!h.memorialPartial.includes(y)),'izkor',100000);
  for(const modern of [true,false])rate('aliyah',A.aliyah,modern?'aliya-modern':'aliya-early',1000,y=>modern===(y>=1970));
  for(const modern of [true,false]){
   const rows=(modern?A.migrationNew:A.migrationOld).filter(([y])=>modern?y>=2010:y<2010);
   for(const [key,i] of [['departures',1],['returns',2]])rate(key,rows.map(row=>[row[0],row[i]]),modern?'mig-modern':'mig-old',1000);
  }
  annualMean('poverty',A.poverty.filter(([y])=>y<2025),1,'poverty-admin');
  annualMean('gini',A.poverty.filter(([y])=>y<2025),2,'gini-admin',1,'coeff');
  annualMean('giniSurvey',A.giniSurvey,1,'gini-survey',1,'coeff');
  if(showEstimates&&g.n===36)estimates2022(g,index,d,out);
  return {out,P};
 }
 const groups=[
  [t('כלכלה','Economy'),[
   ['growth',t('צמיחת התמ״ג הריאלי','Real GDP growth'),t('שינוי בקצב השנתי · רבעוני','Change in the YoY rate · quarterly')],
   ['growthPC',t('צמיחה ריאלית לנפש','Real GDP growth per person'),t('ממוצע שיעורי הצמיחה השנתיים','Mean of annual growth rates')],
   ['unemployment',t('שיעור האבטלה','Unemployment rate'),t('שינוי בחודשים מלאים, או תצפיות שנתיות','Change across complete months, or annual observations')],
   ['cpi',t('מדד המחירים לצרכן','Consumer price index'),t('שינוי מצטבר במדד · בסיס ','Cumulative index change · ')+L('2015 = 100')],
   ['inflation',t('אינפלציה שנתית','Annual inflation'),t('ממוצע שינויי המדד השנתי','Mean of annual CPI changes')],
   ['deficit',t('מאזן הממשלה הרחבה','General government balance'),t('ממוצע שנתי, אחוז מהתמ״ג · שלילי = גירעון','Annual mean, % of GDP · negative = deficit')]]],
  [t('ביטחון ובטיחות','Security and safety'),[
   ['consumption',t('הרכב הצריכה הציבורית','Public consumption mix'),t('חלק הביטחון והאזרחים בסך הצריכה הציבורית','Defense and civilian shares of public consumption')],
   ['security',t('חללי כוחות הביטחון','Security-force deaths'),t('ל־100 אלף תושבים לשנה','Per 100,000 residents per year')],
   ['civilians',t('אזרחים הרוגים בפעולות איבה','Civilian deaths from hostile acts'),t('ל־100 אלף תושבים לשנה','Per 100,000 residents per year')],
   ['roads',t('הרוגים בתאונות דרכים','Road deaths'),t('ל־100 אלף תושבים לשנה','Per 100,000 residents per year')],
   ['homicide',t('נרצחים בפלילים','Criminal homicide victims'),t('ל־100 אלף תושבים לשנה · מ־2000','Per 100,000 residents per year · since 2000')],
   ['homicideCases',t('תיקי חקירת רצח','Murder investigations'),t('ל־100 אלף תושבים לשנה · עד 1999','Per 100,000 residents per year · through 1999')]]],
  [t('הגירה ורווחה','Migration and welfare'),[
   ['aliyah',t('עלייה','Aliyah'),t('ל־1,000 תושבים לשנה','Per 1,000 residents per year')],
   ['departures',t('ישראלים יוצאים','Departing Israelis'),t('ל־1,000 תושבים לשנה','Per 1,000 residents per year')],
   ['returns',t('ישראלים חוזרים','Returning Israelis'),t('ל־1,000 תושבים לשנה','Per 1,000 residents per year')],
   ['poverty',t('עוני','Poverty'),t('ממוצע שיעור נפשות מתחת לקו העוני','Mean share of people below the poverty line')],
   ['gini',t('מדד ג׳יני','Gini coefficient'),t('הכנסה פנויה · נתונים מנהליים','Disposable income · administrative data')],
   ['giniSurvey',t('מדד ג׳יני: סקר ישן','Gini coefficient: historical survey'),t('לא מחובר לסדרה המנהלית','Not linked to the administrative series')]]]
 ];
 const fig=(v)=>v.unit==='pp'?rates(v.v):v.unit==='pct'?`${signed(v.v)}%`:v.unit==='coeff'?num(v.v,4):num(v.v);
 const arr=n=>Math.abs(n)<.005?'→':n>0?'↑':'↓';
 const winnerDirections={growth:1,growthPC:1,unemployment:-1,cpi:-1,inflation:-1,deficit:1,security:-1,civilians:-1,roads:-1,homicide:-1,homicideCases:-1,hostile:-1,poverty:-1,gini:-1,giniSurvey:-1};
 const winnerDescription=t('הערך העדיף בין שתי הממשלות במדד זה','More favorable value of the two governments for this indicator');
 function favoured(id,a,b,digits=2){
  if(!winnerDirections[id]||![a,b].every(Number.isFinite)||signed(a,digits)===signed(b,digits))return -1;
  if((id==='cpi'||id==='inflation')&&Math.min(a,b)<=0)return -1;
  if(id==='deficit'&&Math.max(a,b)>0)return -1;
  return (a-b)*winnerDirections[id]>0?0:1;
 }
 const kind=(n,grade)=>!grade||Math.abs(n)<.005?'neutral':n*grade>0?'better':'worse';
 const changeKind=(id,n)=>!Number.isFinite(n)||!winnerDirections[id]||((id==='cpi'||id==='inflation')&&n<=0)?'neutral':kind(n,winnerDirections[id]);
 const changeMeaning=k=>k==='better'?t('שיפור','Improvement'):k==='worse'?t('החמרה','Worsening'):'';
 const trendArrow=(id,n,cls)=>`<span class="${cls} gov-trend-arrow" data-trend="${changeKind(id,n)}" aria-hidden="true">${arr(n)}</span>`;
 function benchmark(v,id){
  if(!v.endpoints)return '';
  const read=n=>v.ratio?num(n):rates(n), u=v.ratio?'%':t(' נק׳ אחוז',' pp');
  if(!v.ref)return `<div class="term-bench"><small>${t('אין מדד ייחוס באותן נקודות','Reference unavailable for these endpoints')}</small></div>`;
  const [a,b,ch,gap]=v.ref,k=kind(gap,v.ratio&&Math.min(ch,v.v)>0?-1:v.grade),gapText=signed(gap)+t(' נק׳',' pp');
  const basis=k==='better'?t('טוב מהייחוס','better than benchmark'):k==='worse'?t('פחות טוב מהייחוס','worse than benchmark'):'';
  return `<div class="term-bench benchmark-reading" data-reference="peer"><div class="benchmark-values"><span class="ref-name">${v.region}</span><bdi class="ref-change" dir="ltr">${trendArrow(id,ch,"ref-arrow")} ${signed(ch)}${v.ratio?u:` <small class="gov-delta-unit" dir="auto">${u.trim()}</small>`}</bdi><bdi class="ref-endpoints" dir="ltr">${read(a)} → ${read(b)}</bdi></div><div class="benchmark-verdict"><span class="gap-label">${t(`פער מול ${v.region}`,`Gap vs ${v.region}`)}:</span> <bdi dir="ltr" class="gap ${k}" data-gap-kind="${k}" aria-label="${gapText}${basis?', '+basis:''}">${gapText}</bdi></div></div>`;
 }
 function value(v,g,P,highlight=false,id){
  if(v?.estimateKind){
   const label=v.estimateKind==='linear'?t('הערכה לינארית','Linear estimate'):t('הערכה שנתית','Annual estimate');
   return `<div class="term-estimate" data-estimate="${v.estimateKind}"><span class="term-estimate-tag">${label}</span><strong class="term-value neutral term-estimate-value">${L(fig(v))}</strong><span class="period">${L(v.period)}</span><small class="term-estimate-method">${v.method}</small>${v.series==='mig-modern'?`<small class="period">${t('לפי שנת הקביעה','By determination year')}</small>`:''}</div>`;
  }
  if(!v){const has=P[12].length;return `<strong class="missing">${t('אין נתון מתאים','No usable figure')}</strong>${!has?`<small class="period">${t('אין שנה קלנדרית מלאה בכהונה','No full calendar year in term')}</small>`:''}`;}
  const magnitude=v.endpoints?(signed(v.v)+(v.ratio?'%':'')):fig(v);
  const suffix=v.endpoints&&!v.ratio?`<small class="gov-delta-unit" dir="auto">${t('נק׳ אחוז','pp')}</small>`:'';
  const meaning=v.endpoints?changeMeaning(changeKind(id,v.v)):'';
  const raw=`<span class="gov-headline${highlight?' is-favoured':''}" dir="ltr">${v.endpoints?trendArrow(id,v.v,'term-headline-arrow'):''}<bdi dir="ltr" class="gov-primary-number">${magnitude}</bdi>${suffix}</span>${meaning?`<span class="gov-ellipse-sr"> (${meaning})</span>`:''}${highlight?`<span class="gov-ellipse-sr"> (${winnerDescription})</span>`:''}`;
  const ep=v.endpoints?`<small class="endpoints" dir="ltr">${v.ratio?num(v.a):rates(v.a)} → ${v.ratio?num(v.b):rates(v.b)}</small>`:'';
  const count=t(`${v.used.length} מתוך ${v.expected}`,`${v.used.length} of ${v.expected}`), freq=v.step===12?t('שנים','years'):v.step===3?t('רבעונים','quarters'):t('חודשים','months');
  const coverageText=v.complete?`${count} ${freq}`:t(`${v.used.length} ${v.step===12?'שנות':v.step===3?'רבעוני':'חודשי'} נתונים`,`Data: ${v.used.length} ${freq}`);
  const coverageDetails=v.complete?'':` title="${t(`${count} ${freq} מלאים בכהונה`,`${count} complete ${freq} in office`)}"`;
  const notes=[v.meta,v.one?t('תצפית יחידה, לא שינוי','Single observation, not change'):null,v.gaps?t('יש חוסרים בין התקופות','Some periods inside range are missing'):null,v.series==='gdp-madd'?t('שחזור היסטורי','Historical reconstruction'):null,v.series==='mig-old'?t('לפי שנת המעבר','By crossing year'):v.series==='mig-modern'?t('לפי שנת הקביעה','By determination year'):null].filter(Boolean);
  return `${v.endpoints?`<span class="benchmark-israel-label">${t('ישראל','Israel')}</span>`:''}<strong class="term-value neutral">${L(raw)}${v.lead?`<small class="term-value-label">${v.lead}</small>`:''}</strong>${ep}<span class="period">${v.period}</span><small class="term-coverage${v.complete?'':' partial'}"${coverageDetails}>${coverageText}</small>${notes.map(n=>`<small class="period">${n}</small>`).join('')}${benchmark(v,id)}`;
 }
 function pick(A,B){
  // Prefer a complete, same-definition observation frequency when available in both.
  for(const a of A)for(const b of B)if(a.series===b.series&&a.step===b.step&&a.complete&&b.complete)return [a,b];
  return [A[0],B[0]];
 }
 const headings=(gs)=>gs.map(g=>`<th scope="col" data-gov="${g.n}"><b>${t('ממשלה','Gov.')} ${g.n}</b><span class="range">${L(span(fullDate(g.s),fullDate(iso(new Date(+date(g.e)-utc)))))}</span><small class="period">${num((+date(g.e)-+date(g.s))/utc,0)} ${t('ימים','days')}</small></th>`).join('');
 const row=(title,sub,cells,id)=>`<tr data-term-metric="${id}"><th scope="row"><span class="metric">${title}</span><span class="frequency">${sub}</span></th>${cells}</tr>`;
 const table=(title,rows,gs)=>`<section class="compare term-table" aria-label="${title}"><table><thead><tr><th scope="col">${t('מדד','Metric')}</th>${headings(gs)}</tr></thead><tbody>${rows}</tbody></table></section>`;
 const formatWhy=t('כל תא מציין את כיסוי המדד בפועל. אין אומדן לשנים חלקיות או למספרים חסרים. הכהונות עשויות להיות באורכים שונים. שינוי בין שתי נקודות אינו שיעור לשנה או אומדן להשפעת הממשלה.','Each cell gives the periods actually covered. No estimates are used for partial periods or missing figures. Terms can differ in length. Endpoint changes are not annualized and do not measure the government’s effect.');
 function render(gs,d){
  const estimatePair=gs.length===2&&gs.some(g=>g.n===36)&&gs.some(g=>g.n===37);
  const index={h:JSON.parse(document.querySelector('#history-data').textContent),a:globalThis.govAnnualMetrics}, ordered=en?gs:[...gs].reverse(), results=ordered.map(g=>calc(g,index,d,estimatePair));
  const hasEstimate=results.some(r=>Object.values(r.out).some(list=>list.some(v=>v.estimateKind)));
  const intro=hasEstimate?t('הערכות מסומנות בנפרד מהנתונים שנמדדו. הן מתייחסות לינואר עד 28 בדצמבר 2022 (362 ימים), לא לכל כהונת ממשלה 36. הכהונות עשויות להיות באורכים שונים. שינוי בין שתי נקודות אינו שיעור לשנה או אומדן להשפעת הממשלה.','Estimates are labeled separately from measured figures. They cover Jan 1–Dec 28, 2022 (362 days), not the entire term of Gov. 36. Terms can differ in length. Endpoint changes are not annualized and do not measure the government’s effect.'):formatWhy;
  let displayed=0, comparable=0;
  const blocks=groups.map(([title,items],i)=>{
   const rows=items.map(([id,name,sub])=>{
    const [a,b]=pick(...results.map(r=>r.out[id]||[]));if(a||b)displayed++;
    if(estimatePair&&!a&&!b)return '';
    const measured=a&&b&&!a.estimateKind&&!b.estimateKind;
    // Only mark a difference when both measured the same statistic on complete native periods.
    const align=measured&&a.complete&&b.complete&&a.step===b.step&&a.series===b.series&&a.unit===b.unit&&!a.endpoints&&!b.endpoints&&!a.one&&!b.one;
    if(align)comparable++;
    // Compare observed endpoint changes in each completed term, even when the terms differ in length. Keep each window visible and never fill a gap.
    const matchedChange=measured&&a.endpoints&&b.endpoints&&!a.one&&!b.one&&!a.gaps&&!b.gaps&&a.step===b.step&&a.series===b.series&&a.unit===b.unit;
    const highlight=align||matchedChange?favoured(id,a.v,b.v,a.unit==='coeff'?4:2):-1;
    const newer=ordered.findIndex(g=>g.n===gs.at(-1).n), diff=align?(newer===0?a.v-b.v:b.v-a.v):null;
    const cell=(v,j)=>`<td data-gov="${ordered[j].n}">${!v&&estimatePair?`<span class="term-no-estimate" aria-label="${t('אין נתון מאומת','No verified figure')}">–</span>`:value(v,ordered[j],results[j].P,highlight===j,id)}${diff!==null&&newer===j?`<small class="term-gov-gap">${t('פער מול','Gap vs')} ${gs[0].n}: ${L(signed(diff,v.unit==='coeff'?4:2)+(v.unit==='pp'?t(' נק׳ אחוז',' pp'):''))}</small>`:''}</td>`;
    return row(name,sub,[a,b].map(cell).join(''),id);
   }).join('');
   return `<section id="term-block-${i}" class="term-section" tabindex="-1"><h3 class="block-heading">${title}</h3>${table(title,rows,ordered)}</section>`;
  }).join('');
  const votes=ordered.map(g=>{const v=voteRows[g.n-1];if(!v||!Number.isFinite(v[0])||!Number.isFinite(v[1]))return `<td data-gov="${g.n}"><strong class="missing">${t('אין נתון מאומת','No verified figure')}</strong></td>`;const [yes,no,abs,day,src]=v;
   return `<td data-gov="${g.n}"><strong class="term-value">${L(rates(100*yes/(yes+no)))}</strong><span class="period">${t(`${yes} בעד, ${no} נגד`,`${yes} for, ${no} against`)}</span><small class="period">${abs===null?t('מספר נמנעים לא ידוע','Abstention count unknown'):t(`${abs} נמנעים`,`${abs} abstained`)} · ${L(fullDate(day))}</small>${src?`<small class="period">${link(src,t('פרוטוקול','Record'))}</small>`:''}</td>`;}).join('');
  const voteTitle=t('הצבעת כינון','Investiture vote');
  const sourceLinks=[link(popSource,t('למ״ס: אוכלוסייה','CBS population')),link(d.consSource,t('למ״ס: צריכה ציבורית','CBS public consumption')),link('https://www.cbs.gov.il/he/publications/DocLib/2026/2.ShnatonPopulation/st02_35.xlsx',t('למ״ס: עלייה','CBS aliyah')),link('https://www.cbs.gov.il/he/publications/DocLib/2026/yarhon1126/e4.xlsx',t('למ״ס: הגירה','CBS migration')),link('https://www.cbs.gov.il/he/mediarelease/DocLib/2023/293/01_23_293b.pdf',t('למ״ס: שיטות ההגירה','CBS migration definitions')),link('https://www.btl.gov.il/Publications/oni_report/Documents/luhot2024.xlsx',t('ביטוח לאומי: עוני וג׳יני','National Insurance: poverty and Gini')),link(index.h.memorialSource,t('יזכור','Izkor')),link(index.h.btl,t('לעד','La’ad')),link(countSource,t('למ״ס: תאונות, סדרה היסטורית','CBS: historical road deaths')),link(d.roadSources.at(-1),t('למ״ס: תאונות, הנתון העדכני','CBS: recent road deaths')),link('https://www.meida.org.il/wp-content/uploads/2026/12/Murder-victims.xlsx',t('נתוני משטרה: רצח','Police data: homicide')),link('https://edge.boi.gov.il/FusionEdgeServer/sdmx/v2/data/dataflow/BOI.STATISTICS/PS/1.0/DEF_TOTAL_R_GDP_A?format=csv',t('בנק ישראל: מאזן','Bank of Israel: balance')),link(index.h.econSources.gdp,t('הבנק העולמי: תמ״ג לנפש','World Bank: GDP per person')),link(index.h.econSources.cpi,t('הבנק העולמי: אינפלציה','World Bank: inflation')),...[['LRHUTTTTILM156S',t('אבטלה בישראל','Israel unemployment')],['OECDLRHUTTTTSTSAM',t('אבטלה ב־OECD','OECD unemployment')],['ISRGDPRQPSMEI',t('תמ״ג בישראל','Israel GDP')],['USAGDPRQPSMEI',t('תמ״ג בארה״ב','US GDP')],['ISRCPIALLMINMEI',t('מדד מחירים בישראל','Israel CPI')],['OECDCPALTT01IXOBM',t('מדד מחירים ב־OECD','OECD CPI')]].map(([id,l])=>link(`https://fred.stlouisfed.org/data/${id}`,l))];
  const estimateMethod=hasEstimate?`<p>${t('בהערכות ספירה נרמלנו לפי 9,439,000 תושבים כפול 362/365 שנות חשיפה. עלייה הוערכה לפי ינואר–נובמבר ועוד 28/31 מספירת דצמבר; בתאונות דרכים ובהגירה השתמשנו בחלק היחסי של הספירה השנתית. אינפלציה מחושבת מהשוואת ממוצעי המדדים באותו חלון ב־2021 וב־2022, עם משקל 28/31 לדצמבר. בתמ״ג לנפש, מאזן, עוני וג׳יני הנתון השנתי משמש קירוב בלבד. אין פער רשמי או חיווי עדיפות על הערכה.','For count estimates, exposure is 9,439,000 residents × 362/365 years. Aliyah uses January–November plus 28/31 of December; road deaths and migration use the proportional full-year count. Inflation compares mean index levels over the same window in 2021 and 2022, weighting December by 28/31. Full-year GDP per person growth, fiscal balance, poverty and Gini are proxies only. Estimates receive no official gap or winner mark.')}</p>`:'';
  if(hasEstimate&&d.normalization2022?.aliyah?.source)sourceLinks.push(link(d.normalization2022.aliyah.source,t('למ״ס: עלייה חודשית','CBS: monthly aliyah')));
  return `<div class="term-intro"><p>${intro}</p><div class="term-links" role="group" aria-label="${t('ניווט למדדים','Jump to indicators')}">${[...groups.map(x=>x[0]),voteTitle].map((s,i)=>`<button type="button" data-term-jump="${i}">${s}</button>`).join('')}</div></div>${blocks}<section id="term-block-3" class="term-section" tabindex="-1"><h3 class="block-heading">${voteTitle}</h3>${table(voteTitle,row(t('שיעור בעד','Vote share in favor'),t('מתוך בעד ונגד · לא מדד תוצאה','Of votes for or against · not a term outcome'),votes,'votes'),ordered)}</section><details class="method term-method"><summary>${t('שיטה ומקורות','Method and sources')}</summary><p>${t('ספירות מחולקות בסך שנות־האדם לפי אומדן האוכלוסייה הישראלית הממוצעת בלמ״ס (ללא זרים). לא מחברים חללי כוחות ביטחון והרוגי איבה: הרשומות עשויות לחפוף. תיקי רצח ונרצחים מוצגים בנפרד, ולנתוני היציאה והחזרה מוצגת שיטת הספירה. שיעור ההרוגים בכביש לנפש אינו סיכון לנסיעה.','Counts are divided by the sum of annual CBS Israeli resident populations (excluding foreigners) over the observed years. The two death registers may overlap and must not be added. Police cases and victims are separate, and the migration counting method is stated. Road deaths per resident are not risk per trip.')}</p><p>${t('מלבד ההערכות המסומנות, שנים שבהן הוחלפה ממשלה אינן מחולקות. שיעורים שנתיים מוצגים כממוצע תצפיות; כשיש נתוני צריכה רבעוניים, מוצג יחס הסכומים במחירים שוטפים, אחרת ממוצע שיעורי השנים. ב־2025 סדרת העוני ואי־השוויון היא אומדן ראשוני ואינה נכללת. כשאין כיסוי מלא על בסיס זהה, לא מוצג פער בין הממשלות.','Apart from labeled estimates, transition years are not split. Annual rates are averaged across observations. For consumption, quarterly shares use the ratio of current-price sums; the yearly fallback averages annual shares. Preliminary 2025 poverty and inequality figures are excluded. No government gap is calculated without complete data on the same basis.')}</p><p>${t('צבע הפער מבוסס על פער השינוי מול הייחוס, לא על כיוון השינוי בישראל. תמ״ג שעלה יותר או ירד פחות מהייחוס מקבל ירוק; באבטלה ירידה גדולה יותר, או עלייה קטנה יותר, מקבלת ירוק. כשמדדי המחירים עולים בשני הצדדים, עלייה קטנה יותר בישראל מסומנת בירוק. כשאחד מהם יורד או לא משתנה, הפער נשאר אפור. שינויי מחיר מחושבים ביחס לבסיס של כל סדרת מדדים, ולא כהפרש בין רמות המדד.','Gap color reflects the change gap vs the benchmark, not the sign of Israel’s change. For GDP, growing more or falling less is green. For unemployment, falling more or rising less is green. When prices rise in both places, a smaller rise in Israel is green. When either side falls or stays flat, the gap is gray. CPI changes use the ratio within each index, not the difference between index levels.')}</p>${estimateMethod}<p>${sourceLinks.join(' · ')}</p></details>`;
 }
 let data;
 globalThis.govCompletedComparison={load:()=>data??=(fetch(inputUrl).then(r=>{if(!r.ok)throw new Error('term data');return r.json();}).catch(e=>{data=null;throw e;})),render,favoured,winnerDescription,changeKind,changeMeaning};
})();
