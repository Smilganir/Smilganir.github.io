(()=>{
const root=document.querySelector('#historical-context'),data=JSON.parse(document.querySelector('#history-data').textContent),format=new Intl.NumberFormat('en-GB',{maximumFractionDigits:1}),dateFmt=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const day=s=>Date.parse(s+'T00:00:00Z'), yr=y=>day(`${y}-07-01`), date=s=>dateFmt.format(day(s)), start=day('1948-01-01'),end=day('2027-01-01');
const lang=document.documentElement.lang, en=lang==='en';
const countMeasures=new Set(['deaths','roads','homicide','migration']),countModes=new Map();
const per100k=k=>countMeasures.has(k)&&countModes.get(k)==='rate';
const population=globalThis.govCountPopulation;
const plotCount=(k,a,v)=>per100k(k)?Number.isFinite(v)&&population[a]?v*1e5/population[a]:NaN:v;
const countFmt=new Intl.NumberFormat(en?'en-GB':'he-IL',{maximumFractionDigits:2});
const countValue=(k,a,v)=>per100k(k)?countFmt.format(plotCount(k,a,v)):annualInt.format(v);
const countUnit=en?'Per 100,000 residents':'ל־100 אלף תושבים';
const countAbs=en?'Absolute count':'מספר מוחלט';
const countLabel=(k,a,v)=>per100k(k)?`${countValue(k,a,v)} ${countUnit.toLowerCase()} (${annualInt.format(v)} ${en?'absolute':'במוחלט'})`:annualInt.format(v);
const modeSwitch=k=>`<span class="hist-count-unit" dir="${en?'ltr':'rtl'}" role="group" aria-label="${safe((en?'Units: ':'יחידות: ')+chartLabels[k])}"><button type="button" data-count-unit="rate" data-count-key="${k}" aria-pressed="${per100k(k)}" aria-label="${countUnit}">${en?'Per 100K':'ל-100K'}</button><button type="button" data-count-unit="absolute" data-count-key="${k}" aria-pressed="${!per100k(k)}" aria-label="${countAbs}">${en?'Absolute':'מוחלט'}</button></span>`;
const missing1948=en?'1948: count only; no annual population average.':'1948: מספר מוחלט בלבד; אין ממוצע אוכלוסייה שנתי.';
const popLinks=['https://www.cbs.gov.il/he/publications/DocLib/2026/2.ShnatonPopulation/st02_01.xlsx','https://www.cbs.gov.il/he/publications/DocLib/2026/yarhon1126/b1.pdf'];
const countMethod=k=>((en?'Per 100,000 = count ÷ average Israeli resident population for that year × 100,000, excluding foreign residents. Partial 2026 figures retain their original cutoffs, are not annualized, and use the preliminary January–October 2026 mean population as a common denominator.':'ל־100 אלף = מספר מוחלט חלקי האוכלוסייה הישראלית הממוצעת באותה שנה, ללא תושבים זרים, כפול 100 אלף. נתוני 2026 החלקיים נשארים לפי מועדי החיתוך המקוריים, אינם מומרים לשנה מלאה, ומחולקים באומדן האוכלוסייה הממוצעת בינואר–אוקטובר 2026.')+(k==='migration'?' '+missing1948:''));
function rateDomain(range,ticks,values,floor){
 const valid=values.filter(Number.isFinite),opts={zero:true,floor,limits:range[0]===0?[0,Infinity]:[-Infinity,Infinity]};
 if(hasGovRange()||!valid.length)return chartDomain(range,ticks,valid,opts);
 const lo=Math.min(0,...valid)*1.06,hi=Math.max(floor,...valid)*1.06,ideal=(hi-lo)/5,power=10**Math.floor(Math.log10(ideal)),unit=[1,2,2.5,5,10].find(n=>n*power>=ideal)*power;
 const a=Math.floor(lo/unit),b=Math.ceil(hi/unit),grid=Array.from({length:b-a+1},(_,i)=>+((a+i)*unit).toPrecision(10));
 return {bounds:[grid[0],grid.at(-1)],ticks:grid,empty:false,scaled:false};
}
const firstDeathsYear=1950;for(const key of ['civilian','memorial'])data[key]=data[key].filter(([y])=>y>=firstDeathsYear);
const host=root.querySelector('.hist-panels'), tip=root.querySelector('.hist-detail'), eventList=root.querySelector('.hist-event-list');
const eventsToggle=root.querySelector('.hist-card-toggle'),eventTools=root.querySelector('#hist-event-tools'),eventLegend=root.querySelector('#hist-legend');
const expanded=button=>button.getAttribute('aria-expanded')==='true';
const requestedChart=new URLSearchParams(location.search).get('chart');
const initialCharts=requestedChart==='annual'?['migration','unemployment','deficit','poverty']:requestedChart==='roads'?['roads']:requestedChart==='vote'?['vote']:requestedChart==='deaths'?['deaths']:[];
let metricsOpen=initialCharts.length>0;
const charts=new Set(initialCharts), hasExtraChart=()=>[...charts].some(k=>!initialCharts.includes(k));
globalThis.isGovMetricChartOpen=key=>metricsOpen&&charts.has(key);
const chartOrder=['vote','deaths','homicide','roads','growth','inflation','defense','migration','unemployment','deficit','housing','debt','poverty'];
const openChartGroups=new Set();
const chartGroups={security:['deaths','defense'],society:['homicide','roads','migration','poverty'],economy:['growth','inflation','unemployment','deficit','housing','debt']};
const groupNames=en?{security:'Security',society:'Society',economy:'Economy'}:{security:'ביטחון',society:'חברה',economy:'כלכלה'};
function syncChartGroups(control){
 for(const button of control.querySelectorAll('[data-chart-group]')){
  const id=button.dataset.chartGroup, keys=chartGroups[id], count=keys.filter(k=>charts.has(k)).length, isOpen=openChartGroups.has(id);
  const state=count===keys.length?'true':count?'mixed':'false';
  button.setAttribute('aria-expanded',String(isOpen));button.dataset.selection=state;
  button.firstElementChild.textContent=isOpen?(state==='mixed'?'−':state==='true'?'✓':'▾'):'▸';
  control.querySelector(`[data-chart-members="${id}"]`).hidden=!isOpen;
 }
}
let inflationFocus=true;
const homicideRows={"files":[[1970,46],[1971,31],[1972,49],[1973,27],[1974,49],[1975,44],[1976,55],[1977,55],[1978,59],[1979,58],[1980,80],[1981,84],[1982,74],[1983,75],[1984,77],[1985,86],[1986,73],[1987,58],[1988,70],[1989,122],[1990,107],[1991,100],[1992,91],[1993,96],[1994,114],[1995,112],[1996,117],[1997,156],[1998,147],[1999,137]],"vict":[[2000,154],[2001,193],[2002,208],[2003,171],[2004,159],[2005,169],[2006,153],[2007,135],[2008,120],[2009,144],[2010,150],[2011,147],[2012,128],[2013,131],[2014,129],[2015,120],[2016,110],[2017,136],[2018,124],[2019,142],[2020,147],[2021,173],[2022,148],[2023,300],[2024,282],[2025,308]],"partial":[2026,193]};
const chartLabels=en?{deaths:'Deaths',homicide:'Homicide',roads:'Road deaths',vote:'Investiture votes',growth:'GDP growth per person',defense:'Public consumption',inflation:'Inflation',aliyah:'Aliyah',unemployment:'Unemployment',deficit:'General government deficit (% of GDP)',housing:'Real house prices',debt:'General government gross debt (% of GDP)',migration:'Aliyah, return and emigration',poverty:'Poverty and inequality'}:{deaths:'הרוגים',homicide:'רצח',roads:'הרוגים בתאונות דרכים',vote:'הצבעת כינון',growth:'צמיחה לנפש',defense:'צריכה ציבורית',inflation:'אינפלציה',aliyah:'עלייה',unemployment:'אבטלה',deficit:'גירעון הממשלה הרחבה (% מהתמ״ג)',housing:'מחירי דיור ריאליים',debt:'החוב הגולמי של הממשלה הרחבה (% מהתמ״ג)',migration:'עלייה, חזרה וירידה מהארץ',poverty:'עוני ואי־שוויון'};
const annualData=globalThis.govAnnualMetrics, publishedEconomy=globalThis.govEconomicSeries;
const benchmarkData=globalThis.govBenchmarkData;
const benchmarkColor='var(--hist-neutral)',decColor='var(--hist-eco)';
const benchmarkSources={labor:'https://fred.stlouisfed.org/data/OECDLRHUTTTTSTSAM',dec:'https://fred.stlouisfed.org/data/CPALTT01ILM659N',dec25:'https://www.cbs.gov.il/he/mediarelease/Madad/DocLib/2026/017/10_26_017b.pdf',target:'https://boi.org.il/en/communication-and-publications/press-releases/6-11-24/'};
const benchmarkLink=(s,t)=>`<a href="${benchmarkSources[s]}" target="_blank" rel="noopener">${t}</a>`;
const boundText=en?'Target <bdi dir="ltr">1%–3%</bdi>':'יעד <bdi dir="ltr">1%–3%</bdi>';
const decText=en?'Israel · Dec/Dec':'ישראל · דצמבר מול דצמבר';
const oecdText=en?'OECD aggregate':'OECD';
const oecdLabor=new Map(benchmarkData.unemployment),decCpi=new Map(benchmarkData.decInflation);
const gapsConnect=(a,b)=>b[0]===a[0]+1;
function benchmarkVisible(rows){return rows.some(([a])=>rangeYearOverlaps(a))||lineWindow(rows,row=>row[1],gapsConnect).length>0;}
function benchmarkPath(rows,px,y,cls,name){let prev=null;const d=rows.map(([a,v])=>{const c=prev===a-1?'L':'M';prev=a;return `${c}${px(a)} ${y(v)}`;}).join(' ');return `<path class="benchmark-series ${cls}" data-benchmark="${name}" d="${d}"/>`;}
const benchmarkKey=(name,text,cls='')=>`<span data-benchmark-key="${name}" class="benchmark-key ${cls}"><i aria-hidden="true"></i>${text}</span>`;
const benchmarkPointText=(y,k)=>{const v=(k==='unemployment'?oecdLabor:decCpi).get(y);return Number.isFinite(v)?` · ${k==='unemployment'?oecdText:decText}: ${format.format(v)}%`:'';};
const annualLabels=['aliyah','unemployment','deficit','migration','poverty'];
const annualSources={aliyah:'https://www.cbs.gov.il/he/publications/DocLib/2026/2.ShnatonPopulation/st02_35.xlsx',unemployment:'https://www.cbs.gov.il/he/publications/DocLib/2026/9.ShnatonLabourMarket/st09_01x.xlsx',deficit:'https://edge.boi.gov.il/FusionEdgeServer/sdmx/v2/data/dataflow/BOI.STATISTICS/PS/1.0/DEF_TOTAL_R_GDP_A?format=csv'};
const deficitNotes='https://www.boi.org.il/media/u4zp5dm5/chap-6e-2025.pdf';
const unemploymentBreaks={1965:en?'Survey weights changed in 1963.':'שקלול הסקר השתנה ב־1963.',1967:en?'Survey questionnaire changed; army representation changed in 1966.':'שאלון הסקר השתנה; ייצוג אנשי הצבא השתנה ב־1966.',1968:en?'East Jerusalem included from 1968.':'מזרח ירושלים נכללת מ־1968.',1973:en?'Updated census estimates; earlier data excluded potential immigrants and temporary residents.':'אומדני מפקד מעודכנים; קודם לכן לא נכללו עולים בכוח ותושבים ארעיים.',1978:en?'CBS reports two versions; this chart uses the new questionnaire (3.4%).':'הלמ״ס מציגה שתי גרסאות; כאן מוצג השאלון החדש (3.4%).',1985:en?'Age 15+ on revised census estimates; the parallel 14+ rate is also 6.7%.':'בני 15 ומעלה לפי אומדני מפקד מתוקנים; גם בשורת בני 14 ומעלה נמדדו 6.7%.',1995:en?'Revised labour-force definition (6.87%); old-definition rate: 6.3%.':'הגדרת כוח עבודה מעודכנת (6.87%); לפי ההגדרה הקודמת: 6.3%.',1998:en?'New survey weights and revised census estimates.':'שיטת ניפוח חדשה ואומדני מפקד מתוקנים.',2001:en?'New weighting groups.':'קבוצות ניפוח חדשות.',2009:en?'2008 census estimates and updated labour-force definition.':'אומדני מפקד 2008 והגדרה מעודכנת של כוח העבודה.',2012:en?'Monthly survey and entire labour force, including compulsory and permanent military service.':'סקר חודשי וכלל כוח העבודה, כולל שירות חובה וקבע.',2024:en?'From September 2024: 2008 census estimates combined with monthly changes based on the 2022 census.':'מספטמבר 2024: אומדני מפקד 2008 בשילוב שינויים חודשיים לפי אומדני מפקד 2022.'};
const annualCfg={aliyah:{range:[0,250000],ticks:[0,50000,100000,150000,200000,250000],tone:'var(--hist-eco)',rangeText:'1948–2025',sub:en?'Immigrants per year (axis in thousands)':'מספר עולים בשנה (ציר באלפים)',caveat:en?'1948 is partial (from 15 May).':'1948 חלקית (מ־15 במאי).',methods:en?'CBS 2.35 total includes immigrants, potential immigrants and tourists who changed to immigrant status. From 1970, it excludes immigrating citizens. COVID-19 restrictions may have affected the 2020–2022 figures.':'הסך הכולל בלוח 2.35 כולל עולים, עולים בכוח ותיירים ששינו מעמד לעולים. משנת 1970 לא נכללים אזרחים עולים. מגבלות הקורונה עשויות היו להשפיע על נתוני 2020–2022.'},unemployment:{range:[0,12],ticks:[0,3,6,9,12],tone:'var(--hist-infl)',rangeText:'1960–2025',sub:en?'Share of the labour force':'שיעור מכוח העבודה',caveat:en?'Missing years are blank. Lines stop at changes in definition or survey.':'שנים ללא נתון נשארות ריקות. הקו נקטע בשינויי הגדרה או שיטת סקר.',methods:en?'CBS 9.01, overall unemployment as a share of the labour force. Isolated annual observations before 1992; the November 1955 observation is excluded because it is not annual. Where the table gives two estimates for the same year, the revised version is shown. Ages 14+ before 1985 and 15+ from 1985. Civilian labour force through 2011; entire labour force since 2012. The weighting change started in September 2024. The 2025 annual total is 2.9% as displayed by CBS.':'לוח למ״ס 9.01: שיעור הבלתי מועסקים מכלל כוח העבודה. לפני 1992 יש נתונים שנתיים רק בחלק מהשנים; נתון נובמבר 1955 אינו שנתי ולכן לא מוצג. כשבלוח שתי גרסאות לשנה, מוצג האומדן המעודכן. בני 14 ומעלה לפני 1985 ובני 15 ומעלה מ־1985. עד 2011 כוח עבודה אזרחי, ומ־2012 כלל כוח העבודה. שינוי השקלול החל בספטמבר 2024. הנתון השנתי ל־2025 הוא 2.9%, בעיגול הלמ״ס.'},deficit:{range:[-15,0],ticks:[-15,-12,-9,-6,-3,0],tone:'var(--hist-neutral)',rangeText:'1995–2025',sub:en?'% of GDP · negative = deficit':'אחוזי תוצר · ערך שלילי = גירעון',caveat:en?'Bank of Israel series, not the central government budget deficit.':'סדרת בנק ישראל, לא הגירעון בתקציב המדינה.',methods:en?'Bank of Israel DEF_TOTAL_R_GDP_A, general government (S13), as a share of GDP. The source sign is retained. The Bank of Israel treats land sales as financing in its adjusted general government measure.':'סדרת בנק ישראל DEF_TOTAL_R_GDP_A לממשלה הרחבה (S13), באחוזי תוצר. הסימן נשמר כפי שהוא במקור. בחישוב המתואם של בנק ישראל מכירת קרקעות נרשמת כמימון.'}};
const annualInt=new Intl.NumberFormat(en?'en':'he',{maximumFractionDigits:0});
const annualText=(k,v)=>k==='aliyah'?annualInt.format(v):k==='deficit'?`${v.toFixed(2).replace(/^-/, '−')}%`:`${v.toFixed(1)}%`;
function annualNote(k,a){return k==='unemployment'?unemploymentBreaks[a]??'':k==='aliyah'&&a===1948?(en?'Partial year: 15 May to 31 December.':'שנה חלקית: 15 במאי עד 31 בדצמבר.'):k==='aliyah'&&a===1970?(en?'Immigrating citizens excluded from 1970.':'משנת 1970 לא נכללים אזרחים עולים.'):k==='aliyah'&&a>=2020&&a<=2022?(en?'COVID-19 restrictions may have affected the figure.':'מגבלות הקורונה עשויות היו להשפיע על הנתון.') :'';}
// A filtered chart uses the periods still on screen. Full history keeps its established scale.
function annualInView(a,k){return rangeYearOverlaps(a)&&!(a===2026&&partialEnd[k]&&rangeStart()>=day(partialEnd[k]));}
function chartDomain(old,ticks,values,{zero=false,floor=0,limits=[-Infinity,Infinity]}={}){
 const v=values.filter(Number.isFinite);
 if(!hasGovRange()||!v.length)return {bounds:old,ticks,empty:hasGovRange()&&!v.length,scaled:false};
 const lo=Math.min(...v,...(zero?[0]:[])),hi=Math.max(...v,...(zero?[0]:[]));
 const span=Math.max(hi-lo,floor),pad=Math.max(span*.08,(floor-(hi-lo))/2);
 const min=Math.max(limits[0],zero&&lo===0&&hi>0?0:lo-pad), max=Math.min(limits[1],zero&&hi===0&&lo<0?0:hi+pad);
 if(!(max>min))return {bounds:old,ticks,empty:false,scaled:false};
 const ideal=(max-min)/4,power=10**Math.floor(Math.log10(ideal)),unit=[1,2,2.5,5,10].find(n=>n*power>=ideal)*power;
 const valuesOut=[];for(let i=Math.ceil((min/unit)-1e-8);i<=Math.floor((max/unit)+1e-8);i++)valuesOut.push(+(i*unit).toPrecision(10));
 return {bounds:[min,max],ticks:valuesOut,empty:false,scaled:true};
}
const scaleY=(top,bottom,d)=>v=>+(bottom-(v-d.bounds[0])*(bottom-top)/(d.bounds[1]-d.bounds[0])).toFixed(3);
const axisNumber=v=>String(v).replace(/^-/, '−');
const scaleMeta=(d,top,bottom)=>`<g class="plot-scale" data-y-min="${d.bounds[0]}" data-y-max="${d.bounds[1]}" data-y-scaled="${d.scaled}" data-plot-top="${top}" data-plot-bottom="${bottom}"></g>`;
function lineWindow(rows,value,connect){
 if(!hasGovRange())return [];
 const first=rangeStart(),last=rangeEnd(),vals=[];
 for(let i=1;i<rows.length;i++){
  const a=rows[i-1],b=rows[i],x=yr(a[0]),z=yr(b[0]),u=value(a),v=value(b);
  if(!Number.isFinite(u)||!Number.isFinite(v)||!connect(a,b)||z<=x)continue;
  for(const edge of [first,last])if(edge>x&&edge<z)vals.push(u+(v-u)*(edge-x)/(z-x));
 }
 return vals;
}
function lowerPublishedEconomy(k,mkSvg,x,years,left,right,compact){
 const housing=k==='housing',rows=publishedEconomy[k],title=chartLabels[k],top=10,bottom=chartTall(k,compact?96:115,compact?174:210),H=bottom+21;
 const plotDate=s=>housing?new Date(day(s)+44*86400000).toISOString().slice(0,10):s;
 const px=s=>x(day(plotDate(s))),tone=housing?'var(--hist-eco)':'var(--hist-neutral)';
 const view=rows.filter(([s])=>day(plotDate(s))>=rangeStart()&&day(plotDate(s))<rangeEnd());
 const c=chartDomain(housing?[50,210]:[45,105],housing?[50,100,150,200]:[50,65,80,95],view.map(([,v])=>v),{floor:4,limits:[0,Infinity]});
 const y=scaleY(top,bottom,c),unit=housing?'':'%',f=v=>`${axisNumber(v)}${unit}`;
 let svg=scaleMeta(c,top,bottom)+extraGrid(x,left,right,top,bottom,c.ticks,y,f)+extraAxis(x,years,H);
 svg+=`<path d="${extraLine(rows,px,y)}" fill="none" stroke="${tone}" stroke-width="1.8"/>`;
 for(const [s,v] of view){
  const X=px(s),Y=y(v),q=1+Math.floor((+s.slice(5,7)-1)/3),year=s.slice(0,4),name=housing?(en?`Q${q} ${year}`:`רבעון ${q}, ${year}`):year;
  const reading=housing?v.toFixed(2):v.toFixed(1);
  svg+=`<g class="annual-mark" data-addon="${k}" data-addon-year="${year}" data-observation-date="${plotDate(s)}" data-native-period="${s}" data-period-label="${safe(name)}" data-series-value="${reading}" data-chart-tip="${safe(`${name} · ${reading}${unit}`)}" role="button" tabindex="0" aria-label="${safe(`${name} · ${reading}${unit}`)}"><circle cx="${X}" cy="${Y}" r="5" fill="transparent"/><circle cx="${X}" cy="${Y}" r="2.05" fill="${tone}"/></g>`;
 }
 if(c.empty)svg+=`<text x="${(left+right)/2}" y="${top+24}" text-anchor="middle">${en?'No observations in this range':'אין תצפיות בטווח הזה'}</text>`;
 const period=housing?(en?'Q1 1994–Q2 2026 · 2010 = 100':'רבעון 1, 1994 עד רבעון 2, 2026 · בסיס 2010 = 100'):(en?'2000–2025 · year-end ratios':'2000–2025 · נתוני סוף שנה');
 const method=housing?(en?'Each point is a published quarterly real price index. Quarter points are placed in the middle of their quarter. No earlier points are inferred.':'כל נקודה היא מדד מחירים ריאלי רבעוני שפורסם ומוצגת באמצע הרבעון. לא משלימים רבעונים מוקדמים יותר.'):(en?`IMF WEO October 2026. Annual readings through 2025 only. The 2026 estimate (${publishedEconomy.debtProjection[1].toFixed(1)}%) and later projections are excluded from the line and term comparisons.`:`תחזית קרן המטבע, אוקטובר 2026. מוצגים נתונים שנתיים עד 2025. אומדן 2026 (${publishedEconomy.debtProjection[1].toFixed(1)}%) ותחזיות להמשך אינם כלולים בקו ובהשוואת הכהונות.`);
 const source=`<a href="${publishedEconomy.sources[k]}" target="_blank" rel="noopener noreferrer">${housing?'BIS':'IMF WEO'}</a>`;
 return `<div class="hist-votes-legend annual-legend" dir="${en?'ltr':'rtl'}">${resizeChartButton(k,title)}${chartHeading(k,title)}<span><i style="--swatch:${tone}"></i>${period}</span></div>`+mkSvg(`hist-econ-svg hist-${k}-svg annual-svg`,H,title,svg)+extraCaption(period,source,method,k);
}
function lowerAnnualChart(k,mkSvg,x,years,left,right,compact){
 const c=annualCfg[k],rows=annualData[k],top=10,bottom=chartTall(k,compact?96:115,compact?174:210),H=bottom+19,px=a=>x(yr(a));
 const values=rows.filter(([a])=>annualInView(a,k)).map(([,v])=>v);
 if(k==='unemployment'){if(annualInView(2026,k))values.push(annualData.unemploymentPartial.estimate);values.push(...lineWindow(rows,row=>row[1],(a,b)=>b[0]===a[0]+1&&!unemploymentBreaks[b[0]]));}
 const refs=k==='unemployment'?benchmarkData.unemployment:[], showBench=benchmarkVisible(refs);
 if(showBench)values.push(...refs.filter(([a])=>annualInView(a,k)).map(([,v])=>v),...lineWindow(refs,row=>row[1],gapsConnect));
 const d=chartDomain(c.range,c.ticks,values,{zero:k!=='unemployment',floor:k==='aliyah'?10000:.5,limits:k==='unemployment'?[0,100]:[-Infinity,Infinity]}),y=scaleY(top,bottom,d);
 const tail=k==='unemployment'?'<span class="annual-break-key">'+(en?'Dashed guide: change in method':'קו מקווקו: שינוי בשיטה')+'</span>':'';
 let svg=scaleMeta(d,top,bottom)+'<rect class="hist-selected-period" aria-hidden="true"/>'+D.g.map(g=>`<line class="hist-guide" x1="${x(day(g.s))}" x2="${x(day(g.s))}" y1="${top}" y2="${bottom}"/>`).join('');
 svg+=d.ticks.map(v=>`<line class="hist-rule${v===0?' zero':''}" x1="${left}" x2="${right}" y1="${y(v)}" y2="${y(v)}"/><text x="${left-4}" y="${y(v)+3}" text-anchor="end">${k==='aliyah'?v/1000:`${axisNumber(v)}%`}</text>`).join('');
 if(showBench)svg+=benchmarkPath(refs,px,y,'benchmark-oecd','unemployment');
 if(k==='unemployment')svg+=[1985,1995,1998,2001,2009,2012,2024].map(a=>{const X=x(day(a===2024?'2024-09-01':`${a}-01-01`));return `<line class="annual-break" data-annual-break="${a}" x1="${X}" x2="${X}" y1="${top}" y2="${bottom}"/>`;}).join('');
 if(k==='unemployment'){let prev=null;const d=rows.map(([a,v])=>{const follow=prev!==null&&a===prev+1&&!unemploymentBreaks[a];prev=a;return `${follow?'L':'M'}${px(a)} ${y(v)}`;}).join(' ');svg+=`<path class="annual-line" d="${d}"/>`;}
 svg+=rows.map(([a,v],i)=>{const X=px(a),lo=x(day(a===1948?'1948-05-15':`${a}-01-01`)),hi=x(day(`${a+1}-01-01`)),l=lo+(hi-lo)*.12,w=(hi-lo)*.76,Y=y(v),zero=y(0),text=`${a} · ${annualText(k,v)}${k==='unemployment'?benchmarkPointText(a,k):''}${a===1948?(en?' · partial year':' · שנה חלקית'):''}`,style=k==='unemployment'?`<circle class="annual-point" cx="${X}" cy="${Y}" r="2.65"/>`:`<rect class="annual-bar${a===1948?' annual-partial':''}" x="${l}" y="${Math.min(Y,zero)}" width="${w}" height="${Math.abs(Y-zero)}"/>`;
 return `<g class="annual-mark" style="--annual-tone:${c.tone}" data-annual-key="${k}" data-annual-index="${i}" data-annual-year="${a}" data-annual-value="${v}" data-chart-tip="${safe(text)}" aria-label="${safe(text)}" role="button" tabindex="0"><rect x="${lo}" y="${top}" width="${hi-lo}" height="${bottom-top}" fill="transparent" aria-hidden="true"/>${style}</g>`;
 }).join('');
 if(k==='unemployment'&&annualInView(2026,k))svg+=partialUnemploymentMark(x,y,top,bottom,right,c.tone);
 svg+=chartValueLabels([{name:chartLabels[k],color:c.tone,points:rows.filter(([a])=>a!==1948&&a!==2024).map(([a,v])=>({date:a,v,x:px(a),y:y(v),text:annualText(k,v)}))},...(showBench?[{name:oecdText,color:benchmarkColor,points:refs.map(([a,v])=>({date:a,v,x:px(a),y:y(v),text:format.format(v)+'%'}))}]:[])],left,right,bottom);
 svg+=extraAxis(x,years,H);
 const labels=`<div class="hist-votes-legend annual-legend" dir="${en?'ltr':'rtl'}">${resizeChartButton(k,chartLabels[k])}${chartHeading(k,chartLabels[k])}<span><i style="--swatch:${c.tone}"></i>${k==='deficit'?'':`${c.sub} · `}<bdi>${c.rangeText}</bdi></span>${tail}${showBench?benchmarkKey('unemployment',oecdText):''}</div>`;
 const visible=k==='deficit'?(en?'2026: No comparable general-government figure.':'2026: אין נתון בר־השוואה לממשלה הרחבה.'):k==='unemployment'?(en?'2026 partial: January–October.':'2026 חלקית: ינואר–אוקטובר.'):c.caveat;
 const source=en?(k==='deficit'?'Bank of Israel':'CBS'):(k==='deficit'?'בנק ישראל':'למ״ס');
 const context=k==='deficit'?`${c.caveat} <a href="${deficitNotes}" target="_blank" rel="noopener">${en?'Bank of Israel annual report':'דוח בנק ישראל'}</a>`:k==='unemployment'?`${c.caveat} ${en?'The 2026 point is the average of ten monthly rates under the new survey definition.':'נקודת 2026 היא ממוצע של עשרה שיעורים חודשיים לפי הגדרת הסקר החדשה.'} ${srcLabel('unempMethod',en?'Survey change':'שינוי השיטה')}`:'';
 return labels+mkSvg(`hist-econ-svg hist-${k}-svg annual-svg`,H,chartLabels[k],svg.replace('<path class="annual-line"',`<path style="--annual-tone:${c.tone}" class="annual-line"`))+extraCaption(visible,`<a href="${annualSources[k]}" target="_blank" rel="noopener">${source}</a>`,`${c.methods} ${context}${k==='unemployment'?' '+(en?'The dashed line is the OECD aggregate unemployment rate, age 15+, seasonally adjusted. Each point averages 12 months (2001–2024). October 2025 is missing from the OECD series. The Israeli CBS historical series has measurement changes; 2026 is not a full-year point.':'הקו המקווקו הוא שיעור האבטלה בכלל מדינות ה־OECD, גיל 15 ומעלה, מנוכה עונתיות. כל נקודה היא ממוצע של 12 חודשים (2001–2024). אוקטובר 2025 חסר בסדרת ה־OECD. בסדרת הלמ״ס יש שינויי מדידה; נתון 2026 אינו שנתי.')+' '+benchmarkLink('labor','OECD / FRED'):''}`,k);

}

const addSources={oldOut:'https://www.cbs.gov.il/he/mediarelease/DocLib/2023/293/01_23_293t2.pdf',oldIn:'https://www.cbs.gov.il/he/mediarelease/DocLib/2023/293/01_23_293t6.pdf',oldMethod:'https://www.cbs.gov.il/he/mediarelease/DocLib/2023/293/01_23_293b.pdf',new:'https://www.cbs.gov.il/he/publications/DocLib/2026/yarhon1126/e4.xlsx',early:'https://www.btl.gov.il/Publications/Skira_shnatit/2024/Documents/chap-02-oni_.pdf',poverty:'https://www.btl.gov.il/Publications/oni_report/Documents/luhot2024.xlsx',unemp:'https://apis.cbs.gov.il/series/data/list?format=json&id=40013&lang=en',unempMethod:'https://www.cbs.gov.il/he/mediarelease/DocLib/2026/372/20_26_372e.pdf'};
const additiveTexts={old:en?'Old method':'שיטה ישנה',new:en?'New method':'שיטה חדשה',away:en?'Departed':'יצאו',back:en?'Returned':'חזרו',estimate:en?'2025 preliminary estimate':'אומדן ראשוני ל־2025',partialUn:en?'2026 partial':'2026 חלקי',po:en?'People below the poverty line':'שיעור הנפשות מתחת לקו העוני',gi:en?'Gini coefficient':'מדד ג׳יני'};
const srcLabel=(s,t)=>`<a href="${addSources[s]}" target="_blank" rel="noopener">${t}</a>`;
const chartInfoCopy=en?{
 deaths:'The registers count security-force deaths and civilian deaths from hostile acts by year. Higher means more recorded deaths, but the registers can overlap, so do not add the two as a count of distinct people.',
 homicide:'The chart counts police murder investigations through 1999 and individual criminal homicide victims from 2000. Higher means more cases or more victims within that series. The two counts are not directly comparable.',
 roads:'The CBS counts people who died, not crashes, by the year of the crash. Under the current rule, deaths within 30 days count. Higher means more deaths, not necessarily greater risk per trip.',
 growth:'The yearly percentage change in inflation-adjusted GDP divided by population. Higher means faster growth in output per person; below zero means it fell. It does not measure how income was shared.',
 inflation:'The percentage change in the average consumer price index from the previous year. Higher means prices rose faster. Negative means prices fell; lower inflation is not the same as lower prices.',
 defense:'Civilian and defense consumption are each divided by total public consumption, at current prices. Higher means a larger share of that total, not necessarily more spending in absolute terms or a better outcome.',
 vote:'Each bar divides votes for and against by their combined total. More votes for mean more support among those voting for or against, not a rating of government performance.',
 migration:'The black mark is immigrants plus returning Israelis minus departing Israelis. Above zero means more arrivals than departures in these counts; below zero means the reverse. Neither is inherently good or bad.',
 unemployment:'The number unemployed divided by the labour force (employed plus unemployed). Higher means more of the labour force is seeking work without a job; lower is generally better but can also reflect people leaving the labour force.',
 deficit:'General-government revenue minus expenditure, divided by GDP. A more negative value means a larger deficit relative to GDP. A value closer to zero means a smaller deficit, not necessarily better policy.',
 housing:'The BIS residential property-price index for Israel, adjusted for inflation. 2010 = 100. These are price changes in real terms, not housing affordability or prices in shekels.',
 debt:'Gross general government debt divided by annual GDP, from the IMF World Economic Outlook. This is the stock of outstanding debt, not the annual deficit.',
 poverty:'The share of people whose household income after taxes and transfers, adjusted for household size, is below half the median. Higher means more people below this relative poverty line.',
 gini:'Gini measures how unevenly net income is shared. It is twice the area between the cumulative income curve and the line of perfect equality. 0 means equal incomes; 1 is maximum inequality. Higher means less equality, not more poverty.',
 aliyah:'The CBS counts people granted immigrant status in each year under its published definitions. Higher means more immigrants recorded, not a judgment about outcomes.'
}:{
 deaths:'המאגרים סופרים לפי שנה חללי מערכות ישראל ואזרחים שנהרגו בפעולות איבה. ערך גבוה פירושו יותר הרוגים שנרשמו. תיתכן חפיפה בין המאגרים, ולכן אין לחבר אותם לספירת אנשים ייחודיים.',
 homicide:'עד 1999 נספרים תיקי חקירת רצח, ומ־2000 נספרים בני אדם שנרצחו על רקע פלילי. ערך גבוה פירושו יותר תיקים או יותר נרצחים באותה סדרה. אי אפשר להשוות ישירות בין שתי הספירות.',
 roads:'הלמ״ס סופרת בני אדם שנהרגו, לא תאונות, לפי שנת התאונה. לפי הכלל הנוכחי נספרים מי שנפטרו תוך 30 יום. ערך גבוה פירושו יותר הרוגים, לא בהכרח יותר סיכון לכל נסיעה.',
 growth:'השינוי השנתי באחוזים בתמ״ג בניכוי שינויי מחירים ולכל תושב. ערך גבוה פירושו שהתוצר לנפש גדל מהר יותר; מתחת לאפס הוא הצטמצם. המדד לא אומר איך ההכנסה מתחלקת.',
 inflation:'השינוי באחוזים בממוצע מדד המחירים לצרכן לעומת השנה הקודמת. ערך גבוה פירושו שהמחירים עלו מהר יותר. ערך שלילי פירושו ירידת מחירים; אינפלציה נמוכה אינה בהכרח ירידת מחירים.',
 defense:'הצריכה האזרחית והביטחונית מחולקות כל אחת בסך הצריכה הציבורית, במחירים שוטפים. שיעור גבוה פירושו נתח גדול יותר מהסך, לא בהכרח הוצאה גדולה יותר או תוצאה טובה יותר.',
 vote:'כל עמודה מציגה את שיעור הקולות בעד ונגד מסכום הקולות בעד ונגד. שיעור גבוה יותר בעד משמעו יותר תמיכה בקרב המצביעים האלה, לא דירוג של תפקוד הממשלה.',
 migration:'הפס השחור הוא מספר העולים והישראלים שחזרו, פחות הישראלים שיצאו. מעל אפס נרשמו יותר נכנסים מיוצאים, ומתחת לאפס להפך. אין כאן ציון טוב או רע.',
 unemployment:'מספר הבלתי מועסקים חלקי כוח העבודה (מועסקים ובלתי מועסקים). ערך גבוה פירושו ששיעור גדול יותר מכוח העבודה מחפש עבודה. ערך נמוך בדרך כלל עדיף, אבל יכול לשקף גם יציאה מכוח העבודה.',
 deficit:'הכנסות הממשלה הרחבה פחות הוצאותיה, חלקי התמ״ג. ככל שהערך שלילי יותר, הגירעון גדול יותר ביחס לתוצר. קרוב לאפס פירושו גירעון קטן יותר, לא בהכרח מדיניות טובה יותר.',
 housing:'מדד מחירי נכסי מגורים בישראל של הבנק להסדרי סליקה בין־לאומיים (BIS), בניכוי אינפלציה. בסיס 2010 = 100. המדד אינו מחיר בשקלים או מדד ליכולת לרכוש דירה.',
 debt:'החוב הגולמי של הממשלה הרחבה חלקי התמ״ג השנתי, לפי תחזית הכלכלה העולמית של קרן המטבע. זהו מלאי חוב, לא גירעון שנתי.',
 poverty:'שיעור האנשים שהכנסת משק הבית שלהם אחרי מסים וקצבאות, בהתאמה לגודל המשפחה, נמוכה ממחצית ההכנסה החציונית. שיעור גבוה פירושו יותר אנשים מתחת לקו העוני היחסי.',
 gini:'מדד ג׳יני מודד אי־שוויון בהכנסה נטו. הוא שווה לפעמיים השטח שבין עקומת חלוקת ההכנסות לקו השוויון המלא. 0 פירושו הכנסות שוות; 1 הוא אי־שוויון מרבי. ערך גבוה פירושו פחות שוויון, לא בהכרח יותר עוני.',
 aliyah:'הלמ״ס סופרת עולים בכל שנה לפי הגדרות הסדרה שלה. ערך גבוה פירושו יותר עולים שנרשמו, לא ציון לתוצאה.'
};
const chartInfoNotes=new Map();
const chartInfoButton=(k,title)=>`<button type="button" class="hom-info chart-info-inline" data-chart-info="${k}" data-chart-info-title="${safe(title)}" aria-haspopup="dialog" aria-controls="metric-method" aria-expanded="false" aria-label="${safe((en?'About ': 'על המדד: ')+title)}"><span aria-hidden="true">i</span></button>`;
const metricTitle=(title,color='')=>`<span class="metric-title-pair" dir="${en?'ltr':'rtl'}"><b${color?` style="color:${color}"`:''}>${safe(title)}</b></span>`;
const investitureScatterButton=()=>`<button type="button" class="investiture-scatter-open" data-investiture-scatter aria-haspopup="dialog" aria-controls="investiture-scatter" aria-expanded="false" aria-label="${en?'Open scatter plot: investiture support and time in office':'פתיחת גרף פיזור: תמיכה בהשבעה ומשך כהונה'}" title="${en?'Scatter plot':'גרף פיזור'}"><svg viewBox="0 0 18 18" aria-hidden="true" focusable="false"><path d="M3 3.5v11h11.5" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/><g fill="currentColor"><circle cx="6.6" cy="11.1" r="1.1"/><circle cx="9.1" cy="7.1" r="1.1"/><circle cx="11.1" cy="10" r="1.1"/><circle cx="14.1" cy="5.2" r="1.1"/></g></svg></button>`;
const chartHeading=(k,title,color='')=>`<span class="metric-heading">${metricTitle(title,color)}${chartInfoButton(k,title)}</span>`;
const countHeading=(k,title)=>`<span class="hist-count-heading">${chartHeading(k,title)}${modeSwitch(k)}</span>`;
function openChartInfo(button){
 const k=button.dataset.chartInfo,dialog=document.getElementById('metric-method'),body=dialog.querySelector('.gov-summary-body');
 dialog.querySelector('h2').textContent=button.dataset.chartInfoTitle;
 const intro=document.createElement('p');intro.className='metric-summary';intro.textContent=chartInfoCopy[k];body.replaceChildren(intro);
 const sourceKey=k==='gini'?'poverty':k,notes=chartInfoNotes.get(sourceKey)||{};
 const details=document.createElement('details'),summary=document.createElement('summary');summary.textContent=en?'Coverage, method and sources':'כיסוי, שיטה ומקורות';details.append(summary);
 if(notes.text){const p=document.createElement('p');p.textContent=notes.text;details.append(p);}
 if(notes.methods||notes.links){const p=document.createElement('p');p.innerHTML=notes.methods||'';details.append(p);const links=document.createElement('footer');links.className='metric-sources';links.innerHTML=notes.links||'';if(links.childNodes.length)details.append(links);}
 const old=k==='deaths'?document.getElementById('deaths-method'):document.querySelector(`#${k==='homicide'?'homicide':'roads'}-method .gov-summary-body`);
 if(old&&['deaths','homicide','roads'].includes(k))for(const child of (old.content||old).childNodes)details.append(child.cloneNode(true));
 if(countMeasures.has(k)){const p=document.createElement('p');p.textContent=countMethod(k);details.append(p);const links=document.createElement('footer');links.className='metric-sources';for(const [i,url] of popLinks.entries()){const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener';a.textContent=i?(en?'CBS: 2026 monthly population':'למ״ס: אוכלוסייה חודשית 2026'):(en?'CBS: annual population':'למ״ס: אוכלוסייה שנתית');links.append(a);}details.append(links);}
 if(details.childNodes.length>1)body.append(details);
 button.setAttribute('aria-expanded','true');dialog.addEventListener('close',()=>{const b=button.isConnected?button:host.querySelector(`[data-chart-info="${k}"]`);b?.setAttribute('aria-expanded','false');b?.focus({preventScroll:true});},{once:true});dialog.showModal();
}
function extraCaption(text,links,methods,key='migration'){chartInfoNotes.set(key,{text,links,methods});return ''; }
function extraGrid(x,left,right,top,bottom,ticks,y,fmt){return '<rect class="hist-selected-period" aria-hidden="true"/>'+D.g.map(g=>`<line class="hist-guide" x1="${x(day(g.s))}" x2="${x(day(g.s))}" y1="${top}" y2="${bottom}"/>`).join('')+ticks.map(v=>`<line class="hist-rule${v===0?' zero':''}" x1="${left}" x2="${right}" y1="${y(v)}" y2="${y(v)}"/><text x="${left-4}" y="${y(v)+3}" text-anchor="end">${fmt(v)}</text>`).join('');}
function extraAxis(x,years,H){return (hasGovRange()?filterTicks():years.map(a=>[day(`${a}-01-01`),a])).map(([ms,label])=>`<text x="${x(ms)}" y="${H-5}" text-anchor="middle">${label}</text>`).join('');}
const extraLine=(points,X,Y)=>points.map(([a,v],i)=>`${i?'L':'M'}${X(a)} ${Y(v)}`).join(' ');
function addonMark(k,a,body,x,top,bottom,shapes,attrs=''){const lo=x(day(`${a}-01-01`)),hi=x(day(`${a+1}-01-01`));return `<g class="annual-mark" data-addon="${k}" data-addon-year="${a}" ${attrs} data-chart-tip="${safe(`${a} · ${body}`)}" aria-label="${safe(`${a} · ${body}`)}" role="button" tabindex="0"><rect x="${lo}" y="${top}" width="${hi-lo}" height="${bottom-top}" fill="transparent" aria-hidden="true"/>${shapes}</g>`;}
function migrationNote(a){return ['Old','New'].flatMap(k=>{const row=annualData[`migration${k}`].find(r=>r[0]===a);return row?[`${additiveTexts[k.toLowerCase()]}: ${additiveTexts.away} ${annualInt.format(row[1])}, ${additiveTexts.back} ${annualInt.format(row[2])}`]:[]}).join(' · ');}
function lowerMigrationChart(mkSvg,x,years,left,right,compact){
 const k='migration',top=10,bottom=chartTall(k,compact?108:125,compact?190:220),H=bottom+19,y=v=>+(bottom-v*(bottom-top)/90000).toFixed(2),X=a=>x(yr(a)),colors=['var(--hist-eco)','var(--hist-infl)'];
 let svg=extraGrid(x,left,right,top,bottom,[0,20000,40000,60000,80000],y,v=>String(v/1000));
 for(const method of ['Old','New'])for(const j of [1,2]){const rows=annualData[`migration${method}`];svg+=`<path class="annual-line migration-line" data-migration-line="${method}-${j}" ${method==='Old'?'stroke-dasharray="4 3"':''} style="--annual-tone:${colors[j-1]}" d="${extraLine(rows.map(r=>[r[0],r[j]]),X,y)}"/>`;}
 svg+=Array.from({length:36},(_,i)=>1990+i).map(a=>{const shapes=['Old','New'].map(k=>{const r=annualData[`migration${k}`].find(row=>row[0]===a);return r?[1,2].map(j=>`<circle class="annual-point migration-point ${k==='Old'?'annual-hollow':''}" data-migration-method="${k}" data-migration-direction="${j}" data-value="${r[j]}" style="--annual-tone:${colors[j-1]}" cx="${X(a)}" cy="${y(r[j])}" r="${k==='Old'?1.8:2.2}"/>`).join(''):''}).join('');return addonMark(k,a,migrationNote(a),x,top,bottom,shapes);}).join('');
 svg+=chartValueLabels(colors.map((color,i)=>{const ps=annualData.migrationNew.map(row=>({date:row[0],v:row[i+1],x:X(row[0]),y:y(row[i+1]),text:annualInt.format(row[i+1])}));return {name:[additiveTexts.away,additiveTexts.back][i],color,points:ps};}),left,right,bottom)+extraAxis(x,years,H);
 const legend=`<div class="hist-votes-legend annual-legend" dir="${en?'ltr':'rtl'}">${resizeChartButton(k,chartLabels[k])}${chartHeading(k,chartLabels[k])}<span>${en?'People (k = thousands)':'נפשות (k = אלפים)'}</span><span><i style="--swatch:${colors[0]}"></i>${additiveTexts.away}</span><span><i style="--swatch:${colors[1]}"></i>${additiveTexts.back}</span><span class="annual-break-key">${additiveTexts.old} <bdi>1990–2021</bdi></span><span>${additiveTexts.new} <bdi>2010–2025</bdi></span></div>`;
 return legend+mkSvg('hist-econ-svg annual-svg hist-migration-svg',H,chartLabels[k],svg)+extraCaption(en?'The two methods count different stays and use different dates. They are not joined.':'השיטות מודדות תקופות שהייה שונות ומשייכות אותן לשנים אחרת. הקווים אינם מחוברים.',srcLabel('oldMethod',en?'CBS old method':'למ״ס: שיטה ישנה')+srcLabel('new',en?'CBS new method':'למ״ס: שיטה חדשה'),(en?'Old method: departures and returns by year of exit or return, for an uninterrupted stay abroad of at least one year. New method: by year status was determined, one year after exit or entry, with at least nine months accumulated and the first three consecutive. CBS revised the new historical series for 2010–2023. No comparable annual chart data before 1990. Old published counts may be rounded.':'השיטה הישנה: לפי שנת היציאה או החזרה לאחר שהייה רצופה של שנה לפחות בחו״ל. השיטה החדשה: לפי שנת הקביעה, שנה אחרי היציאה או הכניסה, עם לפחות תשעה חודשי שהייה מצטברים ומתוכם שלושת הראשונים ברצף. הלמ״ס עדכנה לאחור את 2010–2023. אין כאן נתונים שנתיים לפני 1990. חלק מהנתונים הישנים פורסמו בעיגול.')+' '+srcLabel('oldOut',en?'Old departures':'יוצאים בשיטה הישנה')+' · '+srcLabel('oldIn',en?'Old returns':'חוזרים בשיטה הישנה'));
}
const povertyText=(a,v,j)=>`${j===1?`${v.toFixed(1)}%`:v.toFixed(4)}${a===2025?' · '+additiveTexts.estimate:''}`;
const giniSource='https://www.btl.gov.il/Mediniyut/BakashatNetunim/dohot/Documents/%D7%AA%D7%99%D7%A7%20135.pdf';
const giniModified={admin:en?'Administrative data':'נתונים מנהליים',survey:en?'Household surveys':'סקרי משקי בית',excl:en?'excludes East Jerusalem':'ללא מזרח ירושלים',tone:'var(--hist-neutral)'};
function lowerPovertyChart(mkSvg,x,years,left,right,compact){
 const k='poverty',top=10,bottom=chartTall(k,compact?84:98,compact?135:154),H=bottom+19,X=a=>x(yr(a));
 const header=`<div class="hist-votes-legend annual-legend" dir="${en?'ltr':'rtl'}">${resizeChartButton(k,chartLabels[k])}<span class="metric-heading">${metricTitle(chartLabels[k])}</span><span class="annual-open-key">${additiveTexts.estimate}</span></div>`;
 const sub=(j,label,color,ticks,fmt)=>{const isGini=j===2,r=annualData.poverty,surv=isGini?annualData.giniSurvey:[];
 const values=r.filter(([a])=>annualInView(a,k)).map(row=>row[j]).concat(surv.filter(([a])=>annualInView(a,k)).map(row=>row[1]));
 values.push(...lineWindow(r.filter(row=>row[0]<2025),row=>row[j],()=>true),...lineWindow(surv,row=>row[1],()=>true));
 const d=chartDomain([ticks[0],ticks.at(-1)],ticks,values,{floor:isGini?.015:2,limits:isGini?[0,1]:[0,100]}),y=scaleY(top,bottom,d);
 const admin=new Map(r.map(row=>[row[0],row[j]])),historic=new Map(surv),all=[...new Set([...admin.keys(),...historic.keys()])].sort((a,b)=>a-b);
 let svg=scaleMeta(d,top,bottom)+extraGrid(x,left,right,top,bottom,d.ticks,y,isGini?v=>v.toFixed(3):fmt)+`<path class="annual-line" ${isGini?'data-gini-line="admin"':''} style="--annual-tone:${color}" d="${extraLine([...admin].filter(([a])=>a<2025),X,y)}"/>`;
 if(isGini)svg+=`<path class="annual-line" data-gini-line="survey" stroke-dasharray="4 3" style="--annual-tone:${giniModified.tone}" d="${extraLine(surv,X,y)}"/>`;
 const circle=(a,v,series,tone)=>`<circle class="annual-point${a===2025?' annual-hollow':''}" ${isGini?`data-gini-series="${series}" data-gini-value="${v}"`:''} style="--annual-tone:${tone}" cx="${X(a)}" cy="${y(v)}" r="${a===2025?3.6:2.2}"/>`;
 svg+=all.map(a=>{const v=admin.get(a),h=historic.get(a);const text=[v!==undefined?`${isGini?giniModified.admin:label}: ${povertyText(a,v,j)}`:'',h!==undefined?`${giniModified.survey}: ${h.toFixed(4)}`:''].filter(Boolean).join(' · ');return addonMark(k,a,text,x,top,bottom,(v===undefined?'':circle(a,v,'admin',color))+(h===undefined?'':circle(a,h,'survey',giniModified.tone)),`data-poverty-metric="${j}"${v===undefined?'':` data-value="${v}"`}`);}).join('');
 const labels=[{name:label,color,points:[...admin].map(([a,v])=>({date:a,v,x:X(a),y:y(v),text:fmt(v)}))}];
 if(isGini)labels.push({name:giniModified.survey,color:giniModified.tone,points:surv.filter((r,i)=>i===0||i===surv.length-1).map(([a,v])=>({date:a,v,x:X(a),y:y(v),text:fmt(v)}))});
 svg+=chartValueLabels(labels,left,right,bottom)+extraAxis(x,years,H);
 const keys=isGini?`<span><i style="--swatch:${color}"></i>${giniModified.admin} · <bdi>2003–2025</bdi></span><span class="annual-break-key" style="color:${giniModified.tone}">${giniModified.survey} · <bdi>1997–2008</bdi></span>`:`<span><bdi>2003–2025</bdi></span>`;
 return `<div class="hist-votes-legend annual-legend" dir="${en?'ltr':'rtl'}">${chartHeading(isGini?'gini':'poverty',label,color)}${keys}</div>`+mkSvg(`hist-econ-svg annual-svg hist-poverty-${j}-svg`,H,label,svg);};
 return header+sub(1,additiveTexts.po,'var(--hist-infl)',[18,20,22,24],v=>`${v.toFixed(1)}%`)+sub(2,additiveTexts.gi,'var(--hist-eco)',[.325,.35,.375,.4,.425],v=>v.toFixed(4))+extraCaption(en?'2026: No comparable data. The Gini series are separate.':'2026: אין נתון בר־השוואה. סדרות הג׳יני נפרדות.',srcLabel('poverty',en?'National Insurance tables':'לוחות ביטוח לאומי')+`<a href="${giniSource}" target="_blank" rel="noopener">${en?'Survey source, Table 1':'מקור הסקר, לוח 1'}</a>`,(en?'Both measure net income after transfers and direct taxes. The historical National Insurance study uses its own family-size scale and excludes East Jerusalem in every survey year shown. Survey figures and administrative figures use different coverage and data collection; differences where the lines overlap do not measure a change over time. The series overlap but are not joined. The open 2025 points are preliminary. Administrative sources: Tables 1 and 4 (2003–2011), Appendix 5 (2012–2024), Table 11 (preliminary 2025).':'שני המדדים מבוססים על הכנסה נטו אחרי תשלומי העברה ומסים ישירים. המחקר ההיסטורי משתמש בסולם הביטוח הלאומי לתקנון גודל המשפחה ואינו כולל את מזרח ירושלים בכל שנות הסקר המוצגות. הסדרות שונות בכיסוי ובאופן איסוף הנתונים; הפער ביניהן בשנים החופפות אינו שינוי לאורך זמן. הסדרות חופפות בחלק מהשנים ואינן מחוברות. העיגולים החלולים ל־2025 הם אומדן ראשוני. מקורות מנהליים: לוחות 1 ו־4 (2003–2011), נספח 5 (2012–2024) ולוח 11 (אומדן ראשוני ל־2025).')+' '+srcLabel('early',en?'2003–2011 tables':'לוחות 2003–2011'),'poverty');
}
function partialUnemploymentMark(x,y,top,bottom,right,color){
 const X=x(yr(2026)),Y=y(annualData.unemploymentPartial.estimate),text=`${additiveTexts.partialUn} · 2.95%`,mark=addonMark('unemployment',2026,text,x,top,bottom,`<circle class="annual-point annual-hollow" style="--annual-tone:${color}" cx="${X}" cy="${Y}" r="3.5"/>`);
 const xx=right+10, yy=Math.max(top+20,Math.min(bottom-12,Y-5));
 return mark+`<g class="hist-value-annotation" data-unemployment-note aria-hidden="true" style="--annual-tone:${color}"><line class="annual-label-leader unemployment-leader" x1="${X+4}" y1="${Y}" x2="${xx-4}" y2="${yy+1}"/><text class="annual-period-label" x="${xx}" y="${yy}" text-anchor="start">${safe(additiveTexts.partialUn)}<tspan x="${xx}" dy="11">2.95%</tspan></text></g>`;
}
function showAddon(e){const t=e.target.closest('[data-addon]');if(!t)return false;const k=t.dataset.addon,a=+t.dataset.addonYear;let body,urls;
 if(k==='housing'||k==='debt'){setEventExpanded(null);clearChartHover();tip.dataset.kind=k;setTip(chartLabels[k],t.dataset.periodLabel,t.dataset.seriesValue+(k==='debt'?'%':''),publishedEconomy.sources[k]);tip.scrollIntoView({block:'nearest'});return true;}
 if(showPlusAddon(k,t))return true; if(k==='migration'){body=flowNote(flowYears.find(f=>f.year===a));urls=a===2026?[migrationExtraSources.aliyahPartial,addSources.new]:a<1990?[annualSources.aliyah]:a<2010?[annualSources.aliyah,addSources.oldMethod]:[annualSources.aliyah,addSources.new];}
 else if(k==='poverty'){const r=annualData.poverty.find(row=>row[0]===a),h=annualData.giniSurvey.find(row=>row[0]===a);const gini=t.dataset.povertyMetric==='2';body=gini?[r?`${giniModified.admin}: ${povertyText(a,r[2],2)}`:'',h?`${giniModified.survey}: ${h[1].toFixed(4)} (${giniModified.excl})`:''].filter(Boolean).join(' · '):`${additiveTexts.po}: ${povertyText(a,r[1],1)}`;urls=[r?(a<=2011?addSources.early:addSources.poverty):null,h&&gini?giniSource:null].filter(Boolean);}

 else{body=en?'2.95% · January–October 2026; average of ten original monthly rates, not seasonally adjusted or an annual rate. New survey population and 2022 census weights; not linked to the annual 2025 value.':'2.95% · ינואר–אוקטובר 2026; ממוצע עשרת השיעורים החודשיים המקוריים, לא מנוכה עונתיות ולא שיעור שנתי. הגדרת אוכלוסייה חדשה ומשקלי מפקד 2022; לא מחובר לערך השנתי של 2025.';urls=[addSources.unemp,addSources.unempMethod];}
 setEventExpanded(null);clearChartHover();tip.dataset.kind=k;setTip(chartLabels[k],String(a),body,...urls);tip.scrollIntoView({block:'nearest'});return true;
}

const migrationExtraSources={aliyahPartial:'https://www.cbs.gov.il/he/publications/DocLib/2026/yarhon1126/e1.xlsx',altNote:'https://www.cbs.gov.il/he/publications/DocLib/2026/yarhon1126/e4.xlsx'};
const part24=annualData.migrationPartial;
const oldFlow=new Map(annualData.migrationOld.map(row=>[row[0],row]));
const newFlow=new Map(annualData.migrationNew.map(row=>[row[0],row]));
const flowK=v=>(v<0?'−':v>0?'+':'')+(per100k('migration')?countFmt.format(Math.abs(v)):(Math.abs(v)/1000).toFixed(1).replace(/\.0$/,'')+'k');
const balanceNumber=v=>(v<0?'−':v>0?'+':'')+annualInt.format(Math.abs(v));
const flowText={imm:en?'Aliyah':'עלייה',ret:en?'Returning Israelis':'ישראלים חוזרים',out:en?'Departing Israelis':'ישראלים יוצאים',net:en?'Indicative balance':'מאזן מחושב',noNet:en?'Not calculated: return and departure counts unavailable.':'לא חושב: אין נתוני חוזרים ויוצאים.',partial:en?'2026 partial: Jan–Oct, provisional':'2026 חלקית: ינואר–אוקטובר, ארעי'};
const flowYears=annualData.aliyah.concat([[2026,part24.aliyah]]).map(([year,aliyah])=>{
 const old=year<2010, row=year===2026?[2026,part24.out,part24.ret]:(old?oldFlow:newFlow).get(year);
 const out=row?.[1]??null,ret=row?.[2]??null,net=row?aliyah+ret-out:null;
 return {year,aliyah,ret,out,net,method:!row?'only':old?'old':'new',partial:year===1948||year===2026};
});
function flowNote(f){const {year,aliyah,ret,out,net,method}=f;const label=v=>countLabel('migration',year,v),msg=[`${flowText.imm}: ${label(aliyah)}`];if(out===null)msg.push(flowText.noNet);else msg.push(`${flowText.ret}: ${label(ret)}`,`${flowText.out}: ${label(out)}`,`${flowText.net}: ${(net>0?'+':'')+label(net)}`,method==='old'?(en?'Old CBS method: exit/return year.':'שיטה ישנה: שנת יציאה או חזרה.'):(en?'New CBS method: exit/return are dated by determination year (one year after crossing).':'שיטה חדשה: יציאה וחזרה לפי שנת הקביעה, שנה אחרי מעבר הגבול.'));if(year===1948)msg.push(en?'Partial: 15 May–31 December.':'חלקית: 15 במאי–31 בדצמבר.');if(year===2026)msg.push(flowText.partial);return msg.join(' · ');}
function filteredFlowLabels(left,right,bottom,colors,flowRects,y,compact){
 const active=flowRects.filter(f=>f.r>=left+1&&f.l<=right-1);if(!active.length)return '';
 const rooms=[],gap=3; const overlap=(a,b,d=gap)=>a[0]<b[2]+d&&a[2]>b[0]-d&&a[1]<b[3]+d&&a[3]>b[1]-d;
 const inbound=f=>f.aliyah+(f.ret??0),recent=active.at(-1),first=active[0],hi=active.reduce((a,b)=>inbound(b)>inbound(a)?b:a),out=active.filter(f=>f.out!==null),maxOut=out.reduce((a,b)=>!a||b.out>a.out?b:a,null),nets=active.filter(f=>f.net!==null),hiNet=nets.reduce((a,b)=>!a||b.net>a.net?b:a,null);
 const values={net:f=>f.net,ins:inbound,out:f=>f.out===null?null:-f.out},tones={net:colors[3],ins:colors[0],out:colors[2]};
 const candidates=[[recent,'net'],[recent,'ins'],[maxOut,'out'],[hi,'ins'],[first,'net'],[first,'ins'],[hiNet,'net'],[recent,'out']];
 const shapes=active.flatMap(f=>[[f.l,y(inbound(f)),f.r,y(0)],[f.l,y(0),f.r,y(-(f.out??0))],...(f.net===null?[]:[[f.l,y(f.net)-1.5,f.r,y(f.net)+1.5]])]);
 ruler.font=`700 9px ${getComputedStyle(host).fontFamily}`;
 return candidates.map(([f,key])=>{
  if(!f)return '';const val=values[key](f),token=`${f.year}-${key}`;if(val===null||rooms.some(r=>r.token===token)||(key==='out'&&f===recent&&recent!==maxOut&&rooms.some(r=>r.token===`${maxOut?.year}-out`)))return '';
  const title=(key==='ins'?flowK(val).replace(/^\+/,''):flowK(val))+(f.partial?'*':''),w=Math.ceil(ruler.measureText(title).width)+6,x=(f.l+f.r)/2,Y=y(val),options=[];
  const opp=(xx,yy,gutter)=>{const l=gutter?xx-2:xx-w/2,r=gutter?xx+w:xx+w/2,rect=[l,yy-11,r,yy+4];if(l<left||r>(gutter?right+72:right-2)||yy<11||yy>bottom+3||rooms.some(other=>overlap(other.rect,rect))||shapes.some(shape=>overlap(shape,rect,1)))return;options.push({xx,yy,rect,gutter});};
  if((f===recent||key==='out')&&right-f.r<100)for(const dy of (compact?(key==='ins'?[-4,-10,3]:key==='out'?[8,2,14]:[4,10,-4]):[3,10,-4]))opp(right+10,Y+dy,true);
  if(key==='out')for(const dy of [13,20,27])opp(Math.max(left+w/2,Math.min(right-w/2-3,x)),Y+dy,false);
  if(key!=='out')for(const dy of [-7,-15,-25])opp(Math.max(left+w/2,Math.min(right-w/2-3,x)),Math.min(Y,y(inbound(f)))+dy,false);
  if(!options.length)return '';const {xx,yy,rect,gutter}=options[0];rooms.push({rect,token});
  const a=gutter?f.r:x,b=gutter?xx-3:xx,endY=gutter?yy-3:key==='out'?yy-11:yy+3;
  return `<g class="hist-value-annotation" data-flow-label-year="${f.year}" style="--tone:${tones[key]}" aria-hidden="true"><line x1="${a}" y1="${Y}" x2="${b}" y2="${endY}" stroke="var(--tone)" stroke-width=".7" opacity=".55"/><text class="hist-value-label" x="${xx}" y="${yy}" text-anchor="${gutter?'start':'middle'}">${title}</text></g>`;
 }).join('');
}
function lowerCombinedMigration(mkSvg,x,years,left,right,compact){
 const k='migration',top=12,bottom=chartTall(k,compact?140:175,compact?215:255),H=bottom+19,X=a=>x(yr(a)),colors=['var(--flow-in)','var(--flow-ret)','var(--flow-out)','var(--flow-net)'];
 const rate=per100k(k),scaled=flowYears.filter(f=>!rate||population[f.year]).map(f=>({...f,...Object.fromEntries(['aliyah','ret','out','net'].map(key=>[key,f[key]===null?null:plotCount(k,f.year,f[key])]))}));
 const activeFlow=scaled.filter(f=>annualInView(f.year,k)),vals=activeFlow.flatMap(f=>[f.aliyah+(f.ret??0),f.out===null?null:-f.out,f.net]);
 const d=rate?rateDomain([-1000,8500],[-1000,0,2000,4000,6000,8000],vals,50):chartDomain([-100000,250000],[-100000,-50000,0,50000,100000,150000,200000,250000],vals,{zero:true,floor:10000}),y=scaleY(top,bottom,d),zero=y(0),flowRects=[];
 let svg=scaleMeta(d,top,bottom)+extraGrid(x,left,right,top,bottom,d.ticks,y,n=>axisNumber(rate?n:n/1000));
 const boundary=x(day('2010-01-01'));
 svg+=`<line class="annual-break" x1="${boundary}" x2="${boundary}" y1="${top}" y2="${bottom}" data-flow-method-break="2010"/>`;
 for(const f of activeFlow){const {year:a,aliyah:v,ret,out,net,method,partial}=f,lo=x(day(a===1948?'1948-05-15':`${a}-01-01`)),hi=x(day(a===2026?'2026-11-01':`${a+1}-01-01`)),span=hi-lo,l=lo+.11*span,w=.78*span;
 flowRects.push({...f,l:Math.max(left,l),r:Math.min(right,l+w)});
 const raw=flowYears.find(row=>row.year===a),bar=(key,value,from,to,color)=>`<rect class="flow-bar${partial?' flow-partial':''}" data-flow-series="${key}" data-flow-value="${key==='departure'?-raw.out:key==='return'?raw.ret:raw.aliyah}" data-plot-count="${value}" x="${l}" y="${Math.min(y(from),y(to))}" width="${w}" height="${Math.abs(y(from)-y(to))}" style="--flow-tone:${color}"/>`;
 const shapes=[bar('aliyah',v,0,v,colors[0])];if(out!==null)shapes.push(bar('return',ret,v,v+ret,colors[1]),bar('departure',-out,0,-out,colors[2]));
 if(net!==null){const yy=y(net);shapes.push(`<line class="flow-net-mark${partial?' flow-net-partial':''}" data-flow-net-mark="${a}" x1="${lo+.13*span}" x2="${hi-.13*span}" y1="${yy}" y2="${yy}"/>`);}
 const txt=flowNote(raw);
 svg+=`<g class="annual-mark" data-addon="migration" data-addon-year="${a}" data-flow-method="${method}" data-flow-coverage="${partial?'partial':'annual'}" ${net===null?'':`data-flow-net="${raw.net}" data-plot-count="${net}"`} data-chart-tip="${safe(`${a} · ${txt}`)}" aria-label="${safe(`${a} · ${txt}`)}" role="button" tabindex="0"><rect x="${lo}" y="${top}" width="${hi-lo}" height="${bottom-top}" fill="transparent" aria-hidden="true"/>${shapes.join('')}</g>`;
 }
 const find=a=>scaled.find(f=>f.year===a),partX=(x(day('2026-01-01'))+x(day('2026-11-01')))/2;
 const label=(a,v,color,signed=true)=>({a,x:a===2026?partX:X(a),y:y(v),color,text:(signed?flowK(v):flowK(v).replace(/^\+/,''))+(a===2026?'*':'')});
 const incoming=f=>f.aliyah+(f.ret??0), candidates=[label(2026,find(2026).net,colors[3]),label(2026,incoming(find(2026)),colors[0],false),label(2025,find(2025).net,colors[3]),label(2024,-find(2024).out,colors[2]),label(1949,incoming(find(1949)),colors[0],false),label(1990,find(1990).net,colors[3])];
 ruler.font=`700 9px ${getComputedStyle(host).fontFamily}`;
 const placed=[],gap=3,edge=right+4;
 if(hasGovRange())svg+=filteredFlowLabels(left,right,bottom,colors,flowRects,y,compact);
 else for(const p of candidates){const inGutter=p.a>=2024,w=Math.ceil(ruler.measureText(p.text).width)+4,xx=inGutter?edge+6:p.x,yy=inGutter?p.y+(compact?(p.color===colors[0]?-4:p.color===colors[2]?8:4):3):Math.max(11,y(incoming(find(p.a)))-8);
  const r=[inGutter?xx-2:xx-w/2,yy-10,inGutter?xx+w:xx+w/2,yy+4];
  if(yy<11||yy>bottom+3||r[0]<left||r[2]>right+(inGutter?72:-3)||placed.some(o=>o[0]<r[2]+gap&&o[2]>r[0]-gap&&o[1]<r[3]+gap&&o[3]>r[1]-gap))continue;
  placed.push(r);svg+=`<g class="hist-value-annotation" data-flow-label-year="${p.a}" style="--tone:${p.color}" aria-hidden="true">${inGutter?`<line x1="${p.x}" y1="${p.y}" x2="${xx-3}" y2="${yy-3}" stroke="var(--tone)" stroke-width=".7" opacity=".64"/>`:''}<text class="hist-value-label" x="${xx}" y="${yy}" text-anchor="${inGutter?'start':'middle'}">${p.text}</text></g>`;
 }
 svg+=extraAxis(x,years,H);
 const legend=`<div class="hist-votes-legend annual-legend flow-legend" dir="${en?'ltr':'rtl'}">${resizeChartButton(k,chartLabels[k])}${countHeading(k,chartLabels[k])}${!rate?`<span>${en?'Axis in thousands':'ציר באלפים'}</span>`:''}${[flowText.imm,flowText.ret,flowText.out,flowText.net].map((n,j)=>`<span><i style="--swatch:${colors[j]}"></i>${n}</span>`).join('')}${annualInView(2026,k)?`<span data-migration-coverage>${en?'* 2026 partial':'* 2026 חלקי'}</span>`:''}</div>${rate&&annualInView(1948,k)?`<p class="hist-count-cover">${missing1948}</p>`:''}`;
 const summary=en?'* 2026: preliminary, Jan–Oct. 1948: partial aliyah. No balance before 1990.':'* 2026: ינואר–אוקטובר, נתון ארעי. 1948: עלייה בחלק מהשנה. אין מאזן לפני 1990.';
 const compare=en?'The balance is illustrative, not the official CBS migration balance: aliyah + returning Israelis − departing Israelis. Aliyah uses the year of immigration (or status change). Departures and returns use the crossing year in the old series (1990–2009) and year of determination, one year after crossing, from 2010. Each black mark shows one year. The dashed vertical line marks the change of method; overlapping values are never added together. Partial 2026 compares the same reporting months, not underlying crossing months. Earlier bars show aliyah alone, not zero returns/departures.':'המאזן להמחשה ואינו מאזן ההגירה הרשמי של הלמ״ס: עולים + ישראלים חוזרים פחות ישראלים יוצאים. העלייה לפי שנת העלייה או שינוי המעמד. היציאה והחזרה לפי שנת מעבר הגבול בשיטה הישנה (1990–2009) ולפי שנת הקביעה, שנה אחרי המעבר, מ־2010. כל פס שחור מציג שנה אחת. הקו האנכי המקווקו מסמן את שינוי השיטה; בשנות החפיפה לא מחברים בין השיטות. ב־2026 מדובר באותם חודשי דיווח, לא באותם חודשי מעבר בפועל. בשנים מוקדמות העמודות כוללות עלייה בלבד, לא אפס חוזרים או יוצאים.';
 const links=srcLabel('oldMethod',en?'CBS previous method':'למ״ס: שיטה ישנה')+srcLabel('new',en?'CBS migration':'למ״ס: ירידה וחזרה')+`<a href="${annualSources.aliyah}" target="_blank" rel="noopener">${en?'CBS aliyah':'למ״ס: עלייה'}</a>`;
 return legend+mkSvg('hist-econ-svg annual-svg hist-migration-svg',H,chartLabels[k],svg)+extraCaption(summary,links,compare+` <a href="${migrationExtraSources.aliyahPartial}" target="_blank" rel="noopener">${en?'CBS 2026 aliyah':'למ״ס: עלייה ב־2026'}</a>`);
}
const pSource={roads:'https://www.cbs.gov.il/he/mediarelease/DocLib/2026/373/27_26_373b.pdf',homicide:'https://www.meida.org.il/wp-content/uploads/2026/12/Murder-victims.xlsx',ilCpi:'https://api.cbs.gov.il/index/data/price?download=false&format=json&id=120010&lang=en&last=26',usCpi:'https://api.bls.gov/publicAPI/v2/timeseries/data/CUUR0000SA0?startyear=2025&endyear=2026',usCpiNote:'https://www.bls.gov/cpi/additional-resources/2025-federal-government-shutdown-impact-cpi-faq.htm',ilGdp:'https://apis.cbs.gov.il/series/data/list?format=json&id=63420&lang=en',usGdp:'https://fred.stlouisfed.org/data/A939RX0Q048SBEA',usBea:'https://www.bea.gov/news/2026/gdp-second-estimate-and-corporate-profits-3rd-quarter-2026',civ:'https://apis.cbs.gov.il/series/data/list?format=json&id=63012&lang=en',def:'https://apis.cbs.gov.il/series/data/list?format=json&id=63020&lang=en',total:'https://apis.cbs.gov.il/series/data/list?format=json&id=63032&lang=en'};
const pLink=(s,t)=>`<a href="${pSource[s]}" target="_blank" rel="noopener">${t}</a>`;
const pLabel=en?'2026 partial':'2026 חלקית';
const econPartial={
 inflation:{n:[1.6593,3.3849],note:en?'Israel +1.66% (Jan–Nov). US +3.38% (Jan–Sep and Nov). Average all-items CPI vs the same months of 2025. October is excluded on both sides of the US comparison because BLS did not publish the October 2025 figure.':'ישראל ‎+1.66% (ינואר–נובמבר). ארה״ב ‎+3.38% (ינואר–ספטמבר ונובמבר). שינוי במדד המחירים הממוצע לעומת אותם חודשים ב־2025. אוקטובר הושמט משתי התקופות בארה״ב כי לא פורסם מדד לאוקטובר 2025.',links:['ilCpi','usCpi'],extra:'usCpiNote'},
 growth:{n:[4.14467,2.07510],note:en?'Israel +4.14%, US +2.08%. Real GDP per person, Jan–Sep vs Jan–Sep 2025. CBS original quarterly data for Israel; BEA seasonally adjusted quarterly data for the US. Quarterly sources differ from the annual World Bank source.':'ישראל ‎+4.14%, ארה״ב ‎+2.08%. תמ״ג ריאלי לנפש, ינואר–ספטמבר מול ינואר–ספטמבר 2025. לישראל: נתוני למ״ס רבעוניים מקוריים. לארה״ב: נתוני BEA רבעוניים מנוכי עונתיות. המקורות הרבעוניים שונים מהסדרה השנתית של הבנק העולמי.',links:['ilGdp','usGdp'],extra:'usBea'},
 defense:{n:[70.7037,29.2963],note:en?'Civilian 70.7%; defense 29.3%. Jan–Sep 2026, as shares of total general-government consumption at current prices, totaling the first three quarters before dividing.':'אזרחית 70.7%; ביטחון 29.3%. ינואר–ספטמבר 2026, כחלק מצריכת הממשלה הרחבה במחירים שוטפים. שלושת הרבעונים חוברו לפני חישוב השיעור.',links:['civ','def'],extra:'total'}
};
const countPartial={roads:{value:375,note:en?'375 killed, Jan–Oct 2026 (preliminary CBS data, by crash year; 394 in the same months of 2025).':'375 הרוגים, ינואר–אוקטובר 2026 (נתוני למ״ס ארעיים לפי שנת התאונה; 394 בחודשים המקבילים ב־2025).'},homicide:{value:193,note:en?'193 criminal homicide victims through August 16, 2026, from the police workbook, on the same basis as 2025.':'193 קורבנות רצח פלילי עד 16 באוגוסט 2026, בקובץ המשטרה, לפי אותה שיטה כמו ב־2025.'}};
function chartPartialMark(k,x,y,top,bottom,tones,vals,tip){const X=x(yr(2026));return addonMark(k,2026,`${pLabel} · ${tip}`,x,top,bottom,vals.map((v,i)=>`<circle class="annual-point annual-hollow" style="--annual-tone:${tones[i]}" cx="${X+(i?-2.75:0)}" cy="${y(v)}" r="3.6"/>`).join(''));}
const shortCoverage={growth:en?'2026 partial: January–September.':'2026 חלקית: ינואר–ספטמבר.',inflation:en?'2026 partial: Israel Jan–Nov; US Jan–Sep and Nov.':'2026 חלקית: ישראל ינואר–נובמבר; ארה״ב ינואר–ספטמבר ונובמבר.',defense:en?'2026 partial: January–September.':'2026 חלקית: ינואר–ספטמבר.',roads:en?'2026 partial: January–October (preliminary).':'2026 חלקית: ינואר–אוקטובר (ארעי).',homicide:en?'2026 partial: through August 16.':'2026 חלקית: עד 16 באוגוסט.'};
function markerNote(k,background=''){
 const conf=econPartial[k],n=countPartial[k],main=conf?conf.links.map((source,i)=>pLink(source,k==='defense'?(i?(en?'Defense':'ביטחון'):(en?'Civilian':'אזרחית')):(i?(en?'US':'ארה״ב'):(en?'Israel':'ישראל')))).join(''):n?pLink(k,en?'Source':'מקור'):'';
 const historical=k==='growth'?[[data.econSources.gdp,'World Bank'],[data.econSources.madd,'Maddison Project']]:k==='inflation'?[[data.econSources.cpi,'World Bank'],[data.econSources.boicpi,en?'Bank of Israel':'בנק ישראל'],[data.econSources.bls,'BLS']]:k==='defense'?[[data.econSources.cbs5,en?'CBS annual tables':'לוחות שנתיים של הלמ״ס'],[data.econOld,en?'Historical publication':'חוברת היסטורית']]:[];
 const methods=[background,conf?.note??n?.note,conf?pLink(conf.extra,en?'Reference':'אסמכתה'):''].filter(Boolean).join(' ');
 return extraCaption(shortCoverage[k]||'',main+historical.filter(([s])=>s).map(([s,l])=>`<a href="${s}" target="_blank" rel="noopener">${l}</a>`).join(''),methods,k);
}
function showPlusAddon(k,t){if(!econPartial[k]&&!countPartial[k])return false;setEventExpanded(null);clearChartHover();tip.dataset.kind=k;const cfg=econPartial[k];setTip(chartLabels[k],pLabel,cfg?.note??(countPartial[k].note+(per100k(k)?` · ${countLabel(k,2026,countPartial[k].value)}`:'')),...(cfg?cfg.links.map(s=>pSource[s]):[pSource[k]]));tip.scrollIntoView({block:'nearest'});return true;}

const eventExpandSlot=root.querySelector('.hist-events-expand-slot'),listWrap=eventList.closest('details'),listScroll=eventList.closest('.hist-list-scroll'),listEmpty=root.querySelector('.hist-list-empty');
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
 for(const e of [...events].reverse().filter(e=>inRangeDate(day(e.d)))){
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
root.querySelector('.hist-legend').addEventListener('click',e=>{const b=e.target.closest('.hist-cat-toggle');if(!b)return;const c=+b.dataset.cat;if(activeCats.has(c))activeCats.delete(c);else activeCats.add(c);b.classList.toggle('on',activeCats.has(c));b.setAttribute('aria-pressed',String(activeCats.has(c)));trackGovTimeline('gov_timeline_filter',{filter_kind:'event_category',filter_value:['state','agreement','society','politics','disaster','war'][c],filter_state:activeCats.has(c)?'on':'off'});if(events[openEvent]?.c===c&&!activeCats.has(c)){setEventExpanded(null);setTip(null);}draw();});
const ruler=document.createElement('canvas').getContext('2d');
function eventLabels(events,x,left,right,laneOf){
 const labels=new Map(),font=getComputedStyle(host);ruler.font=`10px ${font.fontFamily}`;
 for(const laneIndex of new Set(events.map(laneOf))){
  const lane=events.filter(e=>laneOf(e)===laneIndex).map(e=>({...e,X:x(day(e.d))})).sort((a,b)=>a.X-b.X||a.i-b.i);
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
 for(const rect of host.querySelectorAll('.hist-selected-period')){const plot=rect.ownerSVGElement.querySelector('.plot-scale'),pt=plot?+plot.dataset.plotTop:top,pb=plot?+plot.dataset.plotBottom:bottom;rect.dataset.gov=g.n;rect.dataset.start=g.s;rect.dataset.end=finish;rect.setAttribute('x',lo);rect.setAttribute('width',span);rect.setAttribute('y',pt);rect.setAttribute('height',pb-pt);rect.style.strokeDasharray=g.e?'none':'2 1';}
 for(const marker of host.querySelectorAll('[data-vote-gov]'))marker.classList.toggle('vote-selected',+marker.dataset.voteGov===g.n);
 period.textContent=`Government ${g.n} · ${date(g.s)} to ${g.e?date(g.e)+' (exclusive)':'today'}`;
 const [count,partial]=D.headerStats[g.n].civilian;
 termCivilian.dataset.coverage=count===null?'none':partial?'partial':'observed';
}
const enlargedCharts=new Set();
const chartTall=(k,normal,tall)=>enlargedCharts.has(k)?tall:normal;
const resizeChartButton=(k,title)=>{
 const bigger=enlargedCharts.has(k), action=bigger?(en?'Reduce chart':'הקטנה'):(en?'Enlarge chart':'הגדלה');
 const arrow=bigger?'M1.75 1.75 5.8 5.8M2.6 5.8H5.8V2.6':'M5.8 5.8 1.75 1.75M4.95 1.75H1.75V4.95';
 return `<button type="button" class="hist-enlarge" data-chart-enlarge="${k}" aria-pressed="${bigger}" aria-label="${safe(action+' · '+title)}" title="${safe(action)}"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${[0,90,180,270].map(deg=>`<path transform="rotate(${deg} 8 8)" d="${arrow}"/>`).join('')}</svg></button>`;
};
function draw(){
 const shared=sharedPortrait.matches;const visibleWidth=sharedTimeline.clientWidth;
 sharedTimeline.style.setProperty('--shared-visible',`${visibleWidth}px`);
 if(histContent.hidden){syncPeriod();return;}
 const W=historyChartUnits(),compact=shared||W<550,L=LM,R=W-LM-WW;
 const x=t=>+(L+(t-rangeStart())/(rangeEnd()-rangeStart())*(W-L-R)).toFixed(3), lanes=data.cats.map((_,i)=>i);
 const split=enlargedCharts.has('events'), lanePitch=compact?19:21, groupGap=compact?4:6;
 const laneOfId=new Map();
 if(split)for(const c of lanes){let next=0;const items=events.filter(e=>e.c===c).sort((a,b)=>a.d.localeCompare(b.d)||a.i-b.i);for(const e of items){const row=e.direct?1:next;laneOfId.set(e.i,c*2+row);next=1-row;}}
 const laneOf=e=>split?laneOfId.get(e.i):e.c;
 const laneYs=lanes.flatMap(c=>split?[12+c*(2*lanePitch+groupGap),12+c*(2*lanePitch+groupGap)+lanePitch]:[12+c*(compact?17:19)]);
 const divider=laneYs.at(-1)+(activeCats.has(5)?31:12),top=8,bottom=top+chartTall('deaths',compact?74:88,compact?156:190),H=bottom+18;
 const deathRate=per100k('deaths'), memorial=new Map(data.memorial), deathValue=(a,n)=>plotCount('deaths',a,n), deathsValues=data.civilian.filter(([a])=>annualInView(a,'deaths')&&memorial.has(a)).map(([a,c])=>deathValue(a,c+memorial.get(a)));
 const deathsScale=deathRate?rateDomain([0,100],compact?[0,25,50,75,100]:[0,20,40,60,80,100],deathsValues,2):chartDomain([0,3000],compact?[0,1000,2000,3000]:[0,500,1000,1500,2000,2500,3000],deathsValues,{zero:true,floor:20}),y=scaleY(top,bottom,deathsScale);
 const shownEvents=events.filter(e=>inRangeDate(day(e.d))&&activeCats.has(e.c));
 const labels=eventLabels(shownEvents,x,L,W-R,laneOf);
 const touchW=16/(host.querySelector('.hist-svg')?.getBoundingClientRect().width/W||1.2);
 const hitBounds=new Map();for(const ln of new Set(shownEvents.map(laneOf))){const list=shownEvents.filter(e=>laneOf(e)===ln).sort((a,b)=>a.d.localeCompare(b.d)||a.i-b.i);list.forEach((e,i)=>{const X=x(day(e.d)),prev=list[i-1],next=list[i+1],left=prev?Math.max(X-touchW,(x(day(prev.d))+X)/2+.12):X-touchW,right=next?Math.min(X+touchW,(X+x(day(next.d)))/2-.12):X+touchW;hitBounds.set(e.i,[left,Math.max(0,right-left)]);});}
 const rules=D.g.map(g=>`<line class="hist-guide" x1="${x(day(g.s))}" x2="${x(day(g.s))}" y1="3" y2="${divider}"/>`).join('')+laneYs.map(v=>`<line class="hist-guide" x1="${L}" x2="${W-R}" y1="${v}" y2="${v}"/>`).join('')+`<line class="hist-rule" x1="${L}" x2="${W-R}" y1="${divider}" y2="${divider}"/>`;
 const marks=shownEvents.map(e=>{const X=x(day(e.d)),Y=laneYs[laneOf(e)],r=compact?3.4:4.7,label=labels.get(e.i),directX=Math.min(W-R-ruler.measureText(e.direct||'').width/2-7,X);return `<g class="hist-mark" style="--hist-event-color:${catColors[e.c]}" role="button" tabindex="0" data-event="${e.i}" aria-expanded="${e.i===openEvent}" data-chart-tip="${safe(e.t)} · ${date(e.d)}" aria-label="${safe(e.t)}: ${date(e.d)}"><circle cx="${X}" cy="${Y}" r="7" fill="transparent"/><rect class="event-hit" x="${hitBounds.get(e.i)[0]}" y="${Y-8.4}" width="${hitBounds.get(e.i)[1]}" height="16.8" fill="transparent" aria-hidden="true"/><path class="hist-diamond" d="M${X} ${Y-r}l${r} ${r}l-${r} ${r}l-${r} -${r}Z" fill="var(--hist-event-color)" pointer-events="none"/>${e.direct?`<path class="hist-direct-leader" d="M${X} ${Y+6} V${Y+10} L${directX} ${Y+13}" fill="none"/><text class="hist-event-label hist-direct-label" text-anchor="middle" x="${directX}" y="${Y+24}">${safe(e.direct)}</text>`:label?`<text class="hist-event-label" text-anchor="middle" x="${label.x}" y="${Y+3.4}">${safe(label.text)}</text>`:''}</g>`}).join('');
 const deathGuides=D.g.map(g=>`<line class="hist-guide" x1="${x(day(g.s))}" x2="${x(day(g.s))}" y1="${top}" y2="${bottom}"/>`).join('');
 const tickValues=deathsScale.ticks;
 const yTicks=tickValues.map(v=>`<line class="hist-rule${v===0?' zero':''}" x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L-4}" y="${y(v)+3}" text-anchor="end">${format.format(v)}</text>`).join('');
 const years=compact?[1950,1970,1990,2010,2023]:[1950,1960,1970,1980,1990,2000,2010,2020,2023];
 const xTicks=hasGovRange()?extraAxis(x,years,H):years.map(v=>`<text class="${v===2023?'hist-2023-tick':''}" x="${x(day(`${v}-01-01`))}" y="${H-5}" text-anchor="${compact&&v===2023?'end':'middle'}">${v}</text>`).join('');
 const peaks=hasGovRange()?chartValueLabels([1,2].map((j)=>({name:j===1?(en?'Civilian deaths':'חללים אזרחים'):(en?'Security-force deaths':'חללי מערכות ישראל'),color:j===1?'var(--hist-burgundy)':'var(--hist-memorial-edge)',points:data.civilian.filter(([a])=>memorial.has(a)).map(([a,c])=>{const m=deathValue(a,memorial.get(a)),d=deathValue(a,c),v=j===1?d:m;return {date:a,v,x:x(yr(a)),y:y(j===1?d:d+m),text:format.format(v)+(a===2026?'*':'')};})})),L,W-R,bottom):[1973,2023].map(a=>{const c=deathValue(a,data.civilian.find(([year])=>year===a)?.[1]??0),m=deathValue(a,memorial.get(a)??0);return `<text class="hist-peak-label" x="${x(yr(a))}" y="${y(c+m)-4}" style="direction:ltr;unicode-bidi:isolate" text-anchor="middle"><tspan class="hist-peak-year" font-weight="400">${a}</tspan><tspan font-weight="400"> · </tspan><tspan class="hist-peak-count" fill="var(--hist-burgundy)" font-weight="700">${format.format(c)}</tspan><tspan font-weight="400"> / </tspan><tspan class="hist-peak-count" fill="var(--hist-memorial)" font-weight="700">${format.format(m)}</tspan></text>`;}).join('');
 const display=data.civilian.map(([a,rawC],i)=>{
  const rawM=memorial.get(a); if(rawM==null)return '';const c=deathValue(a,rawC),m=deathValue(a,rawM);
  const lo=x(day(`${a}-01-01`)),hi=x(day(`${a+1}-01-01`)),span=hi-lo,pad=span*.13,left=lo+pad,width=span-2*pad,partial=a===2026;
  const txt=`${a}: ${countLabel('deaths',a,rawC)} civilians killed in hostile acts, ${countLabel('deaths',a,rawM)} security-force deaths${a===2026?' · 2026 partial (Yizkor checked Dec 18; civilian cutoff unconfirmed)':''}`;
  const hairline=(key,value,from,to,part=false)=>value>0&&to-from<1.25?`<path aria-hidden="true" class="hist-hairline${part?' hist-partial-marker':''}" data-visibility-marker="${key}" style="--bar-tone:var(--hist-${key==='civilian'?'burgundy':'memorial'})" d="M${left} ${(from+to)/2}h${width}"/>`:'';
  return `<g class="hist-year-stack" data-stack-year="${a}"><rect class="hist-bar${partial?' hist-civilian-partial':''}" ${partial?'data-coverage="partial"':''} data-series="civilian" data-value="${rawC}" data-plot-count="${c}" x="${left}" y="${y(c)}" width="${width}" height="${bottom-y(c)}" fill="var(--hist-burgundy)"/><rect class="hist-bar hist-memorial-bar${partial?' hist-partial':''}" data-series="memorial" data-value="${rawM}" data-plot-count="${m}" ${partial?'data-coverage="partial"':''} x="${left}" y="${y(c+m)}" width="${width}" height="${y(c)-y(c+m)}" fill="var(--hist-memorial)"/>${hairline('civilian',c,y(c),bottom,partial)}${hairline('memorial',m,y(c+m),y(c),partial)}<rect class="hist-year-hit" data-point="${i}" ${partial?'data-memorial-coverage="partial"':''} data-chart-tip="${safe(txt)}" data-deaths-year="${a}" data-civilian="${rawC}" data-memorial="${rawM}" x="${lo}" y="${top}" width="${span}" height="${bottom-top}" fill="transparent" tabindex="0" role="button" aria-label="${txt}"><title>${txt}</title></rect></g>`;
 }).join('');
 const deathTitle=en?'Security-force and civilian deaths':'חללי מערכות ישראל ואזרחים שנרצחו בפעולות איבה';
 const deathsHeading=`<div class="hist-votes-legend hist-deaths-heading" dir="${en?'ltr':'rtl'}">${resizeChartButton('deaths',deathTitle)}${countHeading('deaths',deathTitle)}<span class="hist-deaths-key"><span><i style="--swatch:var(--hist-memorial)"></i>${en?'Security forces':'חללי מערכות ישראל'}</span><span><i style="--swatch:var(--hist-burgundy)"></i>${en?'Civilians':'אזרחים'}</span><span>${en?'Registers may overlap':'תיתכן חפיפה'}</span></span></div>`;
 const mkSvg=(extra,height,label,inside)=>`<svg class="hist-svg ${extra}" width="${W}" height="${height}" viewBox="0 0 ${W} ${height}" aria-label="${safe(label)}">${inside}</svg>`;
 const eventSvg=mkSvg('hist-events-svg',divider+2,en?'Key events by date':'אירועים מרכזיים לפי תאריך',`<rect class="hist-selected-period" aria-hidden="true"/>${rules}${marks}<g class="hist-event-highlight" aria-hidden="true" visibility="hidden"><line/><circle r="8.5"/><path/></g>`);
 const annual=mkSvg('hist-deaths-svg',H,en?'Security-force deaths and civilians murdered in hostile acts by year':'הרוגים לפי שנה',`<rect class="hist-selected-period" aria-hidden="true"/>${scaleMeta(deathsScale,top,bottom)}${deathGuides}${yTicks}<g id="hist-casualty" aria-label="Security-force deaths and civilians murdered in hostile acts by year">${display}${peaks}</g>${xTicks}`);
 const was=host.scrollLeft; host.querySelector('.hist-events-svg')?.remove();
 const eventTitle=en?'Key events':'אירועים מרכזיים';
 eventExpandSlot.innerHTML=resizeChartButton('events',eventTitle);
 host.prepend(document.createRange().createContextualFragment(eventSvg));
 const eventsPanel=host.querySelector('.hist-events-svg');eventsPanel.id='hist-events-panel';eventsPanel.toggleAttribute('hidden',!expanded(eventsToggle));
 const control=host.querySelector('.hist-chart-controls');
 let after=host.querySelector('.hist-chart-rows');if(!after){after=document.createElement('div');after.className='hist-chart-rows';after.id='hist-metrics-charts';after.dataset.foldMetrics='';host.append(after);}after.hidden=!metricsOpen;
 const renderChart={housing:()=>lowerPublishedEconomy('housing',mkSvg,x,years,L,W-R,compact),debt:()=>lowerPublishedEconomy('debt',mkSvg,x,years,L,W-R,compact),migration:()=>lowerCombinedMigration(mkSvg,x,years,L,W-R,compact),poverty:()=>lowerPovertyChart(mkSvg,x,years,L,W-R,compact),deaths:()=>deathsHeading+annual+extraCaption(en?'2026 partial. Yizkor: 157 year to date, checked December 18. Civilians: 38 in the existing La’ad snapshot; its cutoff is unverified.':'2026 חלקית. יזכור: 157 מתחילת השנה, נבדק ב־18 בדצמבר. אזרחים: 38 בתצלום המצב הקיים של לעד, שמועד החיתוך שלו לא אומת.','','','deaths'),homicide:()=>lowerHomicideChart(mkSvg,x,years,L,W-R,compact),roads:()=>lowerRoadChart(mkSvg,x,years,L,W-R,compact),vote:()=>lowerVoteChart(mkSvg,x,years,L,W-R,compact)};
 after.innerHTML=chartOrder.filter(k=>charts.has(k)).map(k=>(renderChart[k]?.()??(annualLabels.includes(k)?lowerAnnualChart(k,mkSvg,x,years,L,W-R,compact):lowerEconomicChart(k,mkSvg,x,years,L,W-R,compact)))).join('');

 for(const button of control.querySelectorAll('[data-lower-chart]'))button.setAttribute('aria-pressed',String(charts.has(button.dataset.lowerChart)));
 syncChartGroups(control);
 control.querySelector('[data-clear-lower-charts]').hidden=!metricsOpen||!hasExtraChart();
 if(hasGovRange())applyRangeClip(L,W-R,W);
 host.scrollLeft=was;
 bounds={x,top:3,bottom:divider,eventBottom:divider};syncPeriod();updateEventHighlight();
 document.dispatchEvent(new Event('gov-metric-charts-change'));
}
const econConfig={growth:{title:en?'Real GDP per person growth':'צמיחת התמ״ג הריאלי לנפש',sub:en?'Annual change · Israel and United States · 1951–2025':'שינוי שנתי · ישראל וארה״ב · 1951–2025',cap:en?'1961 onward: World Bank. 1951–1960: Maddison Project historical reconstruction (dotted).':'מ־1961: הבנק העולמי. 1951–1960: שחזור היסטורי של פרויקט Maddison (קו מנוקד).',rows:data.gdp,range:[-10,18],ticks:[-10,0,10],color:'var(--hist-eco)'},defense:{title:en?'Civilian and defense public consumption':'צריכה ציבורית: אזרחית וביטחונית',sub:en?'Share of public consumption, current prices · 1950–2025':'חלק מהצריכה הציבורית, במחירים שוטפים · 1950–2025',cap:en?'Denominator: total public consumption, not the state budget. Source: Israel Central Bureau of Statistics; pre-2006 totals come from the original publication.':'מכנה: סך הצריכה הציבורית, לא כלל תקציב המדינה. מקור: הלמ״ס; עד 2005 הסך נלקח מחוברת המקור.',rows:data.spend,range:[0,100],ticks:[0,50,100],color:'var(--hist-eco)'},inflation:{title:en?'Inflation':'אינפלציה',sub:en?'Annual average CPI change · Israel and United States · 1952–2025':'שינוי בממוצע השנתי של מדד המחירים לצרכן · ישראל וארה״ב · 1952–2025',cap:en?'1960 onward: World Bank. Earlier: Bank of Israel and BLS. The US 2025 average covers 11 months (October missing).':'מ־1960: הבנק העולמי. לפני כן: בנק ישראל ו־BLS. ממוצע ארה״ב ב־2025 כולל 11 חודשים בלבד (אוקטובר חסר).',rows:data.inflation,range:[-30,480],ticks:[0,200,400],color:'var(--hist-infl)'}};
function econLabels(k){return k==='defense'?(en?['Civilian','Defense']:['אזרחית','ביטחון']):(en?['Israel','United States']:['ישראל','ארצות הברית']);}
const isPartialUS=(k,y,j)=>k==='inflation'&&y===2025&&j===1;
function econSources(k,y){const v=data.econSources;return k==='defense'?(y>=2014?[v.cbs5]:[v.cbs1,y>=2006?v.cbs2:data.econOld]):k==='growth'?(y<=1960?[v.madd]:[v.gdp]):y<1960?[y===1952?v.boi55:v.boicpi,v.fred]:[v.cpi,y===2025?v.bls:null];}
function econBody(k,row){const yr=row[0];return econLabels(k).map((label,j)=>`${label}: ${Number.isFinite(row[j+1])?format.format(row[j+1]*100)+'%':en?'No data':'אין מידע'}${isPartialUS(k,yr,j)?(en?' (11 months)':' (11 חודשים)'):''}`).join(' · ')+(k==='inflation'?benchmarkPointText(yr,k):'');}
function chartValueLabels(series,left,right,bottom){
 const occupied=[],chosen=[];ruler.font=`700 9px ${getComputedStyle(host).fontFamily}`;
 series.forEach(({name,color,points})=>{
  if(hasGovRange())points=points.filter(p=>p.x>=left+20&&p.x<=right-20);if(!points.length)return;
  const select=new Map(),add=(point,role)=>{if(!select.has(point))select.set(point,[]);select.get(point).push(role);};
  const low=points.reduce((a,b)=>b.v<a.v?b:a),high=points.reduce((a,b)=>b.v>a.v?b:a);
  add(points[0],'first');add(points.at(-1),'last');add(low,'min');add(high,'max');
  for(const [point,roles] of select){chosen.push({...point,roles,name,color});}
 });
 return chosen.sort((a,b)=>a.x-b.x||a.y-b.y).map(p=>{
  const w=Math.ceil(ruler.measureText(p.text).width)+4,clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),items=[];
  for(const dy of [-10,13,-23,25,-35,37,-48,49,0])for(const dx of [0,19,-19,35,-35,54,-54,75,-75,98,-98]){
   const x=clamp(p.x+dx,left+w/2,right-w/2),y=clamp(p.y+dy,11,bottom-1),r=[x-w/2,y-9,x+w/2,y+3];
   const collisions=occupied.filter(o=>o[0]<r[2]+3&&o[2]>r[0]-3&&o[1]<r[3]+2&&o[3]>r[1]-2).length;
   items.push({x,y,r,score:collisions*10000+Math.abs(x-p.x)+Math.abs(y-p.y)*1.25+(dy===0?24:0)});
  }
  const a=items.sort((a,b)=>a.score-b.score)[0];occupied.push(a.r);
  return `<g class="hist-value-annotation" data-value-series="${safe(p.name)}" data-value-date="${p.date}" data-value-roles="${p.roles.join(' ')}" style="--tone:${p.color}" aria-hidden="true"><line x1="${p.x}" y1="${p.y}" x2="${a.x}" y2="${a.y-3}" stroke="var(--tone)" stroke-width=".75" opacity=".75"/><circle cx="${p.x}" cy="${p.y}" r="2" fill="var(--card)" stroke="var(--tone)"/><text class="hist-value-label" x="${a.x}" y="${a.y}" text-anchor="middle">${safe(p.text)}</text></g>`;
 }).join('');
}
function lowerEconomicChart(k,mkSvg,x,years,left,right,compact){
 const baseConfig=econConfig[k],focus=k==='inflation'&&inflationFocus;
 const c=focus?{...baseConfig,range:[-2,20],ticks:[0,5,10,15,20]}:baseConfig;
 const rows=focus?c.rows.filter(row=>row[0]>=1990):c.rows;
 const colors=[c.color,'var(--hist-neutral)'],labels=econLabels(k),top=10,bottom=chartTall(k,compact?86:102,compact?175:210),H=bottom+19,px=t=>x(yr(t));
 const vals=rows.filter(([a])=>annualInView(a,k)).flatMap(row=>row.slice(1).map(v=>v*100));
 if(annualInView(2026,k))vals.push(...econPartial[k].n);
 for(const j of [1,2])vals.push(...lineWindow(rows,row=>row[j]*100,(a,b)=>b[0]===a[0]+1&&!(k==='growth'&&b[0]===1961)));
 const refs=k==='inflation'?benchmarkData.decInflation:[],showDec=benchmarkVisible(refs),showTarget=k==='inflation'&&rangeEnd()>day('2003-01-01');
 if(showDec)vals.push(...refs.filter(([a])=>annualInView(a,k)).map(([,v])=>v),...lineWindow(refs,row=>row[1],gapsConnect));
 if(showTarget)vals.push(1,3);
 const d=chartDomain(c.range,c.ticks,vals,{floor:k==='defense'?8:2,limits:k==='defense'?[0,100]:[-Infinity,Infinity]}),sy=scaleY(top,bottom,d),y=r=>sy(100*r);
 let svg=scaleMeta(d,top,bottom)+'<rect class="hist-selected-period" aria-hidden="true"/>'+D.g.map(g=>`<line class="hist-guide" x1="${x(day(g.s))}" x2="${x(day(g.s))}" y1="${top}" y2="${bottom}"/>`).join('');
 svg+=d.ticks.map(v=>`<line class="hist-rule${v===0?' zero':''}" x1="${left}" x2="${right}" y1="${sy(v)}" y2="${sy(v)}"/><text x="${left-4}" y="${sy(v)+3}" text-anchor="end">${axisNumber(v)}%</text>`).join('');
 if(showTarget){const X=x(day('2003-01-01'));svg+=`<rect class="benchmark-band" x="${X}" y="${sy(3)}" width="${Math.max(0,right-X)}" height="${sy(1)-sy(3)}"/>`+[1,3].map(v=>`<line class="benchmark-series benchmark-target" data-benchmark="target" data-bound="${v}" x1="${X}" x2="${right}" y1="${sy(v)}" y2="${sy(v)}"/>`).join('');}
 if(k==='inflation'){const prev=c.rows.find(r=>r[0]===2024),last=c.rows.find(r=>r[0]===2025);svg+=`<line x1="${px(2024)}" x2="${px(2025)}" y1="${y(prev[2])}" y2="${y(last[2])}" stroke="${colors[1]}" stroke-dasharray="1 3"/><circle cx="${px(2025)}" cy="${y(last[2])}" r="3.6" fill="var(--card)" stroke="${colors[1]}"/>`;}
 if(focus&&(!hasGovRange()||rangeStart()<day('1990-01-01'))){const edge=x(day('1990-01-01'));svg+=`<rect x="${left}" y="${top}" width="${Math.max(0,edge-left)}" height="${bottom-top}" fill="var(--chart-text)" opacity=".05"/><line class="hist-rule" x1="${edge}" x2="${edge}" y1="${top}" y2="${bottom}"/><text class="hist-inflation-window" x="${(left+edge)/2}" y="${(top+bottom)/2}" text-anchor="middle">${en?'1952–1989 not shown in this view':'1952–1989 לא מוצגות במבט זה'}</text>`;}
 for(let j=0;j<2;j++)for(const [keep,dash] of (k==='growth'?[[t=>t<1961,'2 3'],[t=>t>=1961,j?'4 4':'']]:[[()=>true,j?'4 4':'']])){let last=null,d='';for(const row of rows){const t=row[0],v=row[j+1];if(!keep(t)||!Number.isFinite(v)||isPartialUS(k,t,j)){last=null;continue;}d+=`${last!==null&&t===last+1?'L':'M'}${px(t)} ${y(v)} `;last=t;}svg+=`<path class="vote-line" d="${d}" stroke="${colors[j]}"${dash?` stroke-dasharray="${dash}"`:''}/>`;}
 if(showDec)svg+=benchmarkPath(refs,px,sy,'benchmark-dec','dec');
 for(const [i,row] of c.rows.entries()){if(focus&&row[0]<1990)continue;if(row.slice(1).every(v=>!Number.isFinite(v)))continue;const year=row[0],tip=`${year} · ${econBody(k,row)}`,lo=x(day(`${year}-01-01`)),hi=x(day(`${year+1}-01-01`));svg+=`<rect class="econ-year-hit" data-econ-key="${k}" data-econ-index="${i}" data-chart-tip="${safe(tip)}" tabindex="0" role="button" aria-label="${safe(tip)}" x="${lo}" y="${top}" width="${hi-lo}" height="${bottom-top}" fill="transparent"/>`;}
 svg+=chartValueLabels([...labels.map((name,j)=>({name,color:colors[j],points:rows.filter(row=>Number.isFinite(row[j+1])).map(row=>({date:row[0],v:row[j+1],x:px(row[0]),y:y(row[j+1]),text:format.format(row[j+1]*100)+'%'+(isPartialUS(k,row[0],j)?'*':'')}))})),...(showDec?[{name:decText,color:decColor,points:refs.map(([a,v])=>({date:a,v,x:px(a),y:sy(v),text:format.format(v)+'%'}))}]:[])],left,right,bottom);
 svg+=extraAxis(x,years,H);
 svg+=chartPartialMark(k,x,y,top,bottom,colors,econPartial[k].n.map(n=>n/100),econPartial[k].note);
 const focusControl=k==='inflation'?`<button type="button" data-inflation-focus>${focus?(en?'Show full history':'הצגת כל השנים'):(en?'Zoom: <bdi>1990–2025</bdi>':'זום: <bdi>1990–2025</bdi>')}</button>`:'';
 const topHtml=`<div class="hist-votes-legend hist-econ-legend${k==='inflation'?' hist-inflation-tools':''}" dir="${en?'ltr':'rtl'}">${resizeChartButton(k,c.title)}${chartHeading(k,c.title)}<span><bdi>${c.sub.match(/\d{4}–\d{4}/)?.[0]??''}</bdi></span>${labels.map((t,j)=>k!=='defense'&&j===1?benchmarkKey('us',t):`<span><i style="--swatch:${colors[j]}"></i>${t}</span>`).join('')}${showDec?benchmarkKey('dec',decText,'dec-key'):''}${showTarget?benchmarkKey('target',boundText,'target-key'):''}${focusControl}</div>`;
 return topHtml+mkSvg(`hist-econ-svg hist-${k}-svg`,H,c.title+(focus?' · 1990–2025':''),svg)+markerNote(k,c.cap+(k==='inflation'?' '+(en?'Compare the 1%–3% target with the Israel Dec/Dec line (12-month CPI change), not the two annual-average lines. Target applies from 2003. The target is not extended backward; 2026 has no December reading.':'יש להשוות את היעד 1%–3% לקו ישראל דצמבר מול דצמבר (השינוי במדד ב־12 חודשים), ולא לשני קווי הממוצע השנתי. היעד בתוקף מ־2003. אין נקודת דצמבר ל־2026.')+' '+benchmarkLink('target',en?'Bank of Israel target':'יעד בנק ישראל')+' · '+benchmarkLink('dec',en?'OECD CPI, Dec/Dec':'OECD: מדד דצמבר מול דצמבר')+' · '+benchmarkLink('dec25',en?'CBS December 2025':'למ״ס דצמבר 2025'):''));
}

function initChartControls(){
 const controls=document.createElement('div');controls.className='hist-chart-controls';controls.dir=en?'ltr':'rtl';controls.setAttribute('role','group');controls.setAttribute('aria-label',en?'Timeline charts':'תרשימים בציר');
 const compactLabel=en?{vote:'Votes',defense:'Spending',inflation:'Inflation',growth:'GDP/person',homicide:'Homicide',roads:'Road deaths',deaths:'Deaths',unemployment:'Unemp.',deficit:'Deficit',housing:'Housing',debt:'Debt',migration:'Migration',poverty:'Poverty'}:{vote:'כינון',defense:'צריכה',inflation:'אינפלציה',growth:'צמיחה לנפש',homicide:'רצח',roads:'הרוגי דרכים',deaths:'חללים ואיבה',unemployment:'אבטלה',deficit:'גירעון',housing:'דיור',debt:'חוב',migration:'הגירה',poverty:'עוני'};
 const group=document.createElement('div');group.className='chart-group-shortcuts';group.dir=controls.dir;group.setAttribute('role','group');group.setAttribute('aria-label',en?'Charts by topic':'גרפים לפי נושא');
 const members=document.createElement('div');members.className='chart-group-members';members.dir=controls.dir;const sections={};
 for(const [key,keys] of Object.entries(chartGroups)){
  const b=document.createElement('button'), glyph=document.createElement('span');b.type='button';b.dataset.chartGroup=key;b.id=`chart-group-${key}`;b.setAttribute('aria-controls',`chart-members-${key}`);b.title=keys.map(k=>chartLabels[k]).join(' · ');glyph.setAttribute('aria-hidden','true');b.append(glyph,groupNames[key]);group.append(b);
  const panel=document.createElement('section');panel.id=`chart-members-${key}`;panel.dataset.chartMembers=key;panel.setAttribute('aria-labelledby',b.id);panel.hidden=true;const row=document.createElement('div');row.className='chart-member-buttons';panel.append(row);sections[key]=row;members.append(panel);
 }
 const upper=document.createElement('div');upper.className='chart-controls-top';
 const lower=document.createElement('div');lower.className='chart-controls-bottom';lower.id='hist-metrics-chip-row';lower.dataset.foldMetrics='';
 group.id='hist-metrics-presets';group.dataset.foldMetrics='';
 const fold=document.createElement('button');fold.type='button';fold.className='hist-card-toggle hist-metrics-toggle';fold.dir=controls.dir;fold.setAttribute('aria-controls','hist-metrics-presets hist-metrics-chip-row hist-metrics-votes hist-metrics-charts');fold.setAttribute('aria-expanded',String(metricsOpen));
 fold.innerHTML=`<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m3.5 6 4.5 4.5L12.5 6"/></svg><span>${en?'Metrics':'מדדים'}</span>`;
 fold.addEventListener('click',()=>setMetricsOpen(!metricsOpen));
 const annualButtons=document.createElement('div');annualButtons.className='chart-standalone';annualButtons.dir='ltr';
 controls.append(upper,lower,annualButtons);upper.append(fold,group);lower.append(members);syncChartGroups(controls);
 for(const k of chartOrder){const button=document.createElement('button');button.type='button';button.dir=en?'ltr':'rtl';button.dataset.lowerChart=k;button.textContent=compactLabel[k]||chartLabels[k];button.title=chartLabels[k];button.setAttribute('aria-label',chartLabels[k]);button.setAttribute('aria-pressed',String(charts.has(k)));const section=Object.keys(chartGroups).find(key=>chartGroups[key].includes(k));if(section)sections[section].append(button);else {button.dataset.foldMetrics='';upper.append(button);}}const clear=document.createElement('button');clear.type='button';clear.dataset.clearLowerCharts='';clear.textContent=en?'Clear':'נקה';clear.setAttribute('aria-label',en?'Clear selected charts':'נקה את בחירת הגרפים');clear.hidden=!hasExtraChart();annualButtons.append(clear);
 const compare=document.createElement('button');compare.type='button';compare.className='term-compare-entry';compare.dir=en?'ltr':'rtl';compare.setAttribute('aria-haspopup','dialog');compare.setAttribute('aria-controls','term-comparison-popup');const label=en?'Compare governments':'השוואת ממשלות';compare.setAttribute('aria-label',label);const full=document.createElement('span');full.className='term-compare-long';full.textContent=label;const compact=document.createElement('span');compact.className='term-compare-short';compact.textContent=en?'Compare':'השוואת ממשלות';compare.append(full,compact);const arrow=document.createElement('span');arrow.setAttribute('aria-hidden','true');arrow.className='term-compare-arrow';arrow.textContent='▣';compare.append(arrow);annualButtons.append(compare);
 const vote=upper.querySelector('[data-lower-chart=vote]'), smallControls=matchMedia('(max-width: 750px)');vote.id='hist-metrics-votes';
 const placeVote=()=>{const active=document.activeElement===vote;(smallControls.matches?members:upper).append(vote);if(active)vote.focus({preventScroll:true});};
 placeVote();smallControls.addEventListener('change',placeVote);
 const toolbar=document.createElement('div');toolbar.className='early-compare-toolbar';toolbar.hidden=true;
 document.querySelector('#shared-timeline .tl').before(toolbar);
 const placeCompare=()=>{const active=document.activeElement===compare;toolbar.hidden=!smallControls.matches;(smallControls.matches?toolbar:annualButtons).append(compare);if(active)compare.focus({preventScroll:true});};
 placeCompare();smallControls.addEventListener('change',placeCompare);
 host.append(controls);
 syncMetricsDisclosure();
}
function syncMetricsDisclosure(){
 host.querySelector('.hist-metrics-toggle')?.setAttribute('aria-expanded',String(metricsOpen));
 for(const node of host.querySelectorAll('[data-fold-metrics]'))node.hidden=!metricsOpen;
}
function setMetricsOpen(open){
 metricsOpen=open;
 syncMetricsDisclosure();
 if(!open&&tip.dataset.kind&&tip.dataset.kind!=='event')setTip(null);
 clearChartHover();draw();
}
globalThis.toggleGovMetricChart=key=>{
 if(!chartOrder.includes(key))return;
 if(globalThis.isGovMetricChartOpen(key)){
  charts.delete(key);
  if(tip.dataset.kind===key)setTip(null);
  clearChartHover();
  trackGovTimeline('gov_timeline_filter',{filter_kind:'lower_chart',filter_value:key,filter_state:'off'});
  draw();
  return;
 }
 const added=!charts.has(key);
 charts.add(key);
 if(added)trackGovTimeline('gov_timeline_filter',{filter_kind:'lower_chart',filter_value:key,filter_state:'on'});
 setMetricsOpen(true);
 const heading=host.querySelector(`[data-chart-enlarge="${key}"]`)?.closest('.hist-votes-legend');
 if(!heading)return;
 heading.tabIndex=-1;
 heading.focus({preventScroll:true});
 heading.scrollIntoView({block:'start',inline:'nearest'});
};
function voteOpinion(row){
 const count=row[0]+row[1],yes=Math.round(row[0]*1000/count);
 return {count,pct:[votePct(yes,1000),votePct(1000-yes,1000)]};
}
function voteOpinionDetails(row){
 const {count,pct}=voteOpinion(row);
 return [0,1].map(k=>`${Object.values(voteMode)[k][0]}: ${pct[k]} (${row[k]} ${en?'of':'מתוך'} ${count})`).concat(`${voteMode.abstain[0]}: ${row[2]==null?(en?'Unverified':'לא אומת'):row[2]}`,en?'Percentages exclude abstentions and absences.':'האחוזים אינם כוללים נמנעים או נעדרים.').join(' · ');
}
// Keep the chronological axis. Space only close stacks enough to fit and link them to their actual dates.
function voteStackCenters(at,left,right,width){
 const gap=width+2,lo=left+width/2,hi=right-width/2-gap*(at.length-1),groups=[];
 at.forEach((v,i)=>{
  groups.push({start:i,end:i,sum:v-gap*i,size:1});
  while(groups.length>1){const b=groups.at(-1),a=groups.at(-2);if(a.sum/a.size<=b.sum/b.size)break;
   groups.pop();a.end=b.end;a.sum+=b.sum;a.size+=b.size;
  }
 });
 const centers=[];
 for(const g of groups){const v=Math.max(lo,Math.min(hi,g.sum/g.size));for(let i=g.start;i<=g.end;i++)centers[i]=v+gap*i;}
 return centers;
}
function lowerVoteChart(mkSvg,x,years,left,right,compact){
 const top=10,bottom=chartTall('vote',compact?108:118,compact?177:210),H=bottom+24,y=n=>+(bottom-n*(bottom-top)).toFixed(3);
 const axes=[0,50,100].map(v=>`${v===50?'':`<line class="vote-guide" x1="${left}" x2="${right}" y1="${y(v/100)}" y2="${y(v/100)}"/>`}<text x="${left-4}" y="${y(v/100)+3}" text-anchor="end">${v}%</text>`).join('');
 const palette={yes:'#a8c8a7',no:'#90515a'}, series=['yes','no'];
 const shown=voteRows.map((row,i)=>({row,i})).filter(({row,i})=>inGovRange(i)&&inRangeDate(day(row[3])));
 const at=shown.map(({row})=>x(day(row[3]))),width=Math.min(24,(right-left-2*(at.length-1))/at.length),centers=voteStackCenters(at,left,right,width),fontSize=8.5;
 ruler.font=`700 ${fontSize}px ${getComputedStyle(host).fontFamily}`;
 const marks=shown.map(({row,i},j)=>{
  const X=centers[j],p=centers[j-1],n=centers[j+1],lo=Math.max(left,X-17,p===undefined?left:(p+X)/2+.1),hi=Math.min(right,X+17,n===undefined?right:(X+n)/2-.1);
  const {count,pct}=voteOpinion(row),split=y(row[0]/count);
  const segments=series.map((key,k)=>{
   const Y=k?top:split,height=k?split-top:bottom-split,center=Y+height/2,label=pct[k],size=ruler.measureText(label).width;
   const doHorizontal=height>=fontSize+1&&width>=size*.82+1.4;
   const angle=doHorizontal?0:width>=fontSize+.6&&height>=size+1.4?-90:null;
   const squeeze=doHorizontal&&size+1.4>width?`textLength="${width-1.8}" lengthAdjust="spacingAndGlyphs"`: '';
   if(height<=0)return '';
   const text=angle!==null?`<text class="vote-bar-percent vote-bar-${key}" x="${X}" y="${center}" ${angle?`transform="rotate(${angle} ${X} ${center})"`:''} ${squeeze} aria-hidden="true">${safe(label)}</text>`:'';
   return `<rect class="vote-bar-segment" data-vote-series="${key}" data-vote-count="${row[k]}" x="${X-width/2}" width="${width}" y="${Y}" height="${height}" fill="${palette[key]}"/>${text}`;
  }).join('');
  const description=`${en?'Government':'ממשלה'} ${D.g[i].n} · ${date(row[3])} · ${voteOpinionDetails(row)}`;
  const leader=Math.abs(X-at[j])>.25?`<path class="vote-date-leader" data-vote-date-x="${at[j]}" d="M${X} ${bottom+.3}L${at[j]} ${bottom+7}v2"/>`:'';
  return `<g class="lower-vote-bar" role="button" tabindex="0" aria-label="${safe(description)}" data-vote-date="${row[3]}" data-vote-denominator="${count}" data-vote-index="${i}" data-vote-gov="${D.g[i].n}" data-chart-tip="${safe(description)}">${leader}${segments}<rect class="vote-bar-outline" x="${X-width/2-.7}" y="${top-1}" width="${width+1.4}" height="${bottom-top+2}" fill="none"/><rect class="vote-bar-hit" x="${lo}" y="${top}" width="${hi-lo}" height="${bottom-top+2}" fill="transparent" aria-hidden="true"/></g>`;
 }).join('');
 const ticks=extraAxis(x,years,H),legend=series.map(key=>`<span><i style="--swatch:${palette[key]}"></i>${safe(voteMode[key][0])}</span>`).join('');
 const voteInfo=extraCaption(en?'The 2026 vote is complete. Lines below offset bars point to the vote date. Select a bar for its record.':'הצבעת 2026 מוצגת במלואה. הקווים שמתחת לעמודות שהוזזו מצביעים על תאריך ההצבעה. לחיצה על עמודה פותחת את המקור שלה.','','','vote');
 const css=`<style>.lower-vote-bar{cursor:pointer;outline:none}.hist-svg .vote-bar-percent{font-size:${fontSize}px;font-weight:700;text-anchor:middle;dominant-baseline:central;direction:ltr;unicode-bidi:isolate;pointer-events:none}.hist-svg .vote-bar-yes{fill:#000}.hist-svg .vote-bar-no{fill:#fff}.vote-midline{stroke:var(--tx);stroke-opacity:.29;stroke-width:1;stroke-dasharray:3 3;vector-effect:non-scaling-stroke;pointer-events:none}.vote-date-leader{fill:none;stroke:var(--mut);stroke-opacity:.66;stroke-width:.85;vector-effect:non-scaling-stroke;pointer-events:none}.vote-bar-outline{visibility:hidden;stroke:var(--hist-period-ink);stroke-width:1;vector-effect:non-scaling-stroke;pointer-events:none}.lower-vote-bar.vote-selected .vote-bar-outline,.lower-vote-bar:focus-visible .vote-bar-outline{visibility:visible}.lower-vote-bar:focus-visible .vote-bar-outline{stroke-width:1.8}</style>`;
 return `<div class="hist-votes-legend" dir="${en?'ltr':'rtl'}">${resizeChartButton('vote',chartLabels.vote)}${chartHeading('vote',chartLabels.vote)}<span class="investiture-legend-actions"><span class="investiture-legend-key">${legend}</span>${investitureScatterButton()}</span></div>`+mkSvg('hist-votes-svg',H,chartLabels.vote,`${css}${axes}${marks}<line class="vote-midline" aria-hidden="true" x1="${left}" x2="${right}" y1="${y(.5)}" y2="${y(.5)}"/>${ticks}`)+voteInfo;
}

const roadRows=[[1949,186],[1950,228],[1951,212],[1952,228],[1953,174],[1954,184],[1955,134],[1956,155],[1957,219],[1958,207],[1959,200],[1960,176],[1961,244],[1962,250],[1963,289],[1964,325],[1965,336],[1966,297],[1967,376],[1968,407],[1969,439],[1970,529],[1971,623],[1972,651],[1973,683],[1974,716],[1975,756],[1976,725],[1977,736],[1978,716],[1979,643],[1980,523],[1981,534],[1982,465],[1983,510],[1984,497],[1985,496],[1986,528],[1987,600],[1988,590],[1989,539],[1990,525],[1991,542],[1992,625],[1993,633],[1994,685],[1995,709],[1996,601],[1997,627],[1998,636],[1999,549],[2000,516],[2001,565],[2002,548],[2003,480],[2004,505],[2005,465],[2006,439],[2007,415],[2008,433],[2009,346],[2010,375],[2011,382],[2012,290],[2013,309],[2014,319],[2015,356],[2016,377],[2017,364],[2018,317],[2019,355],[2020,305],[2021,364],[2022,351],[2023,361],[2024,439],[2025,459]];
const roadSources={"historic":"https://www.cbs.gov.il/he/mediarelease/DocLib/2020/355/27_20_355t1.pdf","definitions":"https://www.cbs.gov.il/he/mediarelease/DocLib/2020/024/27_20_024b.pdf","recent":"https://www.cbs.gov.il/he/mediarelease/DocLib/2026/025/27_26_025b.pdf","final24":"https://www.cbs.gov.il/he/mediarelease/DocLib/2025/230/27_25_230b.pdf","final25":"https://www.cbs.gov.il/he/mediarelease/DocLib/2026/176/27_26_176b.pdf"};
const roadSourceKey=y=>y===2025?"final25":y===2020||y===2024?"final24":[2018,2021,2022,2023].includes(y)?"recent":"historic";
function lowerRoadChart(mkSvg,x,years,left,right,compact){
 const k='roads',rate=per100k(k),plot=([a,n])=>plotCount(k,a,n),title=chartLabels.roads,top=22,bottom=chartTall('roads',compact?113:137,compact?210:230),H=bottom+22,px=a=>x(yr(a)),color='var(--hist-road)';
 const vals=roadRows.filter(([a])=>annualInView(a,'roads')).map(plot);if(annualInView(2026,'roads'))vals.push(plot([2026,countPartial.roads.value]));
 vals.push(...lineWindow(roadRows,plot,(a,b)=>![1975,2003].includes(b[0])));
 const d=rate?rateDomain([0,25],[0,5,10,15,20,25],vals,1):chartDomain([0,800],[0,200,400,600,800],vals,{floor:40,limits:[0,Infinity]}),y=scaleY(top,bottom,d);
 const axes=scaleMeta(d,top,bottom)+d.ticks.map(n=>`<line class="hist-rule${n?'':' zero'}" x1="${left}" x2="${right}" y1="${y(n)}" y2="${y(n)}"/><text text-anchor="end" x="${left-4}" y="${y(n)+3}">${n}</text>`).join('');
 const lines=[roadRows.filter(([v])=>v<1975),roadRows.filter(([v])=>v>=1975&&v<2003),roadRows.filter(([v])=>v>=2003)].map(list=>`<path class="road-series" d="${list.map(([a,n],i)=>`${i?'L':'M'}${px(a)} ${y(plot([a,n]))}`).join(' ')}"/>`).join('');
 const breakAt=yr=>`<line class="road-break" x1="${x(day(`${yr}-01-01`))}" x2="${x(day(`${yr}-01-01`))}" y1="${top-7}" y2="${bottom}"/>`;
 const breaks=breakAt(1975)+breakAt(2003);
 const points=roadRows.map(([a,n],i)=>{const lo=x(day(`${a}-01-01`)),hi=x(day(`${a+1}-01-01`)),label=en?`${a}: ${countLabel(k,a,n)}${rate?'':' people killed'}`:`${a}: ${countLabel(k,a,n)}${rate?'':' הרוגים'}`;
  return `<g class="road-mark" role="button" tabindex="0" aria-label="${safe(label)}" data-road-index="${i}" data-road-year="${a}" data-road-value="${n}" data-plot-count="${plot([a,n])}" data-chart-tip="${safe(label)}"><rect class="road-hit" x="${lo}" width="${hi-lo}" y="${top}" height="${bottom-top}" fill="transparent"/><circle cx="${px(a)}" cy="${y(plot([a,n]))}" r="2.65" fill="${color}" pointer-events="none"/></g>`;}).join('');
 const labels=chartValueLabels([{name:title,color,points:roadRows.map(([a,n])=>({date:a,v:plot([a,n]),x:px(a),y:y(plot([a,n])),text:countValue(k,a,n)}))}],left,right,bottom);
 const ticks=extraAxis(x,years,H);
 return `<div class="hist-votes-legend hom-legend road-legend" dir="${en?'ltr':'rtl'}">${resizeChartButton('roads',title)}${countHeading('roads',title)}<span><bdi>1949–2025</bdi></span></div>`+mkSvg('hist-econ-svg hist-roads-svg',H,title,`<rect class="hist-selected-period" aria-hidden="true"/>${axes}${breaks}${lines}${points}${labels}${ticks}${chartPartialMark('roads',x,y,top,bottom,[color],[plot([2026,countPartial.roads.value])],countPartial.roads.note+(rate?` · ${countLabel(k,2026,countPartial.roads.value)}`:''))}`)+markerNote('roads');
}

function lowerHomicideChart(mkSvg,x,years,left,right,compact){
 const k='homicide',rate=per100k(k),plot=([a,n])=>plotCount(k,a,n),files=homicideRows.files,vict=homicideRows.vict,[partialYear,partial]=homicideRows.partial;
 const title=en?'Homicide in Israel: cases and victims':'רצח בישראל: תיקים ונרצחים';
 const label=en?'Sources and methodology':'מקורות והערות על הנתונים';
 const top=22,bottom=chartTall('homicide',compact?119:138,compact?221:253),H=bottom+35,px=a=>x(yr(a)),cut=x(day('2000-01-01'));
 const history=files.concat(vict,[homicideRows.partial]),vals=history.filter(([a])=>annualInView(a,'homicide')).map(plot);
 vals.push(...lineWindow(history,plot,()=>true));
 const d=rate?rateDomain([0,4],[0,1,2,3,4],vals,.3):chartDomain([0,330],[0,100,200,300],vals,{floor:30,limits:[0,Infinity]}),y=scaleY(top,bottom,d);
 const filesName=en?'Police murder files':'תיקי רצח במשטרה',victimsName=en?'Criminal homicide victims':'קורבנות רצח פלילי';
 const older='var(--hom-old)',newer='var(--hom-current)',connector='var(--mut)';
 const axes=scaleMeta(d,top,bottom)+d.ticks.map(n=>`<line class="hist-rule${n?'':' zero'}" x1="${left}" x2="${right}" y1="${y(n)}" y2="${y(n)}"/><text x="${left-4}" y="${y(n)+3}" text-anchor="end">${n}</text>`).join('');
 const ticks=hasGovRange()?extraAxis(x,years,bottom+18):[...years,2026].map(a=>`<text x="${a===2026?px(a):x(day(`${a}-01-01`))}" y="${bottom+13}" text-anchor="middle">${a}</text>`).join('');
 const pth=(list,color,dash='',name='')=>`<path data-hom-line="${name}" d="${list.map(([a,n],i)=>`${i?'L':'M'}${px(a)} ${y(plot([a,n]))}`).join(' ')}" fill="none" stroke="${color}" stroke-width="2.05" stroke-linejoin="round" stroke-dasharray="${dash}"/>`;
 const methods=`<line class="hom-boundary" x1="${cut}" x2="${cut}" y1="${top-6}" y2="${bottom}"/>`;
 const series=pth(files,older,'','cases')+pth([files.at(-1),vict[0]],connector,'2 4','definition-bridge')+pth(vict,newer,'','victims');
 const dots=(rows,name,color)=>rows.map(([a,n])=>`<circle data-hom-year="${a}" data-hom-value="${n}" data-plot-count="${plot([a,n])}" data-chart-tip="${safe(`${a} · ${name}: ${countLabel(k,a,n)}`)}" cx="${px(a)}" cy="${y(plot([a,n]))}" r="2.6" fill="${color}"><title>${safe(`${a} · ${name}: ${countLabel(k,a,n)}`)}</title></circle>`).join('');
 const marker=chartPartialMark('homicide',x,y,top,bottom,[newer],[plot([2026,partial])],countPartial.homicide.note+(rate?` · ${countLabel(k,2026,partial)}`:''));
 const numbers=hasGovRange()?chartValueLabels([[files,older,filesName],[vict,newer,victimsName]].map(([group,color,name])=>({name,color,points:group.map(([a,v])=>({date:a,v:plot([a,v]),x:px(a),y:y(plot([a,v])),text:countValue(k,a,v)}))})),left,right,bottom):'';

 return `<div class="hist-votes-legend hom-legend" dir="${en?'ltr':'rtl'}">${resizeChartButton('homicide',title)}${countHeading('homicide',title)}<span><i style="--swatch:${older}"></i>${filesName} (<bdi>1970–1999</bdi>)</span><span><i style="--swatch:${newer}"></i>${victimsName} (${en?'since 2000':'מ־2000'})</span></div>`+mkSvg('hist-econ-svg hist-homicide-svg',H,title,`<rect class="hist-selected-period" aria-hidden="true"/>${axes}${methods}${series}${dots(files,filesName,older)}${dots(vict,victimsName,newer)}${pth([vict.at(-1),homicideRows.partial],newer,'3 4','partial')}${marker}${numbers}${ticks}`);
}
const rangeYearOverlaps=a=>!hasGovRange()||(day(`${a}-01-01`)<rangeEnd()&&rangeStart()<day(`${a+1}-01-01`));
function chartMarkYear(mark){const d=mark.dataset;if(d.addonYear)return +d.addonYear;if(d.deathsYear)return +d.deathsYear;if(d.annualYear)return +d.annualYear;if(d.annualKey)return annualData[d.annualKey][+d.annualIndex][0];if(d.econKey)return econConfig[d.econKey].rows[+d.econIndex][0];if(d.roadYear)return +d.roadYear;if(d.homYear)return +d.homYear;return null;}
function applyRangeClip(left,right,width){
 const ns='http://www.w3.org/2000/svg',make=s=>document.createElementNS(ns,s);
 const marks='[data-addon-year],[data-econ-key],[data-road-year],[data-point],[data-annual-key],[data-hom-year]';
 for(const [i,svg] of [...host.querySelectorAll('svg.hist-svg')].entries()){
  const d=make('defs'),clip=make('clipPath'),rect=make('rect'),id=`gov-range-clip-${i}`;
  clip.id=id;rect.setAttribute('x',left-.5);rect.setAttribute('y',0);rect.setAttribute('width',right-left+1);rect.setAttribute('height',svg.getAttribute('height'));clip.append(rect);d.append(clip);svg.prepend(d);
  const scale=svg.querySelector('.plot-scale'),plotClip=clip.cloneNode(true);plotClip.id=id+'-plot';
  if(scale?.dataset.yScaled==='true'){const re=plotClip.firstChild;re.setAttribute('y',+scale.dataset.plotTop-1);re.setAttribute('height',+scale.dataset.plotBottom-+scale.dataset.plotTop+2);d.append(plotClip);}
  const clipData=el=>el.setAttribute('clip-path',`url(#${scale?.dataset.yScaled==='true'&&el.matches('path.annual-line,path.vote-line,path.road-series,path[data-hom-line],.benchmark-series,.benchmark-band')?plotClip.id:id})`);
  for(const el of svg.querySelectorAll(marks)){const year=chartMarkYear(el),end=year===2026?partialEnd[el.dataset.addon||(el.dataset.deathsYear?'deaths':'')]:null;if(el.dataset.observationDate&&(day(el.dataset.observationDate)<rangeStart()||day(el.dataset.observationDate)>=rangeEnd())){el.remove();continue;}if(year&&(!rangeYearOverlaps(year)||(end&&rangeStart()>=day(end)))){(el.closest('.hist-year-stack')||el).remove();continue;}clipData(el.closest('.hist-year-stack')||el);}
  for(const el of svg.querySelectorAll('path:not(.hist-mark path):not(.hist-event-highlight path),line:not(.hist-value-annotation line),circle:not(.hist-mark circle):not(.hist-event-highlight circle),.hist-selected-period,.benchmark-band'))clipData(el);
  for(const el of svg.querySelectorAll('text[x]:not(.hist-mark text):not(.hist-value-annotation text):not(.lower-vote-bar text)')){const x=Number(el.getAttribute('x'));if(x<left-16||x>right+2)el.remove();}
 }
}
const partialEnd={migration:'2026-11-01',roads:'2026-11-01',homicide:'2026-08-17',growth:'2026-10-01',inflation:'2026-12-01',defense:'2026-10-01',unemployment:'2026-11-01',deaths:'2026-12-19'};
function selectChartGovernment(i){
 if(!inGovRange(i))return false;
 if(knFilter!==null&&kn[i]!==knFilter){knFilter=null;statSelection=null;}
 chooseGov(i);panTimeline(i);return true;
}
function selectGovernmentFromChart(e,mark){
 let dateBasis=mark.dataset.voteDate||mark.dataset.observationDate||null;
 const year=chartMarkYear(mark),coverageEnd=year===2026?partialEnd[mark.dataset.addon||(mark.dataset.deathsYear?'deaths':'')]:null; const svg=mark.ownerSVGElement;
 if(!dateBasis&&year){
  let ms=yr(year);
  if(e.type==='click'&&e.detail>0&&svg){const x=svg.createSVGPoint();x.x=e.clientX;x.y=e.clientY;const p=x.matrixTransform(svg.getScreenCTM().inverse());ms=Math.round(rangeStart()+((p.x-LM)/WW)*(rangeEnd()-rangeStart()));}
  const a=day(`${year}-01-01`),z=day(coverageEnd||`${year+1}-01-01`),lo=Math.max(a,rangeStart()),hi=Math.min(z,rangeEnd()+(hasGovRange()&&!D.g[rangeTo].e?86400000:0));
  if(hi<=lo)return null;ms=Math.min(hi-1,Math.max(lo,ms)); dateBasis=new Date(ms).toISOString().slice(0,10);
 }
 if(!dateBasis)return null;
 const vote=mark.hasAttribute('data-vote-index'),office=eventOffice(dateBasis),i=vote?+mark.dataset.voteIndex:D.g.findIndex(g=>g.n===office.number);
 if(i<0||!selectChartGovernment(i))return {dateBasis,number:null,year,coverageEnd};
 return {dateBasis,number:D.g[i].n,vote,year,coverageEnd};
}
function annotateRangePick(gov){
 if(!gov)return;const p=document.createElement('small');p.className='hist-chart-filter-note';
 p.textContent=gov.number?(en?`Selected: Government ${gov.number}, in office on ${date(gov.dateBasis)}. The figure keeps its published coverage.`:`נבחרה ממשלה ${gov.number}, שכיהנה ב־${date(gov.dateBasis)}. הנתון נשאר לפי תקופת הפרסום המקורית.`):(en?'No government selected within the current range for this date.':'לא נבחרה ממשלה בטווח הנוכחי לתאריך זה.');
 tip.append(p);if(!gov.year||gov.vote)return;
 const first=`${gov.year}-01-01`,last=gov.coverageEnd||`${gov.year+1}-01-01`,choices=D.g.map((g,i)=>[g,i]).filter(([g,i])=>inGovRange(i)&&g.s<last&&(!g.e||g.e>first));if(choices.length<2)return;
 const row=document.createElement('span');row.className='chart-other-govs';row.append(en?'Other governments in this period:':'ממשלות נוספות בתקופה זו:');
 for(const [g,i] of choices){if(g.n===gov.number)continue;const b=document.createElement('button');b.type='button';b.textContent=String(g.n);
  b.setAttribute('aria-label',en?`Select Government ${g.n}`:`בחירת ממשלה ${g.n}`);b.addEventListener('click',()=>{p.remove();row.remove();selectChartGovernment(i);annotateRangePick({year:gov.year,coverageEnd:gov.coverageEnd,number:g.n,dateBasis:g.s>first?g.s:first});tip.scrollIntoView({block:'nearest'});}); row.append(b);
 }
 tip.append(row);
}
function lowerChartClick(e){
 const topic=e.target.closest('[data-chart-group]');if(topic){
  const id=topic.dataset.chartGroup, keys=chartGroups[id];
  if(openChartGroups.has(id)){openChartGroups.delete(id);keys.forEach(k=>charts.delete(k));clearChartHover();if(keys.includes(tip.dataset.kind))setTip(null);}
  else{openChartGroups.add(id);keys.forEach(k=>charts.add(k));}
  draw();return;
 }

 if(e.target.closest('[data-clear-lower-charts]')){if(hasExtraChart()){for(const k of charts)enlargedCharts.delete(k);charts.clear();openChartGroups.clear();clearChartHover();if(tip.dataset.kind)setTip(null);draw();host.querySelector('[data-chart-group]')?.focus({preventScroll:true});}return;}
 const unit=e.target.closest('[data-count-unit]');if(unit){const {countUnit:mode,countKey:k}=unit.dataset,oldTop=unit.getBoundingClientRect().top;if(mode===(per100k(k)?'rate':'absolute'))return;countModes.set(k,mode);if(tip.dataset.kind===k)setTip(null);clearChartHover();draw();const next=host.querySelector(`[data-count-key="${k}"][data-count-unit="${mode}"]`);if(next){next.focus({preventScroll:true});const delta=next.getBoundingClientRect().top-oldTop;if(Math.abs(delta)>1)window.scrollBy(0,delta);}return;}
 const info=e.target.closest('[data-chart-info]');if(info){openChartInfo(info);return;}
 const mark=e.target.closest('[data-vote-index],[data-econ-key],[data-road-index],[data-annual-key],[data-addon],[data-hom-year]');
 const gov=mark&&!mark.hasAttribute('data-vote-index')?selectGovernmentFromChart(e,mark):null;
 if(showAddon(e)){annotateRangePick(gov);return;}
 if(mark?.hasAttribute('data-hom-year')){setEventExpanded(null);clearChartHover();tip.dataset.kind='homicide';setTip(chartLabels.homicide,mark.dataset.homYear,mark.dataset.chartTip,undefined);annotateRangePick(gov);return;}

 const pointRoad=e.target.closest('[data-road-index]');if(pointRoad){const [a,n]=roadRows[+pointRoad.dataset.roadIndex];setEventExpanded(null);clearChartHover();tip.dataset.kind='roads';setTip(chartLabels.roads,String(a),en?`${format.format(n)} people killed in crashes that year.${per100k('roads')?` ${countValue('roads',a,n)} ${countUnit.toLowerCase()}.`:''}`:`${format.format(n)} בני אדם נהרגו בתאונות דרכים באותה שנה.${per100k('roads')?` ${countValue('roads',a,n)} ${countUnit}.`:''}`,roadSources[roadSourceKey(a)]);annotateRangePick(gov);tip.scrollIntoView({block:'nearest'});return;}


 const enlarge=e.target.closest('[data-chart-enlarge]');
 if(enlarge){
  const k=enlarge.dataset.chartEnlarge,oldTop=enlarge.getBoundingClientRect().top;
  if(enlargedCharts.has(k))enlargedCharts.delete(k);else enlargedCharts.add(k);
  clearChartHover();draw();
  const next=root.querySelector(`[data-chart-enlarge="${k}"]`);
  if(next){next.focus({preventScroll:true});const delta=next.getBoundingClientRect().top-oldTop;if(Math.abs(delta)>1)window.scrollBy(0,delta);}
  return;
 }
 const focusButton=e.target.closest('[data-inflation-focus]');if(focusButton){inflationFocus=!inflationFocus;trackGovTimeline('gov_inflation_zoom',{zoom_view:inflationFocus?'1990_2025':'full_history'});if(tip.dataset.kind==='inflation')setTip(null);clearChartHover();draw();host.querySelector('[data-inflation-focus]')?.focus({preventScroll:true});return;}
 const toggle=e.target.closest('[data-lower-chart]');if(toggle){const k=toggle.dataset.lowerChart;if(charts.has(k))charts.delete(k);else charts.add(k);trackGovTimeline('gov_timeline_filter',{filter_kind:'lower_chart',filter_value:k,filter_state:charts.has(k)?'on':'off'});if(k===tip.dataset.kind&&!charts.has(k))setTip(null);draw();return;}
 const yrMark=e.target.closest('[data-annual-key]');if(yrMark){const k=yrMark.dataset.annualKey,[a,v]=annualData[k][+yrMark.dataset.annualIndex],note=annualNote(k,a);setEventExpanded(null);clearChartHover();tip.dataset.kind=k;setTip(chartLabels[k],String(a),annualText(k,v)+(k==='unemployment'?benchmarkPointText(a,k):'')+(note?' · '+note:'')+(k==='deficit'?(en?' of GDP':' מהתוצר'):''),annualSources[k],k==='deficit'?deficitNotes:k==='unemployment'&&oecdLabor.has(a)?benchmarkSources.labor:null);annotateRangePick(gov);tip.scrollIntoView({block:'nearest'});return;}
 const econ=e.target.closest('[data-econ-key]');if(econ){const k=econ.dataset.econKey,row=econConfig[k].rows[+econ.dataset.econIndex];setEventExpanded(null);clearChartHover();tip.dataset.kind=k;setTip(econConfig[k].title,String(row[0]),econBody(k,row),...econSources(k,row[0]));annotateRangePick(gov);tip.scrollIntoView({block:'nearest'});return;}
 const target=e.target.closest('[data-vote-index]');if(!target)return;const i=+target.dataset.voteIndex, row=voteRows[i],g=D.g[i];if(knFilter!==null&&kn[i]!==knFilter){knFilter=null;statSelection=null;}chooseGov(i);trackGovTimeline('gov_timeline_select',{government_number:g.n,control:'investiture_chart'});setEventExpanded(null);clearChartHover();tip.dataset.kind='vote';
 const details=voteOpinionDetails(row);
 setTip(`${chartLabels.vote} · ${en?'Government':'ממשלה'} ${g.n}`,date(row[3]),details,row[4]);tip.scrollIntoView({block:'nearest'});
}
function lowerChartKey(e){if(['Enter',' '].includes(e.key)&&e.target.closest('[data-vote-index],[data-econ-key],[data-road-index],[data-annual-key],[data-addon],[data-hom-year]')){e.preventDefault();lowerChartClick(e);}}

function selectPoint(e){
 const el=e.target.closest('[data-event],[data-point]');if(!el)return;host.querySelectorAll('.is-active').forEach(x=>x.classList.remove('is-active'));el.closest('.hist-year-stack')?.classList.add('is-active');
 if(el.hasAttribute('data-event')){
  const id=+el.dataset.event,a=data.events[id],office=eventOffice(a.d),index=D.g.findIndex(g=>g.n===office.number);
  const fromList=eventList.contains(el),hadFocus=document.activeElement===el;
  const changeGov=index>=0&&index!==selG;
  clearChartHover();
  mutedEventHover=el.matches('.hist-mark')?el:null;
  if(openEvent===id&&!changeGov){setEventExpanded(null);setTip(null);return;}
  if(index>=0&&knFilter!==null&&kn[index]!==knFilter){knFilter=null;statSelection=null;}
  if(changeGov){chooseGov(index);panTimeline(index);}
  tip.dataset.kind='event';
  setEventExpanded(id);
  const cabinet=index>=0?(en?`Government ${office.number}`:`ממשלה ${office.number}`):(en?'Provisional government':'הממשלה הזמנית');
  setTip(a.t,`${date(a.d)} · ${data.cats[a.c]} · ${cabinet}`,a.note,a.u,a.extra);
  if(fromList&&!activeCats.has(a.c)){
   activeCats.add(a.c);const toggle=root.querySelector(`.hist-cat-toggle[data-cat="${a.c}"]`);
   toggle.classList.add('on');toggle.setAttribute('aria-pressed','true');draw();
  }
  if(fromList||changeGov)revealListSelection(id);
  if(!fromList)tip.scrollIntoView({block:'nearest'});
  if(hadFocus&&!el.isConnected)host.querySelector(`.hist-mark[data-event="${id}"]`)?.focus({preventScroll:true});
 }
 else {const gov=selectGovernmentFromChart(e,el);tip.dataset.kind='deaths';setEventExpanded(null);const [a,c]=data.civilian[+el.dataset.point];const m=data.memorial.find(([year])=>year===a)?.[1];setTip('Deaths by year',String(a),`Civilians: ${format.format(c)} · security-force deaths: ${format.format(m)} (includes non-operational deaths)${a===2026?' · 2026 partial (Yizkor, year to date as of December 18, 2026)':''}`,data.btl,`${data.memorialSource}?death_date=${a}&death_date_to=${a}`);const body=tip.querySelector('p');if(body){body.replaceChildren();for(const [k,name,n] of [['civilian','civilian deaths',c],['memorial','security-force deaths',m]]){const item=document.createElement('span'),sw=document.createElement('i');item.className=`death-tip-item ${k}`;item.append(sw,`${name}: ${countLabel('deaths',a,n)}${k==='memorial'?' (includes non-operational deaths)':''}${k==='memorial'&&a===2026?' · partial coverage':''}`);body.append(item);}if(a===2023)body.append("All of 2023, not October 7 alone.");if(a===2026)body.append('2026 partial (Yizkor, year to date as of December 18, 2026)');}const links=tip.querySelectorAll('a:not(.death-idf-context a)');if(links.length===2){links[0].textContent='Source: National Insurance';links[1].textContent='Source: Ministry of Defense (Yizkor)';}annotateRangePick(gov);}

}
root.addEventListener('click',lowerChartClick);root.addEventListener('keydown',lowerChartKey);
root.addEventListener('click',selectPoint);root.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('svg [data-event], svg [data-point]')){e.preventDefault();selectPoint(e)}});
document.addEventListener('gov-range-change',()=>{setEventExpanded(null);setTip(null);clearChartHover();shownListTerm=null;renderList();draw();syncListTerm(true);});
eventsToggle.addEventListener('click',()=>{
 const opening=!expanded(eventsToggle);eventsToggle.setAttribute('aria-expanded',String(opening));
 eventLegend.hidden=eventTools.hidden=eventExpandSlot.hidden=!opening;
 if(!opening){if(tip.dataset.kind==='event')setTip(null);clearChartHover();}
 draw();if(opening)syncListTerm(true);
});
initChartControls();
document.addEventListener('gov-period-change',()=>{if(+host.querySelector('.hist-svg')?.getAttribute('width')!==historyChartUnits())draw();else syncPeriod();syncListTerm();});renderList();syncListTerm();draw();panTimeline(selG);let lastWidth=sharedTimeline.clientWidth;
new ResizeObserver(()=>{if(sharedTimeline.clientWidth===lastWidth)return;lastWidth=sharedTimeline.clientWidth;draw()}).observe(sharedTimeline);
sharedPortrait.addEventListener('change',()=>{draw();panTimeline(selG)});
})();
