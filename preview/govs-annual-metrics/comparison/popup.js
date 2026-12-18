(()=>{
 'use strict';
 const base=new URL('.',document.currentScript.src), en=document.documentElement.lang==='en', t=(h,e)=>en?e:h, lang=t('he','en');
 let opener=null, payload=null, loading=null, mode="auto", request=0;
 const dialog=document.createElement('dialog');
 dialog.id='term-comparison-popup';dialog.setAttribute('aria-label',t('השוואת ממשלות','Compare governments'));
 const ui=document.createElement('div');ui.dir=t('rtl','ltr');dialog.append(ui);
 const shadow=ui.attachShadow({mode:'open'});
 for(const path of ['../../govs-outcomes-example/styles.css?v=first365-pills-ltr-1','comparison.css?v=one-click-20261218','popup.css?v=20261218c']){
  const link=document.createElement('link');link.rel='stylesheet';link.href=new URL(path,base);shadow.append(link);
 }
 const panel=document.createElement('section');panel.className='panel';panel.innerHTML=`<header class="bar"><h2>${t('השוואת ממשלות','Compare governments')}</h2><button type="button" autofocus>${t('סגירה','Close')}</button></header><div class="pickers" role="group" aria-label="${t('בחירת ממשלות להשוואה','Choose governments to compare')}"><label>${t('ממשלה א׳','Government A')}<select data-pick="a"></select></label><label>${t('ממשלה ב׳','Government B')}<select data-pick="b"></select></label></div><div class="quick" role="group" aria-label="${t('השוואות זמינות בפריוויו','Available preview comparisons')}"><button type="button" data-pair="34-35">${t('34 מול 35','34 vs 35')}</button><button type="button" data-pair="37-38">${t('37 מול 38','37 vs 38')}</button></div><div class="view-switch" hidden role="group" aria-label="${t('בסיס ההשוואה','Comparison window')}"><button type="button" data-view="matched">${t('שנה ראשונה','First year')}</button><button type="button" data-view="completed">${t('כהונות שהסתיימו','Completed terms')}</button></div><p class="window" role="status"></p><div class="result"></div>`;shadow.append(panel);document.body.append(dialog);
 const close=panel.querySelector('.bar button'), picks=[...panel.querySelectorAll('select')], status=panel.querySelector('.window'), result=panel.querySelector('.result');
 const [a,b]=picks, views=panel.querySelector('.view-switch');
 const choices=()=>{
  const opts=[...document.querySelectorAll('#gov-range-from option,#gov-range-to option')].map(o=>Number(o.textContent)).filter(v=>Number.isInteger(v)&&v>=1&&v<=38);
  return opts.includes(34)&&opts.includes(38)?[...new Set(opts)].sort((x,y)=>x-y):[34,35,37,38];
 };
 function populate(){const old=[a.value,b.value];picks.forEach((s,i)=>{s.replaceChildren(...choices().map(n=>new Option(`${t('ממשלה','Government')} ${n}`,n)));s.value=old[i]||[37,38][i];});}
 function addPortraits(){
  for(const th of result.querySelectorAll('thead th[data-gov]')){
   const g=D.g.find(item=>item.n===Number(th.dataset.gov)), id=g?.pm[0], ph=D.p[id];if(!ph?.[2])continue;
   const name=en?(EN_NAMES[id]||''):ph[0]; if(!name)continue;
   const figure=document.createElement('span');figure.className='compare-pm';figure.style.setProperty('--pm-ring',B2[g.b]||'var(--line)');
   const img=document.createElement('img');img.src=`/govs-timeline/pm-grid/${ph[2]}.webp`;img.alt='';img.width=48;img.height=48;
   const label=document.createElement('small');label.textContent=name;figure.title=`${name} · ${B2N[g.b]}`;
   img.addEventListener('error',()=>{img.remove();},{once:true});figure.append(img,label);th.querySelector('b').after(figure);
  }
 }
 function show(){
  const key=[+a.value,+b.value].sort((x,y)=>x-y).join('-');
  picks.forEach((s,i)=>{for(const option of s.options)option.disabled=option.value===picks[1-i].value;});
  for(const btn of panel.querySelectorAll('[data-pair]'))btn.setAttribute('aria-pressed',String(btn.dataset.pair===key));
  const version=++request, ids=key.split('-').map(Number), gs=ids.map(n=>D.g.find(g=>g.n===n)), completed=gs.length===2&&gs.every(g=>g?.e)&&ids[0]!==ids[1];
  const preset=key==='34-35'||key==='37-38', drivenByCompleted=completed&&(!preset||mode==='completed');
  views.hidden=!(preset&&completed);
  for(const btn of views.querySelectorAll('[data-view]'))btn.setAttribute('aria-pressed',String(btn.dataset.view===(drivenByCompleted?'completed':'matched')));
  if(drivenByCompleted){
   status.textContent=t('כהונות שהסתיימו · תקופות מלאות בתוך כל כהונה','Completed terms · full data periods inside each term');
   result.innerHTML=`<p class="empty">${t('טוען נתוני כהונה…','Loading term data…')}</p>`;
   globalThis.govCompletedComparison.load().then(data=>{if(request!==version)return; result.innerHTML=globalThis.govCompletedComparison.render(gs,data);addPortraits();}).catch(err=>{if(request!==version)return;console.error(err);result.innerHTML=`<p class="empty">${t('נתוני הכהונה לא נטענו. בחרו ממשלה מחדש כדי לנסות שוב.','Term data did not load. Choose a government again to retry.')}</p>`;});return;
  }
  status.textContent=key==='34-35'?t('365 הימים הראשונים מההשבעה · עם מדדי ייחוס בין־לאומיים','First 365 days from swearing-in · with international benchmarks'):key==='37-38'?t('שנה ראשונה של ממשלה 37 · השוואה בין הממשלות לשבוע הראשון','Government 37 first year · first-week comparison of both governments'):t('אין השוואת כהונה מלאה לממשלה מכהנת','No completed-term comparison for a sitting government');
  if(!preset){result.innerHTML=`<p class="empty">${t('להשוואת כהונות בחרו שתי ממשלות שסיימו כהונה (1–37). להשוואה עם ממשלה 38, השתמשו בצמד 37 ו־38 לשבוע הראשון.','Choose any two completed governments (1–37) for a term comparison. For Government 38, use the 37 vs 38 first-week preset.')}</p>`;return;}
  if(payload){
   result.innerHTML=payload[key];addPortraits();
   if(key==='37-38'){
    const heading=result.querySelector('.compare+.block-heading');const jump=document.createElement('button');jump.type='button';jump.className='weekly-jump';
    jump.textContent=t('תאונות דרכים בשבוע הראשון: 4 מול 3 ↓','First-week road deaths: 4 vs 3 ↓');
    heading.tabIndex=-1;jump.addEventListener('click',()=>{heading.focus({preventScroll:true});heading.scrollIntoView({block:'start'});});result.prepend(jump);
   }
   return;
  }
  result.innerHTML=`<p class="empty">${t('טוען נתוני השוואה…','Loading comparison data…')}</p>`;
  if(!loading)loading=fetch(new URL('popup-data.json?v=20261218c',base)).then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{payload=data[lang];show();}).catch(()=>{loading=null;const fallback=document.createElement('a');fallback.href=new URL(key==='37-38'?(en?'en/':'./'):(en?'../../govs-outcomes-example/en/':'../../govs-outcomes-example/'),base);fallback.textContent=t('טבלת ההשוואה לא נטענה. לפתיחת הגרסה הנפרדת','The comparison did not load. Open the standalone table');const active=[+a.value,+b.value].sort((x,y)=>x-y).join('-');if(active!==key){show();return;}if(active===key){const message=document.createElement('p');message.className='empty';message.append(fallback);result.replaceChildren(message);}});
 }
 close.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{if(opener?.isConnected)opener.focus({preventScroll:true});});
 for(const sel of picks)sel.addEventListener('change',()=>{mode='auto';show();});
 for(const btn of views.querySelectorAll('[data-view]'))btn.addEventListener('click',()=>{mode=btn.dataset.view;show();});
 result.addEventListener('click',e=>{const btn=e.target.closest('[data-term-jump]');if(!btn)return;const block=result.querySelector(`#term-block-${btn.dataset.termJump}`);block?.focus({preventScroll:true});block?.scrollIntoView({block:'start'});});
 for(const btn of panel.querySelectorAll('[data-pair]'))btn.addEventListener('click',()=>{[a.value,b.value]=btn.dataset.pair.split('-');mode='auto';show();});
 document.addEventListener('click',e=>{const button=e.target.closest('.term-compare-entry');if(!button||dialog.open)return;opener=button;populate();show();dialog.showModal();dialog.scrollTop=0;});
})();
