(()=>{
 'use strict';
 const en=document.documentElement.lang==='en',t=(h,e)=>en?e:h;
 const fmt=(n,d=2)=>new Intl.NumberFormat(en?'en-GB':'he-IL',{minimumFractionDigits:d,maximumFractionDigits:d}).format(n).replaceAll('-','−');
 const signed=(n,d=2)=>`${n>=.5*10**(-d)?'+':''}${fmt(Math.abs(n)<.5*10**(-d)?0:n,d)}`;
 const nval=(n,d=2)=>`<bdi dir="ltr">${signed(n,d)}</bdi>`;
 const observed=(n,d=2)=>`<bdi dir="ltr">${fmt(n,d)}</bdi>`;
 const arrow=n=>Math.abs(n)<.005?'→':n>0?'↑':'↓';
 const entries=[
  ['growth',t('קצב צמיחה ריאלית','Real GDP growth rate')],['unemployment',t('אבטלה','Unemployment')],['cpi',t('מחירים לצרכן','Consumer prices')],
  ['civil',t('חללים אזרחיים בכהונה','Civilian deaths in term')],['homicide',t('נרצחים בפלילים','Criminal homicide victims')],['net',t('נטו שבים פחות יוצאים','Net returnees less departures')]
 ];
 const unitPP=t('נק׳ אחוז','pp'),noWindow=t('אין כיסוי מתאים','No matching data'),termAverage=t('ממוצע ממשלות','Government average');
 const unit=(per)=>per===1000?t('ל־<bdi dir="ltr">1k</bdi> לשנה','per 1k/year'):t('ל־<bdi dir="ltr">100k</bdi> לשנה','per 100k/year');
 const longUnit=(per)=>per===1000?t('ל־1,000 תושבים לשנה','per 1,000 residents/year'):t('ל־100 אלף תושבים לשנה','per 100,000 residents/year');
 const partial=(value)=>value?`<span class="gov-chip-partial" aria-label="${t('כיסוי חלקי. פרטים בכפתור המידע','Partial coverage. See the information button for details')}">*</span>`:'';
 const isAnnualPartial=g=>!(g.s.endsWith('-01-01')&&g.e?.endsWith('-01-01'));
 const readableTone=(delta,dir)=>!dir||Math.abs(delta)<.005?'neutral':delta*dir>0?'better':'worse';
 const badge=(gap,tone,measure)=>{
  const meaning=tone==='neutral'?'':gap>0?t('מעל הייחוס','Above reference'):t('מתחת לייחוס','Below reference');
  return `<span class="gov-gap-badge" data-gap-kind="${tone}"${meaning?` title="${meaning}"`:''}><span>${t('פער','Gap')}</span> <bdi dir="ltr">${signed(gap)}</bdi>${measure?` <small>${measure}</small>`:''}${meaning?`<span class="gov-chip-sr">${meaning}</span>`:''}</span>`;
 };
 const referencePair=(label,value,gap,tone,measure='')=>`<span class="gov-benchmark-pair"><span class="gov-benchmark-reading">${label}: ${value}</span>${badge(gap,tone,measure)}</span>`;
 const rateComparison=(v,dir)=>{
  if(!v.ref)return '';
  const gap=v.rate-v.ref.avg;
  return referencePair(termAverage,observed(v.ref.avg),gap,readableTone(gap,dir));
 };
 const missingValue=`<span aria-hidden="true">–</span><span class="gov-chip-sr">${noWindow}</span>`;
 const chartDest={growth:['growth',t('צמיחת תמ״ג לנפש','GDP growth per person')],unemployment:['unemployment',t('אבטלה','Unemployment')],cpi:['inflation',t('אינפלציה','Inflation')],civil:['deaths',t('חללים והרוגי איבה','Security-force and civilian deaths')],homicide:['homicide',t('רצח','Homicide')],net:['migration',t('עלייה, חזרה ויציאה','Aliyah, return and emigration')]};
 const syncChartCards=(root=document)=>{
  for(const card of root.querySelectorAll('[data-roster-chart]')){
   const open=Boolean(globalThis.isGovMetricChartOpen?.(card.dataset.rosterChart));
   card.toggleAttribute('data-chart-open',open);
   card.setAttribute('aria-pressed',String(open));
  }
 };
 document.addEventListener('gov-metric-charts-change',()=>syncChartCards());
 const chip=(id,label,value,ref='')=>{
  const [chart,chartLabel]=chartDest[id];
  return `<button type="button" class="gov-header-chip" data-header-metric="${id}" data-roster-chart="${chart}" aria-controls="hist-metrics-charts" aria-pressed="false" title="${t('הצגה או הסתרה: ','Show or hide: ')}${chartLabel}"><span class="gov-chip-label">${label}</span><strong>${value}</strong>${ref?`<span class="gov-chip-reference">${ref}</span>`:''}<span class="gov-chip-sr"> ${t('גרף: ','Chart: ')}${chartLabel}</span></button>`;
 };
 function refDetail(v,per){
  return v.ref?`<br>${termAverage}: ${observed(v.ref.avg)} ${longUnit(per)} · ${v.ref.members.length} ${t('ממשלות','governments')} (${v.ref.members.join(', ')})`:'';
 }
 function openInfo(g,button,rows){
  const d=document.getElementById('gov-header-info-dialog')??Object.assign(document.createElement('dialog'),{id:'gov-header-info-dialog',className:'gov-summary gov-header-info-dialog'});
  if(!d.isConnected){d.setAttribute('aria-labelledby','gov-header-info-heading');d.setAttribute('dir',en?'ltr':'rtl');document.body.append(d);}
  if(d.open)return;
  d.innerHTML=`<header class="gov-summary-bar"><h2 id="gov-header-info-heading">${t(`נתוני הכהונה · ממשלה ${g.n}`,`Term figures · Government ${g.n}`)}</h2><form method="dialog"><button class="gov-summary-close" autofocus>${t('סגירה','Close')}</button></form></header><div class="gov-summary-body"><p>${t('* הנתון אינו מכסה את כל הכהונה. פער = השינוי בישראל פחות השינוי בייחוס, או השיעור לנפש פחות ממוצע הממשלות. הפער מחושב לפני עיגול.','* The figure does not cover the full term. Gap = Israel’s change minus the reference change, or the per-capita rate minus the government average. Gaps are calculated before rounding.')}</p><dl>${rows.map(([label,text])=>`<div><dt>${label}</dt><dd>${text}</dd></div>`).join('')}</dl><p>${t('ממוצע הממשלות נותן משקל שווה לכל ממשלה עם שנים קלנדריות מלאות ונתונים תואמים. שיעור שנתי לנפש מחושב מהספירה בחלון חלקי סך שנות־האדם באותו חלון. במדדי הפגיעה, שיעור גבוה מהייחוס מסומן באדום; במאזן השבים פחות היוצאים, מאזן נמוך מהייחוס מסומן באדום. הצבע מתאר את הפער שנמדד, לא את השפעת הממשלה.','The average gives equal weight to each completed government with full calendar years on a comparable series. Annual rates divide observed counts by person-years in those same years. For deaths and homicide, a higher rate than the reference is red. For net returnees less departures, a lower balance than the reference is red. The colors describe observed gaps; they do not measure a government’s effect.')}</p></div>`;
  d.addEventListener('close',()=>button.focus({preventScroll:true}),{once:true});d.showModal();
 }
 function draw(g,target,data){
  const rows=[];
  const [civilCount,civilPartial]=D.headerStats[g.n].civilian;
  const rateLine=v=>`<span class="gov-chip-rate">${observed(v.rate)} ${unit(100000)}</span>`;
  target.innerHTML=entries.map(([id,label])=>{
   if(id==='civil'){
    const v=data.civil;
    const coverage=t('חללי פעולות איבה לפי תאריך פטירה. הספירה אינה מייחסת את מקרי המוות לממשלה.','Deaths from hostile acts by date of death. This count does not attribute deaths to the government.');
    rows.push([label,`${coverage}${v?`<br>${v.period} · ${observed(v.rate)} ${longUnit(100000)}. ${t('השיעור אינו בהכרח על אותה תקופה כמו הספירה בכותרת.','The rate may cover a different window than the headline count.')}${refDetail(v,100000)}`:`<br>${noWindow}`}`]);
    return chip(id,label,civilCount===null?missingValue:observed(civilCount,0)+partial(civilPartial),v?rateLine(v)+partial(v.used<v.expected||isAnnualPartial(g))+rateComparison(v,-1):'');
   }
   if(id==='homicide'){
    const v=data.homicide;
    if(!v)return '';
    rows.push([label,`${v.period} · ${observed(v.rate)} ${longUnit(100000)}. ${t('ספירת קורבנות משטרה, לא תיקי חקירה.','Police victim counts, not investigation files.')}${refDetail(v,100000)}`]);
    return chip(id,label,observed(v.total,0)+partial(v.used<v.expected||isAnnualPartial(g)),rateLine(v)+rateComparison(v,-1));
   }
   const v=data.metrics[id];
   if(id==='net'&&data.net){
    const m=data.net, method=m.series==='modern'?t('לפי שנת קביעה','by determination year'):t('לפי שנת מעבר','by crossing year');
    rows.push([label,`<bdi dir="ltr">${m.period}</bdi> · ${method}. ${fmt(m.returned,0)} ${t('שבים פחות','returnees less')} ${fmt(m.depart,0)} ${t('יוצאים. ללא עלייה.','departures. Excludes aliyah.')}<br>${t('השיעור','Rate')}: ${nval(m.rate)} ${longUnit(1000)}; ${fmt(m.exposure,0)} ${t('שנות־אדם','person-years')}.${refDetail(m,1000)}`]);
    return chip(id,label,nval(m.total,0)+partial(m.used<m.expected||isAnnualPartial(g)),`${nval(m.rate)} ${unit(1000)}${rateComparison(m,1)}`);
   }
   if(!v){rows.push([label,noWindow]);return chip(id,label,missingValue);}
   const tone=(id==='growth'||id==='unemployment')?globalThis.govCompletedComparison.changeKind(id,v.v):'neutral';
   const meaning=globalThis.govCompletedComparison.changeMeaning(tone), value=`<span class="gov-chip-reading" dir="ltr"><span class="gov-chip-arrow" data-trend="${tone}" aria-hidden="true">${arrow(v.v)}</span><bdi>${signed(v.v)}${v.ratio?'%':''}</bdi>${v.ratio?'':`<small dir="auto">${unitPP}</small>`}</span>${partial(!v.complete)}${meaning?`<span class="gov-chip-sr">${meaning}</span>`:''}`;
   const benchmarkTone=v.ref?readableTone(v.ref[3],id==='growth'?1:id==='unemployment'?-1:id==='cpi'&&Math.min(v.v,v.ref[2])>0?-1:0):'neutral';
   const frequency=v.step===3?t('רבעונים','quarters'):v.step===1?t('חודשים','months'):t('שנים','years');
   const area=id==='growth'?t('שינוי בקצב השנתי בין שתי קריאות רבעוניות','Change in the YoY rate between quarterly readings'):id==='cpi'?t('שינוי מצטבר, לא ממוצע אינפלציה שנתית','Cumulative change, not mean annual inflation'):'';
   const growthSource=id==='growth'&&v.ref?`<br><bdi dir="ltr">${fmt(v.ref[0],2)}% → ${fmt(v.ref[1],2)}%</bdi> · <a href="https://fred.stlouisfed.org/data/USAGDPRQPSMEI" target="_blank" rel="noopener noreferrer">OECD / FRED</a>${v.used.at(-1)==='2026-07-01'?` · ${t('נתון רבעון 3 2026 לפי עדכון 16.11.2026','Q3 2026 reading from the November 16, 2026 release')}`:''}`:'';
   rows.push([label,`${v.period}${!v.complete?` · <bdi dir="ltr">${v.used.length}/${v.expected}</bdi> ${frequency}`:''}${area?`<br>${area}`:''}<br>${v.ref?`${v.region}: ${v.ratio?`<bdi dir="ltr">${signed(v.ref[2])}%</bdi>`:`${nval(v.ref[2])} ${unitPP}`}`:t('ללא ייחוס תואם','No matching benchmark')}${growthSource}`]);
   return chip(id,label,value,v.ref?referencePair(v.region,v.ratio?`<bdi dir="ltr">${signed(v.ref[2])}%</bdi>`:`${nval(v.ref[2])} <span>${unitPP}</span>`,v.ref[3],benchmarkTone,unitPP):'');
  }).join('');
  syncChartCards(target);
  target.onclick=e=>{const chip=e.target.closest('[data-roster-chart]');if(chip)globalThis.toggleGovMetricChart?.(chip.dataset.rosterChart);};
  target.setAttribute('aria-busy','false');
  const root=target.parentElement;
  const info=root.querySelector('[data-header-info]');if(info){info.hidden=false;info.onclick=()=>openInfo(g,info,rows);}
 }
 globalThis.renderRosterMetricHeader=(g,root)=>{
  const target=root.querySelector('.gov-header-chips');if(!target)return;
  const api=globalThis.govCompletedComparison;
  if(!g.e||g.prov){draw(g,target,{metrics:{},net:null,civil:null,homicide:null});return;}
  api.load().then(data=>{if(target.isConnected)draw(g,target,api.headerData(g,data));}).catch(()=>{
   if(!target.isConnected)return;
   target.textContent=t('מדדי הכהונה לא נטענו. בחרו מחדש את הממשלה לניסיון נוסף.','Term metrics did not load. Select the government again to retry.');target.setAttribute('aria-busy','false');
  });
 };
 const cardHeader=document.getElementById('info');
 function stepGovernment(step){
  const next=rosterNavTarget(step);
  if(next<0)return;
  statSelection=null;clearStackTip();hideTip();
  chooseGov(next);panTimeline(next);
  trackGovTimeline('gov_timeline_select',{government_number:D.g[next].n,control:'card_arrows'});
  (cardHeader.querySelector(`[data-roster-step="${step}"]:not(:disabled)`)??cardHeader.querySelector('.gov-identity-nav'))?.focus({preventScroll:true});
 }
 cardHeader.addEventListener('click',e=>{const button=e.target.closest('[data-roster-step]');if(button)stepGovernment(+button.dataset.rosterStep);});
 cardHeader.addEventListener('keydown',e=>{if(e.target.closest('.gov-identity-nav')&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();stepGovernment(e.key==='ArrowLeft'?-1:1);}});
 if(typeof selG==='number'&&D.g[selG])globalThis.renderRosterMetricHeader(D.g[selG],cardHeader);
})();
