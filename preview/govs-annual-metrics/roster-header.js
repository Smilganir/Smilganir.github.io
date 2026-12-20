(()=>{
 'use strict';
 const en=document.documentElement.lang==='en',t=(h,e)=>en?e:h;
 const fmt=(n,d=2)=>new Intl.NumberFormat(en?'en-GB':'he-IL',{minimumFractionDigits:d,maximumFractionDigits:d}).format(n).replaceAll('-','−');
 const signed=(n,d=2)=>`${n>=.5*10**(-d)?'+':''}${fmt(Math.abs(n)<.5*10**(-d)?0:n,d)}`;
 const nval=(n,d=2)=>`<bdi dir="ltr">${signed(n,d)}</bdi>`;
 const arrow=n=>Math.abs(n)<.005?'→':n>0?'↑':'↓';
 const entries=[
  ['growth',t('קצב צמיחה ריאלית','Real GDP growth rate')],['unemployment',t('אבטלה','Unemployment')],['cpi',t('מחירים לצרכן','Consumer prices')],
  ['housing',t('מחירי דיור ריאליים','Real house prices')],['debt',t('חוב ממשלתי / תוצר','Gov. debt / GDP')],['net',t('נטו שבים פחות יוצאים','Net returnees less departures')]
 ];
 const unitPP=t('נק׳ אחוז','pp'),noWindow=t('אין כיסוי מתאים','No matching data');
 const chip=(id,label,value,bench,coverage='',hint='')=>`<div class="gov-header-chip" data-header-metric="${id}"${hint?` title="${safe(hint)}"`:''}><span class="gov-chip-label">${label}</span><strong>${value}</strong><small class="gov-chip-reference">${bench}</small>${coverage?`<small class="gov-chip-period">${coverage}</small>`:''}</div>`;
  const shortPeriod=v=>{
  const native=d=>v.step===12?d.slice(0,4):v.step===3?`Q${1+Math.floor((+d.slice(5,7)-1)/3)} ${d.slice(0,4)}`:`${d.slice(5,7)}/${d.slice(0,4)}`;
  const first=native(v.used[0]),last=native(v.used.at(-1));
  return `<bdi dir="ltr">${first}${first===last?'':`–${last}`}</bdi>`;
 };
 function rateText(n,per){const amount=per===1000?nval(n):`<bdi dir="ltr">${fmt(n)}</bdi>`;return `${amount} ${per===1000?t('ל־1,000 תושבים לשנה','per 1,000 residents/year'):t('ל־100 אלף תושבים לשנה','per 100,000 residents/year')}`;}
 function draw(g,target,data){
  target.innerHTML=entries.map(([id,label])=>{
   const v=data.metrics[id];
   if(id==='net'&&data.net){
    const m=data.net, method=m.series==='modern'?t('לפי שנת קביעה','by determination year'):t('לפי שנת מעבר','by crossing year');
    return chip(id,label,nval(m.total,0),rateText(m.rate,1000),`<bdi dir="ltr">${m.period}</bdi> · ${method}`,t(`${fmt(m.returned,0)} שבים פחות ${fmt(m.depart,0)} יוצאים. מתוך ${fmt(m.exposure,0)} שנות־אדם. ללא עלייה.`,` ${fmt(m.returned,0)} returning Israelis less ${fmt(m.depart,0)} departing. ${fmt(m.exposure,0)} person-years. Excludes aliyah.`).trim());
   }
   if(!v)return chip(id,label,'<span aria-hidden="true">–</span>',noWindow);
   const tone=(id==='growth'||id==='unemployment')?globalThis.govCompletedComparison.changeKind(id,v.v):'neutral';
   const meaning=globalThis.govCompletedComparison.changeMeaning(tone);
   const value=`<span class="gov-chip-reading" dir="ltr"><span class="gov-chip-arrow" data-trend="${tone}" aria-hidden="true">${arrow(v.v)}</span><bdi>${signed(v.v)}${v.ratio?'%':''}</bdi>${v.ratio?'':`<small dir="auto">${unitPP}</small>`}</span>${meaning?`<span class="gov-chip-sr">${meaning}</span>`:''}`;
   const ref=v.ref?`${v.region}: ${v.ratio?`<bdi dir="ltr">${signed(v.ref[2])}%</bdi>`:`${nval(v.ref[2])} ${unitPP}`}<br>${t('פער','Gap')}: ${nval(v.ref[3])} ${unitPP}`:t('ללא ייחוס','No benchmark');
   const area=id==='growth'?t('שינוי בקצב השנתי בין שתי קריאות רבעוניות','Change in the YoY rate between quarterly readings'):id==='cpi'?t('שינוי מצטבר, לא ממוצע אינפלציה שנתית','Cumulative change, not mean annual inflation'):'';
   const unit=v.step===3?t('רבעונים','quarters'):v.step===1?t('חודשים','months'):t('שנים','years');
   return chip(id,label,value,ref,`${shortPeriod(v)}${!v.complete?` · <bdi dir="ltr">${v.used.length}/${v.expected}</bdi> ${unit}`:''}`,[area,v.period].filter(Boolean).join(' · '));
  }).join('');
  target.setAttribute('aria-busy','false');
  const rate=target.parentElement.querySelector('[data-header-civil-rate]');
  if(rate){
   const v=data.civil;
   rate.innerHTML=v?`${rateText(v.v,100000)} · ${v.period}`:t('אין שיעור לנפש בכיסוי מתאים','No comparable per-capita rate');
   if(v)rate.title=t('השיעור מחושב בחלון המצוין, לא בהכרח על אותה תקופה כמו הספירה לעיל.','This rate covers the shown window, which may differ from the headline count.');
  }
 }
 globalThis.renderRosterMetricHeader=(g,root)=>{
  const target=root.querySelector('.gov-header-chips');if(!target)return;
  const api=globalThis.govCompletedComparison;
  if(!g.e){draw(g,target,{metrics:{},net:null,civil:null});return;}
  api.load().then(data=>{if(target.isConnected)draw(g,target,api.headerData(g,data));}).catch(()=>{
   if(!target.isConnected)return;
   target.textContent=t('מדדי הכהונה לא נטענו. בחרו מחדש את הממשלה לניסיון נוסף.','Term metrics did not load. Select the government again to retry.');target.setAttribute('aria-busy','false');
  });
 };
 if(typeof selG==='number'&&D.g[selG])globalThis.renderRosterMetricHeader(D.g[selG],document.getElementById('info'));
})();
