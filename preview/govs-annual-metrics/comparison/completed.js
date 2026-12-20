(()=>{
 'use strict';
 const inputUrl=new URL('term-input.json?v=investiture-scatter-preview-20261219',document.currentScript.src), en=document.documentElement.lang==='en', t=(h,e)=>en?e:h;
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
  const sameYear=year(first)===year(last);
  const fullRange=first===last?period(first):step===12?L(span(year(first),year(last))):`${period(first)} ${t('עד','to')} ${period(last)}`;
  const compactRange=first===last||!sameYear||step===12?fullRange:step===3?t(`רבעון ${1+(+first.slice(5,7)-1)/3}–${1+(+last.slice(5,7)-1)/3}, ${year(last)}`,`Q${1+(+first.slice(5,7)-1)/3}–Q${1+(+last.slice(5,7)-1)/3} ${year(last)}`):`${fmt(first,{month:'short'})}–${period(last)}`;
  return {...v,step,used,expected:all.length,complete:all.length===used.length,period:compactRange,gaps:!contig};
 }
 // Intersect modeled windows with tenure [swearing-in, next swearing-in).
 const intersect=(s,e,lo,hi)=>Math.max(0,(Math.min(+date(e),+date(hi))-Math.max(+date(s),+date(lo)))/utc);
 const yearly=(s,e)=>Array.from({length:year(e)-year(s)+1},(_,i)=>{
  const y=year(s)+i,lo=`${y}-01-01`,hi=`${y+1}-01-01`,days=intersect(s,e,lo,hi);
  return {y,days,f:days/((+date(hi)-+date(lo))/utc)};
 }).filter(r=>r.days);
 const monthly=(s,e)=>{
  const d=date(s),out=[];
  for(let i=0;;i++){
   const lo=iso(new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+i,1))); if(lo>=e)break;
   const hi=iso(new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+i+1,1)));
   const days=intersect(s,e,lo,hi); if(days)out.push({lo,y:year(lo),m:+lo.slice(5,7),f:days/((+date(hi)-+date(lo))/utc)});
  }
  return out;
 };
 function partialEstimates(g,index,d,out){
  // Keep Gov. 36's previously approved near-full calendar window in every pair.
  const near2022=g.n===36&&g.s<='2022-01-01'&&g.e==='2022-12-29';
  const s=near2022?'2022-01-01':g.s,e=near2022?'2022-12-29':g.e;
  const years=yearly(s,e),months=monthly(s,e),days=(+date(e)-+date(s))/utc;
  const period=span(fullDate(s),fullDate(iso(new Date(+date(e)-utc)))), shortDate=fmt(s,{month:'numeric',day:'numeric'}), shortPeriod=year(s)===year(iso(new Date(+date(e)-utc)))?span(shortDate,fullDate(iso(new Date(+date(e)-utc)))):period;
  const {h,a}=index, sources=d.normalization||{};
  const safeYear=270; // No annual-count fallback for terms shorter than about nine months.
  const methods={
   proxy:t('נתון 2022 השנתי כקירוב','2022 full-year value as proxy'),
   monthly:t('נתוני חודשים; חודש חלקי לפי חלקו בימים','Monthly data; partial months prorated by days'),
   december:t('נתוני ינואר–נובמבר ועוד 28/31 מדצמבר','January–November plus 28/31 of December'),
   cpi:t('ממוצע מדדים מול אותם חודשים אשתקד; חודש חלקי לפי ימים','Mean index vs the same months one year earlier; partial months weighted by days'),
   annual:t('חלוקה לינארית של ספירות שנתיות לפי ימי הכהונה','Annual counts prorated by days in office'),
   dated:t('ספירת רשומות מתוארכות בחלון','Dated records counted within the window')
  };
  const record=(id,v,unit,series,method,extra={})=>{
   if(out[id]?.length||!Number.isFinite(v))return;
   const estimateKind=method==='dated'?undefined:method==='proxy'?'proxy':'linear';
   out[id]=[{v,unit,series,step:12,complete:false,estimateKind,termFallback:true,period,shortPeriod,methodKey:method,method:methods[method],...extra}];
  };
  const exposure=years.length&&years.every(({y})=>Number.isFinite(d.pop[y])&&d.pop[y]>0)?sum(years.map(({y,f})=>f*d.pop[y])):NaN;
  const rate=(id,series,per,total,method)=>{
   if(!(exposure>0)||!Number.isFinite(total)||total<0)return;
   record(id,per*total/exposure,per===100000?'100k':'1k',series,method,{exposure,total});
  };
  const total=(rows,col=1)=>{
   const a=years.map(({y,f})=>[rows.find(r=>r[0]===y)?.[col],f]);
   return a.length&&a.every(([v])=>Number.isFinite(v)&&v>=0)?sum(a.map(([v,f])=>v*f)):NaN;
  };
  const monthCount=(byYear,window=months)=>{
   const a=window.map(({y,m,f})=>[byYear?.[y]?.[m-1],f]);
   return a.length&&a.every(([v])=>Number.isFinite(v)&&v>=0)?sum(a.map(([v,f])=>v*f)):NaN;
  };
  // Ratios and distribution statistics are not prorated by time. Preserve the previously reviewed 362-day proxies only.
  if(near2022){
   const row=rows=>rows?.find(r=>r[0]===2022);
   record('growthPC',100*row(h.gdp)?.[1],'pp','gdp-wb','proxy');
   record('deficit',row(a.deficit)?.[1],'pp','fiscal','proxy');
   record('poverty',row(a.poverty)?.[1],'pp','poverty-admin','proxy');
   record('gini',row(a.poverty)?.[2],'coeff','gini-admin','proxy');
  }
  for(const cpi of [d.macro.ISRCPIALLMINMEI,sources.cpiEarly?.months]){
   if(!cpi)continue;
   const items=months.map(({y,lo,f})=>[cpi[lo],cpi[`${y-1}-${lo.slice(5)}`],f]);
   if(items.length&&items.every(([v,b])=>Number.isFinite(v)&&v>0&&Number.isFinite(b)&&b>0)){
    const current=sum(items.map(([v,,f])=>v*f)),base=sum(items.map(([,b,f])=>b*f));
    record('inflation',100*(current/base-1),'pp','annual-cpi','cpi');break;
   }
  }
  const roadDated=sources.dated?.[g.n]?.roads;
  const rt=roadDated?NaN:monthCount(sources.roads?.months);
  if(Number.isFinite(rt))rate('roads','road',100000,rt,'monthly');
  // Do not spread lockdown-year driving deaths uniformly if the audited monthly table is absent.
  else if(!roadDated&&days>=safeYear&&years.every(({y})=>y>=1950&&y<=2025&&y!==2020&&y!==2021))rate('roads','road',100000,total(d.roads),'annual');
  const at=monthCount(sources.aliyah?.months);
  if(Number.isFinite(at))rate('aliyah','aliya-modern',1000,at,near2022?'december':'monthly');
  else if(days>=safeYear&&years.every(({y})=>y>=1952&&y<=2025)&&years.every(({y})=>(y>=1970)===(years[0].y>=1970)))rate('aliyah',years[0].y>=1970?'aliya-modern':'aliya-early',1000,total(a.aliyah),'annual');
  if(days>=safeYear&&years.every(({y})=>y>=1950&&y<=2025)&&years.every(({y})=>(y>=2010)===(years[0].y>=2010))){
   const modern=years[0].y>=2010;
   const rows=modern?a.migrationNew:a.migrationOld;
   for(const [id,col] of [['departures',1],['returns',2]])rate(id,modern?'mig-modern':'mig-old',1000,total(rows,col),'annual');
  }
  const hMonths=sources.homicide?.months,hRevision=sources.homicide?.revision2022;
  if(g.n===36&&near2022&&hRevision?.annual===148){
   // The later Police extract reported by the Knesset reconciles 2022 to the monthly workbook.
   // The historical series uses the same revised annual value; only this calculation splits boundary months.
   const hDates=yearly(g.s,g.e),hWindow=monthly(g.s,g.e),homicide=monthCount({...hMonths,2022:hRevision.months},hWindow);
   if(hDates.every(({y})=>Number.isFinite(d.pop[y])&&d.pop[y]>0)&&Number.isFinite(homicide)){
    const hExposure=sum(hDates.map(({y,f})=>d.pop[y]*f)),hPeriod=span(fullDate(g.s),fullDate(iso(new Date(+date(g.e)-utc))));
    record('homicide',100000*homicide/hExposure,'100k','murder-victims','monthly',{period:hPeriod,shortPeriod:hPeriod,exposure:hExposure,total:homicide,note:t('2022: ‏148 קורבנות, לפי גרסת המשטרה המעודכנת','2022: 148 victims in the revised Police release')});
   }
  }else{
   const homicide=monthCount(hMonths);
   if(Number.isFinite(homicide))rate('homicide','murder-victims',100000,homicide,'monthly');
  }
  // Fatality registers require a verified compatible series covering this exact window, never annual interpolation.
  for(const [id,series,per] of [['roads','road',100000],['security','izkor',100000],['civilians','hostile',100000],['homicide','murder-victims',100000],['homicideCases','murder-cases',100000]]){
   const v=sources.dated?.[g.n]?.[id];
   if(v?.s===g.s&&v.e===g.e&&v.series===series&&Number.isInteger(v.count)&&v.count>=0){
    const ys=yearly(g.s,g.e);
    if(!ys.every(({y})=>Number.isFinite(d.pop[y])&&d.pop[y]>0))continue;
    const actualExposure=sum(ys.map(({y,f})=>d.pop[y]*f));
    const actualPeriod=span(fullDate(g.s),fullDate(iso(new Date(+date(g.e)-utc))));
    record(id,per*v.count/actualExposure,'100k',series,'dated',{period:actualPeriod,shortPeriod:actualPeriod,exposure:actualExposure,total:v.count,note:id==='roads'?t('עיבוד ANYWAY לפי יום התאונה; הוצלב מול הלמ״ס','ANYWAY by date of crash; cross-checked with CBS'):''});
   }
  }
 }
 function calc(g,index,d){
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
  const econ=globalThis.govEconomicSeries;
  if(econ){
   const house=Object.fromEntries(econ.housing.map(([period,value])=>[period,[value]]));
   take('housing',3,house,(xs,ds)=>xs.length<2?null:{v:delta(xs[0][0],xs.at(-1)[0],true),a:xs[0][0],b:xs.at(-1)[0],endpoints:true,ratio:true,unit:'pct',series:'bis-house-real'});
   const endYears=Array.from({length:year(g.e)-year(g.s)+1},(_,i)=>`${year(g.s)+i}-12-31`).filter(y=>y>=g.s&&y<g.e);
   const pastYearEnd=econ.debt.filter(([y])=>endYears.includes(y));
   if(pastYearEnd.length){
    const [lo,a]=pastYearEnd[0],[hi,b]=pastYearEnd.at(-1),count=pastYearEnd.length;
    out.debt=[{v:count===1?a:b-a,a,b,one:count===1,endpoints:count>=2,ratio:false,unit:'pp',series:'imf-debt',step:12,used:pastYearEnd.map(([y])=>y),expected:endYears.length,complete:count===endYears.length,period:L(span(year(lo),year(hi))),gaps:count!==year(hi)-year(lo)+1}];
   }
  }
  if(!P[12].length)partialEstimates(g,index,d,out);
  return {out,P};
 }
 const groups=[
  [t('כלכלה','Economy'),[
   ['growth',t('צמיחת התמ״ג הריאלי','Real GDP growth'),t('שינוי בקצב השנתי · רבעוני','Change in the YoY rate · quarterly')],
   ['growthPC',t('צמיחה ריאלית לנפש','Real GDP growth per person'),t('ממוצע שנתי','Annual mean')],
   ['unemployment',t('שיעור האבטלה','Unemployment rate'),t('חודשים מלאים או נתון שנתי','Full months or annual data')],
   ['cpi',t('מדד המחירים לצרכן','Consumer price index'),t('שינוי מצטבר · ','Cumulative change · ')+L('2015 = 100')],
   ['inflation',t('אינפלציה שנתית','Annual inflation'),t('ממוצע שינוי שנתי במדד','Mean annual CPI change')],
   ['deficit',t('מאזן הממשלה הרחבה','General government balance'),t('% מהתמ״ג · שלילי = גירעון','% of GDP · negative = deficit')],
   ['housing',t('מחירי דיור ריאליים','Real house prices'),t('שינוי מצטבר · רבעונים מלאים מ־1994','Cumulative change · full quarters since 1994')],
   ['debt',t('חוב גולמי של הממשלה הרחבה','General government gross debt'),t('% מהתמ״ג · נתוני סוף שנה מ־2000','% of GDP · year-end readings since 2000')]]],
  [t('ביטחון ובטיחות','Security and safety'),[
   ['consumption',t('הרכב הצריכה הציבורית','Public consumption mix'),t('ביטחון מול צריכה אזרחית','Defense vs civilian share')],
   ['security',t('חללי כוחות הביטחון','Security-force deaths'),t('ל־100 אלף תושבים לשנה','Per 100,000 residents per year')],
   ['civilians',t('אזרחים הרוגים בפעולות איבה','Civilian deaths from hostile acts'),t('ל־100 אלף תושבים לשנה','Per 100,000 residents per year')],
   ['roads',t('הרוגים בתאונות דרכים','Road deaths'),t('ל־100 אלף תושבים לשנה','Per 100,000 residents per year')],
   ['homicide',t('נרצחים בפלילים','Criminal homicide victims'),t('ל־100 אלף תושבים לשנה · מ־2000','Per 100,000 residents per year · since 2000')],
   ['homicideCases',t('תיקי חקירת רצח','Murder investigations'),t('ל־100 אלף תושבים לשנה · עד 1999','Per 100,000 residents per year · through 1999')]]],
  [t('הגירה ורווחה','Migration and welfare'),[
   ['aliyah',t('עלייה','Aliyah'),t('ל־1,000 תושבים לשנה','Per 1,000 residents per year')],
   ['departures',t('ישראלים יוצאים','Departing Israelis'),t('ל־1,000 תושבים לשנה','Per 1,000 residents per year')],
   ['returns',t('ישראלים חוזרים','Returning Israelis'),t('ל־1,000 תושבים לשנה','Per 1,000 residents per year')],
   ['poverty',t('עוני','Poverty'),t('שיעור נפשות מתחת לקו העוני','People below the poverty line')],
   ['gini',t('מדד ג׳יני','Gini coefficient'),t('הכנסה פנויה · נתונים מנהליים','Disposable income · administrative data')],
   ['giniSurvey',t('מדד ג׳יני: סקר ישן','Gini coefficient: historical survey'),t('סדרה נפרדת','Separate series')]]]
 ];
 const fig=(v)=>v.unit==='pp'?rates(v.v):v.unit==='pct'?`${signed(v.v)}%`:v.unit==='coeff'?num(v.v,4):num(v.v);
 const arr=n=>Math.abs(n)<.005?'→':n>0?'↑':'↓';
 const winnerDirections={growth:1,growthPC:1,unemployment:-1,cpi:-1,inflation:-1,deficit:1,consumption:-1,security:-1,civilians:-1,roads:-1,homicide:-1,homicideCases:-1,hostile:-1,aliyah:1,departures:-1,returns:1,poverty:-1,gini:-1,giniSurvey:-1};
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
  if(!v.endpoints||id==='housing'||id==='debt')return '';
  const read=n=>v.ratio?num(n):rates(n), u=v.ratio?'%':t(' נק׳ אחוז',' pp');
  if(!v.ref)return `<div class="term-bench"><small>${t('אין ייחוס תואם','No matching benchmark')}</small></div>`;
  const [a,b,ch,gap]=v.ref,k=kind(gap,v.ratio&&Math.min(ch,v.v)>0?-1:v.grade),gapText=signed(gap)+t(' נק׳',' pp');
  const basis=k==='better'?t('טוב מהייחוס','better than benchmark'):k==='worse'?t('פחות טוב מהייחוס','worse than benchmark'):'';
  return `<div class="term-bench benchmark-reading" data-reference="peer"><div class="benchmark-values"><span class="ref-name">${v.region}</span><bdi class="ref-change" dir="ltr">${trendArrow(id,ch,"ref-arrow")} ${signed(ch)}${v.ratio?u:` <small class="gov-delta-unit" dir="auto">${u.trim()}</small>`}</bdi><bdi class="ref-endpoints" dir="ltr">${read(a)} → ${read(b)}</bdi></div><div class="benchmark-verdict"><span class="gap-label">${t(`פער מול ${v.region}`,`Gap vs ${v.region}`)}:</span> <bdi dir="ltr" class="gap ${k}" data-gap-kind="${k}" aria-label="${gapText}${basis?', '+basis:''}">${gapText}</bdi></div></div>`;
 }
 const seriesSource={
  'gdp-wb':t('הבנק העולמי','World Bank'),'bis-house-real':'BIS','imf-debt':'IMF WEO',fiscal:t('בנק ישראל','Bank of Israel'),
  'poverty-admin':t('ביטוח לאומי','National Insurance'),'gini-admin':t('ביטוח לאומי','National Insurance'),
  izkor:t('יזכור','Izkor'),hostile:t('לעד','La’ad'),'murder-victims':t('נתוני משטרה','Police data'),
  'aliya-modern':t('למ״ס','CBS'),'aliya-early':t('למ״ס','CBS'),
  'mig-modern':t('למ״ס · שנת קביעה','CBS · determination year'),'mig-old':t('למ״ס · שנת מעבר','CBS · crossing year')
 };
 const sourceLabel=(v,id)=>seriesSource[v.series]||(id==='roads'?(v.methodKey==='dated'&&v.note?'ANYWAY':t('למ״ס','CBS')):id==='inflation'&&v.methodKey==='cpi'?t('מדד חודשי','Monthly CPI'):'');
 const detailLine=(v,id)=>{const txt=sourceLabel(v,id);return txt?`<small class="period term-source">${txt}</small>`:'';};
 function value(v,P,highlight=false,id){
  if(v?.termFallback){
   const label=v.estimateKind==='linear'?t('הערכה לינארית','Linear estimate'):t('הערכה שנתית','Annual estimate');
   const headline=`<span class="gov-headline${highlight?' is-favoured':''}" dir="ltr"><bdi class="gov-primary-number" dir="ltr">${fig(v)}</bdi></span>${highlight?`<span class="gov-ellipse-sr"> (${winnerDescription})</span>`:''}`;
   return `<div class="${v.estimateKind?'term-estimate':'term-dated'}"${v.estimateKind?` data-estimate="${v.estimateKind}"`:''}>${v.estimateKind?`<span class="term-estimate-tag" title="${label}"><span aria-hidden="true">*</span><span class="gov-ellipse-sr">${label}</span></span>`:''}<strong class="term-value neutral term-estimate-value">${headline}</strong><span class="period">${L(v.shortPeriod)}</span>${detailLine(v,id)}</div>`;
  }
  if(!v){const has=P[12].length;return `<strong class="missing">${t('אין נתון להשוואה','No comparable data')}</strong>${!has?`<small class="period">${t('אין כיסוי מתאים','No matching coverage')}</small>`:''}`;}
  const magnitude=v.endpoints?(signed(v.v)+(v.ratio?'%':'')):fig(v);
  const suffix=v.endpoints&&!v.ratio?`<small class="gov-delta-unit" dir="auto">${t('נק׳ אחוז','pp')}</small>`:'';
  const meaning=v.endpoints?changeMeaning(changeKind(id,v.v)):'';
  const raw=`<span class="gov-headline${highlight?' is-favoured':''}" dir="ltr">${v.endpoints?trendArrow(id,v.v,'term-headline-arrow'):''}<bdi dir="ltr" class="gov-primary-number">${magnitude}</bdi>${suffix}</span>${meaning?`<span class="gov-ellipse-sr"> (${meaning})</span>`:''}${highlight?`<span class="gov-ellipse-sr"> (${winnerDescription})</span>`:''}`;
  const ep=v.endpoints?`<small class="endpoints" dir="ltr">${v.ratio?num(v.a):rates(v.a)} → ${v.ratio?num(v.b):rates(v.b)}</small>`:'';
  const count=`${v.used.length}/${v.expected}`, freq=v.step===12?t('שנים','years'):v.step===3?t('רבעונים','quarters'):t('חודשים','months');
  const coverage=v.complete?'':`<small class="term-coverage partial">${L(count)} ${freq}</small>`;
  const notes=[id==='consumption'?v.meta:null,v.one?t('תצפית יחידה','Single observation'):null,v.gaps?t('כיסוי לא רציף','Gaps in coverage'):null,v.series==='gdp-madd'?t('שחזור היסטורי','Historical reconstruction'):null].filter(Boolean);
  return `${v.endpoints?`<span class="benchmark-israel-label">${t('ישראל','Israel')}</span>`:''}<strong class="term-value neutral">${L(raw)}${v.lead?`<small class="term-value-label">${v.lead}</small>`:''}</strong>${ep}<span class="period">${v.period}</span>${coverage}${notes.map(n=>`<small class="period">${n}</small>`).join('')}${detailLine(v,id)}${benchmark(v,id)}`;
 }
 function pick(A,B){
  // Prefer a complete, same-definition observation frequency when available in both.
  for(const a of A)for(const b of B)if(a.series===b.series&&a.step===b.step&&a.complete&&b.complete)return [a,b];
  return [A[0],B[0]];
 }
 const headings=(gs)=>gs.map(g=>`<th scope="col" data-gov="${g.n}"><b>${t('ממשלה','Gov.')} ${g.n}</b><span class="range">${L(span(fullDate(g.s),fullDate(iso(new Date(+date(g.e)-utc)))))}</span><small class="period">${num((+date(g.e)-+date(g.s))/utc,0)} ${t('ימים','days')}</small></th>`).join('');
 const row=(title,sub,cells,id,empty=false)=>`<tr data-term-metric="${id}"${empty?' class="term-unavailable"':''}><th scope="row"><span class="metric">${title}</span><span class="frequency">${sub}</span></th>${cells}</tr>`;
 const table=(title,rows,gs)=>`<section class="compare term-table" aria-label="${title}"><table><thead><tr><th scope="col">${t('מדד','Metric')}</th>${headings(gs)}</tr></thead><tbody>${rows}</tbody></table></section>`;
 const formatWhy=t('מוצג כיסוי בפועל. הכהונות עשויות להיות באורכים שונים.','Coverage shown as observed. Terms can differ in length.');
 function render(gs,d){
  const index={h:JSON.parse(document.querySelector('#history-data').textContent),a:globalThis.govAnnualMetrics}, ordered=en?gs:[...gs].reverse(), results=ordered.map(g=>calc(g,index,d));
  const hasEstimate=results.some(r=>Object.values(r.out).some(list=>list.some(v=>v.estimateKind)));
  const partial=results.some(r=>!r.P[12].length), near=gs.some(g=>g.n===36)&&hasEstimate;
  const intro=hasEstimate?t('* הערכה, בלי פער רשמי. הכהונות עשויות להיות באורכים שונים.','* Estimate, no official gap. Terms may differ in length.'):formatWhy;
  const calculationNotes=[];
  const beforeVictims=gs.every(g=>g.e<='2000-01-01'), oldPair=gs.every(g=>g.e<='1970-01-01');let unavailable=0;
  const preciseCoverage=beforeVictims?`<p class="early-coverage-note">${t('סדרת קורבנות רצח פלילי מתחילה ב־2000. תיקי חקירה מוצגים בנפרד, כשיש כיסוי.','The criminal homicide victim series starts in 2000. Police murder files are shown separately where available.')}</p>`:'';
  const blocks=groups.map(([title,items],i)=>{
   const rows=items.map(([id,name,sub])=>{
    const [a,b]=pick(...results.map(r=>r.out[id]||[]));
    [a,b].forEach((v,j)=>{
     if(!v?.termFallback&&!v?.meta)return;
     if(!v.termFallback&&id==='consumption')return;
     const details=[v.method,v.note,v.termFallback&&!v.estimateKind&&Number.isFinite(v.total)?t(`${num(v.total,0)} בסך הכול`,`${num(v.total,0)} total`):null,!v.termFallback?v.meta:null,v.exposure?t(`${num(v.exposure,0)} שנות־אדם`,`${num(v.exposure,0)} person-years`):null].filter(Boolean);
     if(details.length)calculationNotes.push(`<li><strong>${name} · ${t('ממשלה','Gov.')} ${ordered[j].n}</strong> · ${details.join(' · ')}</li>`);
    });
    if((!a&&!b&&['homicideCases','giniSurvey','housing','debt'].includes(id))||(id==='homicide'&&beforeVictims))return '';
    const absent=oldPair&&!a&&!b;if(absent)unavailable++;
    const measured=a&&b&&!a.estimateKind&&!b.estimateKind;
    // Only mark a difference when both measured the same statistic on complete native periods.
    const align=measured&&a.complete&&b.complete&&a.step===b.step&&a.series===b.series&&a.unit===b.unit&&!a.endpoints&&!b.endpoints&&!a.one&&!b.one;
    // Compare observed endpoint changes in each completed term, even when the terms differ in length. Keep each window visible and never fill a gap.
    const matchedChange=measured&&a.endpoints&&b.endpoints&&!a.one&&!b.one&&!a.gaps&&!b.gaps&&a.step===b.step&&a.series===b.series&&a.unit===b.unit;
    const sameMeasure=a&&b&&a.step===b.step&&a.series===b.series&&a.unit===b.unit&&!a.one&&!b.one&&!a.gaps&&!b.gaps;
    const comparableEstimate=sameMeasure&&!a.endpoints&&!b.endpoints&&(a.termFallback||b.termFallback);
    // The defense share uses the same quarterly convention even when a term's latest quarters aren't published yet.
    const comparableConsumption=sameMeasure&&id==='consumption'&&a.step===3;
    const highlight=align||matchedChange||comparableEstimate||comparableConsumption?favoured(id,a.v,b.v,a.unit==='coeff'?4:2):-1;
    const newer=ordered.findIndex(g=>g.n===gs.at(-1).n), diff=align?(newer===0?a.v-b.v:b.v-a.v):null;
    const cell=(v,j)=>`<td data-gov="${ordered[j].n}">${!v&&ordered[j].n===35&&['poverty','gini'].includes(id)?`<strong class="missing">${t('אין נתון להשוואה','No comparable data')}</strong><small class="period">${t('אין שנת לוח מלאה בכהונה','No full calendar year in term')}</small>`:value(v,results[j].P,highlight===j,id)}${diff!==null&&newer===j?`<small class="term-gov-gap">${t('פער מול','Gap vs')} ${gs[0].n}: ${L(signed(diff,v.unit==='coeff'?4:2)+(v.unit==='pp'?t(' נק׳ אחוז',' pp'):''))}</small>`:''}</td>`;
    return row(name,sub,[a,b].map(cell).join(''),id,absent);
   }).join('');
   return `<section id="term-block-${i}" class="term-section" tabindex="-1"><h3 class="block-heading">${title}</h3>${table(title,rows,ordered)}</section>`;
  }).join('');
  const missingControl=unavailable?`<button class="term-missing-toggle" type="button" aria-pressed="false">${t(`הצגת מדדים ללא נתונים (${unavailable})`,`Show indicators with no data (${unavailable})`)}</button>`:'';
  const votes=ordered.map(g=>{const v=voteRows[g.n-1];if(!v||!Number.isFinite(v[0])||!Number.isFinite(v[1]))return `<td data-gov="${g.n}"><strong class="missing">${t('אין נתון מאומת','No verified figure')}</strong></td>`;const [yes,no,abs,day,src]=v;
   return `<td data-gov="${g.n}"><strong class="term-value">${L(rates(100*yes/(yes+no)))}</strong><span class="period">${t(`${yes} בעד, ${no} נגד`,`${yes} for, ${no} against`)}</span><small class="period">${abs===null?t('מספר נמנעים לא ידוע','Abstention count unknown'):t(`${abs} נמנעים`,`${abs} abstained`)} · ${L(fullDate(day))}</small>${src?`<small class="period">${link(src,t('פרוטוקול','Record'))}</small>`:''}</td>`;}).join('');
  const voteTitle=t('הצבעת כינון','Investiture vote');
  const sourceLinks=[link(popSource,t('למ״ס: אוכלוסייה','CBS population')),link(d.consSource,t('למ״ס: צריכה ציבורית','CBS public consumption')),link('https://www.cbs.gov.il/he/publications/DocLib/2026/2.ShnatonPopulation/st02_35.xlsx',t('למ״ס: עלייה','CBS aliyah')),link('https://www.cbs.gov.il/he/publications/DocLib/2026/yarhon1126/e4.xlsx',t('למ״ס: הגירה','CBS migration')),link('https://www.cbs.gov.il/he/mediarelease/DocLib/2023/293/01_23_293b.pdf',t('למ״ס: שיטות ההגירה','CBS migration definitions')),link('https://www.btl.gov.il/Publications/oni_report/Documents/luhot2024.xlsx',t('ביטוח לאומי: עוני וג׳יני','National Insurance: poverty and Gini')),link(index.h.memorialSource,t('יזכור','Izkor')),link(index.h.btl,t('לעד','La’ad')),link(countSource,t('למ״ס: תאונות, סדרה היסטורית','CBS: historical road deaths')),link(d.roadSources.at(-1),t('למ״ס: תאונות, הנתון העדכני','CBS: recent road deaths')),link('https://www.meida.org.il/wp-content/uploads/2026/12/Murder-victims.xlsx',t('נתוני משטרה: רצח','Police data: homicide')),link('https://edge.boi.gov.il/FusionEdgeServer/sdmx/v2/data/dataflow/BOI.STATISTICS/PS/1.0/DEF_TOTAL_R_GDP_A?format=csv',t('בנק ישראל: מאזן','Bank of Israel: balance')),link(index.h.econSources.gdp,t('הבנק העולמי: תמ״ג לנפש','World Bank: GDP per person')),link(index.h.econSources.cpi,t('הבנק העולמי: אינפלציה','World Bank: inflation')),...[['LRHUTTTTILM156S',t('אבטלה בישראל','Israel unemployment')],['OECDLRHUTTTTSTSAM',t('אבטלה ב־OECD','OECD unemployment')],['ISRGDPRQPSMEI',t('תמ״ג בישראל','Israel GDP')],['USAGDPRQPSMEI',t('תמ״ג בארה״ב','US GDP')],['ISRCPIALLMINMEI',t('מדד מחירים בישראל','Israel CPI')],['OECDCPALTT01IXOBM',t('מדד מחירים ב־OECD','OECD CPI')]].map(([id,l])=>link(`https://fred.stlouisfed.org/data/${id}`,l))];
  const econ=globalThis.govEconomicSeries;
  if(econ&&results.some(r=>r.out.housing?.length))sourceLinks.push(link(econ.sources.housing,t('BIS: מחירי דיור ריאליים','BIS: real house prices')),link(econ.sources.housingMirror,'FRED'));
  if(econ&&results.some(r=>r.out.debt?.length))sourceLinks.push(link(econ.sources.debt,t('קרן המטבע: חוב לתוצר','IMF: debt to GDP')));
  const econMethod=econ&&results.some(r=>r.out.debt?.length||r.out.housing?.length)?`<p>${t('דיור: שינוי מצטבר בין שני רבעונים מלאים לפחות בתוך הכהונה, מדד BIS (בסיס 2010 = 100). חוב: הפרש בנקודות אחוז בין קריאות סוף השנה של קרן המטבע בתוך הכהונה. בקריאה יחידה מוצגת הרמה בלבד. אומדן 2026 ותחזיות לא נכללים.','Housing: cumulative change between at least two full quarters in the term, from the BIS index (2010 = 100). Debt: percentage-point change between IMF year-end readings in the term. With only one reading, we show the level, not a change. The 2026 estimate and later projections are excluded.')}</p>`:'';
  const estimateMethod=hasEstimate?`<p>${t('נשתמש תחילה בנתונים חודשיים מתאימים. בחודש חלקי משקללים לפי חלקו בימים. האינפלציה משווה את ממוצע המדד באותם חודשים שנה קודם. כשאין ספירות חודשיות ובכהונה יש לפחות 270 ימים, בחלק מסדרות הספירה אפשר לחלק כל שנת מקור לפי ימי הכהונה בה, בתנאי שהכיסוי מלא וההגדרה לא השתנתה. מחלקים את הספירה בסך שנות־האדם: האוכלוסייה הממוצעת בכל שנה כפול חלק השנה בכהונה. אין חלוקה לינארית של ספירות שנתיות של רצח או של חללים. נתוני רצח לפי חודש נכללים רק אם סכומי השנה תואמים לסדרה.','Compatible monthly data come first. Partial months are weighted by their share of days. Inflation compares the mean index with the same months one year earlier. With no monthly counts, some count series use a proportional split of each source year for terms of at least 270 days, only when the source covers every year and the definition is unchanged. Counts are divided by person-years: each year’s mean resident population multiplied by the fraction of that year in office. Annual homicide and other fatality register counts are not prorated. Monthly homicide data are used only when the annual totals match the series.')}</p>${near?`<p>${t('ההערכות לממשלה 36 משתמשות בחלון 1 בינואר עד 28 בדצמבר 2022 (362 ימים), למעט אומדן הרצח שמכסה את כל הכהונה. בתמ״ג לנפש, במאזן, בעוני ובג׳יני הנתון השנתי משמש קירוב בלבד.','Gov. 36 estimates use Jan 1 to Dec 28, 2022 (362 days), except the homicide estimate, which covers the full term. Full-year GDP growth per person, fiscal balance, poverty and Gini are proxies only.')}</p>`:''}`:'';
  if(partial){
   for(const [k,label] of [['aliyah',t('למ״ס: עלייה חודשית','CBS: monthly aliyah')],['cpiEarly',t('למ״ס: מדד מחירים היסטורי','CBS: historical consumer prices')],['roads',t('למ״ס: הרוגי דרכים לפי חודש','CBS: monthly road deaths')],['homicide',t('משטרה: קורבנות רצח לפי חודש','Police: monthly homicide victims')]]){
    const src=d.normalization?.[k]?.source;if(src)for(const url of [].concat(src))sourceLinks.push(link(url,label));
   }
   if(gs.some(g=>g.n===36)&&d.normalization?.homicide?.revision2022?.source)sourceLinks.push(link(d.normalization.homicide.revision2022.source,t('ממ״מ: נרצחים ב־2022, נתון מעודכן','Knesset: revised 2022 homicide count')));
   for(const [id,label] of [['roads',t('ANYWAY: תאונות קטלניות לפי תאריך','ANYWAY: road deaths by date')],['security',t('יזכור: רשומות 2020–2022','Izkor: records for 2020–2022')],['civilians',t('לעד: רשומות לפי תאריך פטירה','La’ad: records by date of death')]]){
    const url=d.normalization?.datedSources?.[id];if(url&&gs.some(g=>d.normalization?.dated?.[g.n]?.[id]))for(const href of [].concat(url))sourceLinks.push(link(href,label));
   }
  }
  return `<div class="term-intro"><p>${intro}</p>${preciseCoverage}${missingControl}<div class="term-links" role="group" aria-label="${t('ניווט למדדים','Jump to indicators')}">${[...groups.map(x=>x[0]),voteTitle].map((s,i)=>`<button type="button" data-term-jump="${i}">${s}</button>`).join('')}</div></div>${blocks}<section id="term-block-3" class="term-section" tabindex="-1"><h3 class="block-heading">${voteTitle}</h3>${table(voteTitle,row(t('שיעור בעד','Vote share in favor'),t('מתוך בעד ונגד · לא מדד תוצאה','Of votes for or against · not a term outcome'),votes,'votes'),ordered)}</section><details class="method term-method"><summary>${t('שיטה ומקורות','Method and sources')}</summary><p>${t('ספירות מחולקות בסך שנות־האדם לפי אומדן האוכלוסייה הישראלית הממוצעת בלמ״ס (ללא זרים). לא מחברים חללי כוחות ביטחון והרוגי איבה: הרשומות עשויות לחפוף. תיקי רצח ונרצחים מוצגים בנפרד, ולנתוני היציאה והחזרה מוצגת שיטת הספירה. שיעור ההרוגים בכביש לנפש אינו סיכון לנסיעה.','Counts are divided by the sum of annual CBS Israeli resident populations (excluding foreigners) over the observed years. The two death registers may overlap and must not be added. Police cases and victims are separate, and the migration counting method is stated. Road deaths per resident are not risk per trip.')}</p><p>${t('מלבד ההערכות המסומנות, שנים שבהן הוחלפה ממשלה אינן מחולקות. שיעורים שנתיים מוצגים כממוצע תצפיות; כשיש נתוני צריכה רבעוניים, מוצג יחס הסכומים במחירים שוטפים, אחרת ממוצע שיעורי השנים. ב־2025 סדרת העוני ואי־השוויון היא אומדן ראשוני ואינה נכללת. כשאין כיסוי מלא על בסיס זהה, לא מוצג פער בין הממשלות.','Apart from labeled estimates, transition years are not split. Annual rates are averaged across observations. For consumption, quarterly shares use the ratio of current-price sums; the yearly fallback averages annual shares. Preliminary 2025 poverty and inequality figures are excluded. No government gap is calculated without complete data on the same basis.')}</p><p>${t('צבע הפער מבוסס על פער השינוי מול הייחוס, לא על כיוון השינוי בישראל. תמ״ג שעלה יותר או ירד פחות מהייחוס מקבל ירוק; באבטלה ירידה גדולה יותר, או עלייה קטנה יותר, מקבלת ירוק. כשמדדי המחירים עולים בשני הצדדים, עלייה קטנה יותר בישראל מסומנת בירוק. כשאחד מהם יורד או לא משתנה, הפער נשאר אפור. שינויי מחיר מחושבים ביחס לבסיס של כל סדרת מדדים, ולא כהפרש בין רמות המדד.','Gap color reflects the change gap vs the benchmark, not the sign of Israel’s change. For GDP, growing more or falling less is green. For unemployment, falling more or rising less is green. When prices rise in both places, a smaller rise in Israel is green. When either side falls or stays flat, the gap is gray. CPI changes use the ratio within each index, not the difference between index levels.')}</p><p>${t('שינוי בין שתי נקודות אינו שיעור שנתי. ההשוואה אינה מודדת את השפעת הממשלה.','Endpoint changes are not annualized. The comparison does not measure the government’s effect.')}</p>${estimateMethod}${econMethod}${calculationNotes.length?`<details class="term-calculation"><summary>${t('פירוט חישובים לפי מדד','Calculations by indicator')}</summary><ul>${calculationNotes.join('')}</ul></details>`:''}<p>${sourceLinks.join(' · ')}</p></details>`;
 }
 const headerModels=new WeakMap();
 function headerModel(d){
  if(headerModels.has(d))return headerModels.get(d);
  const index={h:JSON.parse(document.querySelector('#history-data').textContent),a:globalThis.govAnnualMetrics};
  const cohorts={modern:[],old:[],civil:[],homicide:[]},observed=new Map();
  const series={
   modern:index.a.migrationNew.filter(([y])=>y>=2010).map(([y,depart,returned])=>[y,returned-depart,depart,returned]),
   old:index.a.migrationOld.filter(([y])=>y<2010).map(([y,depart,returned])=>[y,returned-depart,depart,returned]),
   civil:index.h.civilian.filter(([y])=>y>=1950),homicide:d.homicide.vict.filter(([y])=>y>=2000)
  };
  const one=(g,ys,key)=>{
   const rows=series[key].filter(([y,n,dep,ret])=>y<=2025&&ys.has(y)&&Number.isFinite(n)&&Number.isFinite(d.pop[y])&&d.pop[y]>0&&(key==='civil'||key==='homicide'?n>=0:Number.isFinite(dep)&&Number.isFinite(ret)&&dep>=0&&ret>=0));
   if(!rows.length||rows.at(-1)[0]-rows[0][0]+1!==rows.length)return null;
   const exposure=sum(rows.map(([y])=>d.pop[y])),total=sum(rows.map(([,n])=>n)),isNet=key==='modern'||key==='old';
   return {series:key,gov:g.n,rate:(isNet?1000:100000)*total/exposure,exposure,total,period:span(rows[0][0],rows.at(-1)[0]),used:rows.length,expected:ys.size,
    ...(isNet?{depart:sum(rows.map(([, ,n])=>n)),returned:sum(rows.map(([, , ,n])=>n))}:{})};
  };
  for(const g of D.g.filter(g=>g.e&&!g.prov)){
   const ys=new Set(bounds(g,12).map(year)), data={};
   for(const key of Object.keys(cohorts)){const v=one(g,ys,key);if(v){data[key]=v;cohorts[key].push(v);}}
   observed.set(g.n,data);
  }
  const refs=Object.fromEntries(Object.entries(cohorts).map(([key,rows])=>[key,rows.length>=2?{avg:avg(rows.map(r=>r.rate)),members:rows.map(r=>r.gov)}:null]));
  const model={index,observed,refs};headerModels.set(d,model);return model;
 }
 function headerData(g,d){
  if(!g.e||g.prov)return {metrics:{},net:null,civil:null,homicide:null};
  const {index,observed,refs}=headerModel(d), {out}=calc(g,index,d), raw=observed.get(g.n)??{};
  const metrics=Object.fromEntries(['growth','unemployment','cpi','housing','debt'].map(k=>[k,out[k]?.find(v=>v.endpoints&&!v.gaps&&!v.estimateKind)??null]));
  const ref=v=>v?{...v,ref:refs[v.series]}:null;
  const net=ref([raw.modern,raw.old].filter(Boolean).sort((a,b)=>b.used-a.used)[0]);
  const exactCivil=out.civilians?.find(v=>v.unit==='100k'&&!v.estimateKind&&!v.gaps&&v.methodKey==='dated');
  const civil=ref(raw.civil)??(exactCivil?{...exactCivil,rate:exactCivil.v,ref:null}:null);
  return {metrics,net,civil,homicide:ref(raw.homicide)};
 }

 let data;
 globalThis.govCompletedComparison={load:()=>data??=(fetch(inputUrl).then(r=>{if(!r.ok)throw new Error('term data');return r.json();}).catch(e=>{data=null;throw e;})),render,headerData,favoured,winnerDescription,changeKind,changeMeaning};
})();
