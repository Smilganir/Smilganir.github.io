(()=>{
 'use strict';
 const base=new URL('.',document.currentScript.src), en=document.documentElement.lang==='en', t=(h,e)=>en?e:h, lang=t('he','en');
 const defaultPair=[36,37], presetPairs=[[36,37],[34,35],[37,38]], presetKeys=new Set(presetPairs.map(pair=>pair.join('-')));
 const govByNumber=n=>D.g.find(g=>g.n===n);
 const pmName=id=>en?(EN_NAMES[id]||''):(D.p[id]?.[0]||'');
 const shortNames={965:t('נתניהו','Netanyahu'),23511:t('בנט','Bennett'),30836:t('איזנקוט','Eisenkot')};
 let opener=null, payload=null, loading=null, mode="auto", request=0;
 const dialog=document.createElement('dialog');
 dialog.id='term-comparison-popup';dialog.setAttribute('aria-label',t('השוואת ממשלות','Compare governments'));
 const ui=document.createElement('div');ui.dir=t('rtl','ltr');dialog.append(ui);
 const shadow=ui.attachShadow({mode:'open'});
 for(const path of ['../../govs-outcomes-example/styles.css?v=first365-pills-ltr-1','comparison.css?v=one-click-20261218','popup.css?v=investiture-scatter-preview-20261219']){
  const link=document.createElement('link');link.rel='stylesheet';link.href=new URL(path,base);shadow.append(link);
 }
 const panel=document.createElement('section');panel.className='panel';panel.innerHTML=`<div class="compare-top"><header class="bar"><h2>${t('השוואת ממשלות','Compare governments')}</h2><button type="button" autofocus>${t('סגירה','Close')}</button></header><div class="pickers" role="group" aria-label="${t('בחירת ממשלות להשוואה','Choose governments to compare')}"><div class="picker-field"><span id="gov-picker-label-0">${t('ממשלה מוקדמת','Earlier government')}</span><select data-pick="a" aria-labelledby="gov-picker-label-0"></select></div><div class="picker-field"><span id="gov-picker-label-1">${t('ממשלה מאוחרת','Later government')}</span><select data-pick="b" aria-labelledby="gov-picker-label-1"></select></div></div><div class="quick" role="group" aria-label="${t('השוואות מוכנות מראש לפי גוש וראש ממשלה','Comparison presets by government bloc and prime minister')}"></div><div class="view-switch" hidden role="group" aria-label="${t('בסיס ההשוואה','Comparison window')}"><button type="button" data-view="matched">${t('שנה ראשונה','First year')}</button><button type="button" data-view="completed">${t('כהונות שהסתיימו','Completed terms')}</button></div><p class="window" role="status"></p><div class="term-nav"></div></div><div class="compare-head-slot" hidden></div><div class="result" tabindex="0" role="region" aria-label="${t('תוצאות ההשוואה','Comparison results')}"></div>`;shadow.append(panel);document.body.append(dialog);
 const close=panel.querySelector('.bar button'), picks=[...panel.querySelectorAll('select')], status=panel.querySelector('.window'), result=panel.querySelector('.result');
 const [a,b]=picks, views=panel.querySelector('.view-switch'), quick=panel.querySelector('.quick'), headerSlot=panel.querySelector('.compare-head-slot'), nav=panel.querySelector('.term-nav');
 const pickerRow=panel.querySelector('.pickers');
 function alignPickerRow(){
  const cols=[...headerSlot.querySelectorAll('th[data-gov]')].map(n=>n.getBoundingClientRect()).sort((x,y)=>x.left-y.left);
  if(cols.length!==2||!cols[0].width)return;
  const row=pickerRow.getBoundingClientRect();pickerRow.style.setProperty('--picker-left',`${Math.max(0,cols[0].left-row.left)}px`);pickerRow.style.setProperty('--picker-right',`${Math.max(0,row.right-cols[1].right)}px`);
 }
 const alignObserver=new ResizeObserver(alignPickerRow);alignObserver.observe(headerSlot);
 function image(id,size){const slug=D.p[id]?.[2];if(!slug)return null;const img=document.createElement('img');img.src=`/govs-timeline/pm-grid/${slug}.webp`;img.alt='';img.width=size;img.height=size;img.decoding='async';img.addEventListener('error',()=>img.remove(),{once:true});return img;}
 function installPortraitPickers(){
  if(typeof HTMLElement.prototype.showPopover!=='function')return ()=>{};
  const menu=document.createElement('div');menu.className='gov-picker-menu';menu.id='gov-picker-menu';menu.popover='auto';menu.setAttribute('role','listbox');shadow.append(menu);
  let active=-1, typed='', typedAt=0;
  const numberLabel=n=>`${t('ממשלה','Gov.')} ${n}`;
  function face(n){
   const g=govByNumber(n), id=g?.pm[0], photo=image(id,22), ring=document.createElement('span');
   ring.className='gov-picker-face';ring.setAttribute('aria-hidden','true');ring.style.setProperty('--pm-ring',B2[g?.b]||'var(--line)');
   if(photo)ring.append(photo);return ring;
  }
  function item(n){const title=document.createElement('span');title.textContent=numberLabel(n);return [face(n),title];}
  const buttons=picks.map((select,i)=>{
   const button=document.createElement('button');button.type='button';button.className='gov-picker-trigger';button.dataset.picker=select.dataset.pick;button.setAttribute('aria-haspopup','listbox');button.setAttribute('aria-controls',menu.id);button.popoverTargetElement=menu;button.setAttribute('aria-expanded','false');
   const display=document.createElement('span');display.className='gov-picker-value';display.id=`gov-picker-value-${i}`;
   button.setAttribute('aria-labelledby',`${select.getAttribute('aria-labelledby')} ${display.id}`);button.append(display);select.after(button);select.hidden=true;
   button.addEventListener('click',e=>{e.preventDefault();if(active===i&&menu.matches(':popover-open'))hide(false);else openMenu(i);});
   button.addEventListener('keydown',e=>{if((e.key==='ArrowDown'||e.key==='ArrowUp')&&!menu.matches(':popover-open')){e.preventDefault();openMenu(i);}});
   return button;
  });
  function place(){
   if(active<0||!menu.matches(':popover-open'))return;
   const r=buttons[active].getBoundingClientRect(),frame=dialog.getBoundingClientRect(), gap=4, inset=5;
   const minX=Math.max(inset,frame.left+inset), maxX=Math.min(window.innerWidth-inset,frame.right-inset);
   const minY=Math.max(inset,frame.top+inset), maxY=Math.min(window.innerHeight-inset,frame.bottom-inset);
   const below=maxY-r.bottom-gap,above=r.top-minY-gap,up=below<140&&above>below;
   const w=Math.min(maxX-minX,Math.max(r.width,138));menu.style.width=`${w}px`;
   menu.style.left=`${Math.max(minX,Math.min(maxX-w,en?r.left:r.right-w))}px`;
   menu.style.maxHeight=`${Math.min(300,Math.max(0,up?above:below))}px`;
   menu.style.top=`${up?r.top-gap-menu.offsetHeight:r.bottom+gap}px`;
  }
  function hide(restore){if(active<0)return;const button=buttons[active];if(menu.matches(':popover-open'))menu.hidePopover();button.setAttribute('aria-expanded','false');active=-1;typed='';if(restore)button.focus({preventScroll:true});}
  function focusOption(option){if(!option)return;option.focus({preventScroll:true});const a=option.getBoundingClientRect(),r=menu.getBoundingClientRect();if(a.top<r.top+4||a.bottom>r.bottom-4)menu.scrollTop+=a.top-r.top-(menu.clientHeight-option.offsetHeight)/2;}
  function openMenu(i){
   if(active!==-1)hide(false);
   active=i;const select=picks[i];menu.setAttribute('aria-labelledby',select.getAttribute('aria-labelledby'));
   menu.replaceChildren(...[...select.options].map(o=>{
    const n=Number(o.value), option=document.createElement('div'), g=govByNumber(n), name=pmName(g?.pm[0]), bloc=B2N[g?.b];
    option.dataset.value=o.value;option.className='gov-picker-option';option.setAttribute('role','option');option.setAttribute('aria-selected',String(o.selected));option.tabIndex=-1;
    option.setAttribute('aria-label',[numberLabel(n),name,bloc].filter(Boolean).join(', '));if(o.disabled)option.setAttribute('aria-disabled','true');option.append(...item(n));return option;
   }));
   buttons[i].setAttribute('aria-expanded','true');menu.showPopover({source:buttons[i]});place();menu.scrollTop=0;focusOption(menu.querySelector('[aria-selected=true]'));
  }
  function choose(option){
   if(active<0||!option||option.getAttribute('aria-disabled')==='true')return;
   const select=picks[active],value=option.dataset.value;hide(true);
   if(select.value!==value){select.value=value;select.dispatchEvent(new Event('change',{bubbles:true}));}
  }
  menu.addEventListener('click',e=>choose(e.target.closest('[role=option]')));
  menu.addEventListener('keydown',e=>{
   const option=e.target.closest('[role=option]');
   if(e.key==='Tab'){hide(true);return;}
   if(e.key==='Escape'){e.preventDefault();e.stopPropagation();hide(true);return;}
   if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(option);return;}
   const enabled=[...menu.querySelectorAll('[role=option]:not([aria-disabled=true])')];let next=null;
   if(e.key==='Home')next=enabled[0];else if(e.key==='End')next=enabled.at(-1);
   else if(e.key==='ArrowDown'||e.key==='ArrowUp'||e.key==='PageDown'||e.key==='PageUp'){
    const step=e.key.startsWith('Page')?Math.max(1,Math.floor(menu.clientHeight/(option?.offsetHeight||32))-1):1;
    const dir=e.key.endsWith('Down')?1:-1;next=enabled[Math.max(0,Math.min(enabled.length-1,enabled.indexOf(option)+step*dir))];
   }else if(/^\d$/.test(e.key)){const now=performance.now();typed=(now-typedAt<650?typed:'')+e.key;typedAt=now;next=enabled.find(o=>o.dataset.value===typed)||enabled.find(o=>o.dataset.value.startsWith(typed));}
   else return;
   e.preventDefault();focusOption(next);
  });
  menu.addEventListener('toggle',()=>{if(active!==-1&&!menu.matches(':popover-open'))hide(false);});
  window.addEventListener('resize',place);dialog.addEventListener('close',()=>hide(false));
  return ()=>buttons.forEach((button,i)=>{const n=Number(picks[i].value), display=button.firstElementChild;if(n&&display.dataset.gov!==String(n)){display.dataset.gov=String(n);display.replaceChildren(...item(n));}});
 }
 const syncPortraitPickers=installPortraitPickers(), mobileLayout=matchMedia('(max-width:560px)');
 mobileLayout.addEventListener('change',()=>{const menu=nav.querySelector('.term-jump-menu');if(menu)menu.open=!mobileLayout.matches;});
 function buildPresets(){
  if(quick.childElementCount)return;
  for(const pair of presetPairs){
   const btn=document.createElement('button');btn.type='button';btn.dir='ltr';btn.dataset.pair=pair.join('-');const sides=[];
   const chronological=[...pair].sort((x,y)=>govByNumber(x).s.localeCompare(govByNumber(y).s));
   for(const n of chronological){const g=govByNumber(n),id=g?.pm[0],name=pmName(id),bloc=B2N[g?.b]||B2N.none;
    const side=document.createElement('span');side.className='preset-side';side.dataset.gov=n;side.dataset.bloc=g?.b||'none';side.style.setProperty('--pm-ring',B2[g?.b]||'var(--line)');
    const top=document.createElement('span');top.className='preset-face';const portrait=image(id,21);if(portrait)top.append(portrait);const num=document.createElement('b');num.className='preset-num';num.textContent=n;top.append(num);
    const info=document.createElement('span');info.className='preset-meta';info.dir=t('rtl','ltr');const nameLabel=document.createElement('span');nameLabel.className='preset-name';nameLabel.textContent=shortNames[id]||name;
    const blocLabel=document.createElement('span');blocLabel.className='preset-bloc';blocLabel.textContent=bloc;const pipe=document.createElement('span');pipe.className='preset-pipe';pipe.setAttribute('aria-hidden','true');pipe.textContent='|';info.append(nameLabel,pipe,blocLabel);side.append(top,info);btn.append(side);sides.push(`${t('ממשלה','Government')} ${n}, ${name}, ${t('גוש','bloc')} ${bloc}`);
    if(n===chronological[0]){const sep=document.createElement('span');sep.className='preset-vs';sep.setAttribute('aria-hidden','true');sep.textContent=t('מול','vs');btn.append(sep);}
   }
   btn.setAttribute('aria-label',sides.join(t(' מול ',' versus ')));btn.title=btn.getAttribute('aria-label');quick.append(btn);
  }
 }
 quick.addEventListener('click',e=>{const btn=e.target.closest('[data-pair]');if(!btn)return;[a.value,b.value]=btn.dataset.pair.split('-');mode='auto';show();});
 const choices=()=>{
  const opts=[...document.querySelectorAll('#gov-range-from option,#gov-range-to option')].map(o=>Number(o.textContent)).filter(v=>Number.isInteger(v)&&v>=1&&v<=38);
  return opts.includes(34)&&opts.includes(38)?[...new Set(opts)].sort((x,y)=>x-y):[34,35,36,37,38];
 };
 function populate(){picks.forEach((s,i)=>{s.replaceChildren(...choices().map(n=>new Option(`${t('ממשלה','Gov.')} ${n}`,n)));s.value=defaultPair[i];});mode='auto';}
 function addPortraits(fullTerm=false){
  for(const th of headerSlot.querySelectorAll('thead th[data-gov]')){
   const g=govByNumber(Number(th.dataset.gov));if(!g)continue;
   const people=fullTerm?g.pm.slice(0,2):g.pm.slice(0,1), group=document.createElement('span');group.className='compare-pm-group';
   for(const id of people){const name=pmName(id);if(!name)continue;const figure=document.createElement('span');figure.className='compare-pm';figure.style.setProperty('--pm-ring',B2[g.b]||'var(--line)');
    const img=image(id,48);if(img)figure.append(img);const label=document.createElement('small');label.textContent=name;figure.title=`${name} · ${B2N[g.b]}`;figure.append(label);group.append(figure);
   }
   if(group.childElementCount)th.querySelector('b')?.after(group);
  }
 }
 // One pinned government header. Each table keeps accessible column headings without the repeated photo cards.
 function resetHeader(){result.classList.remove('show-unavailable');headerSlot.replaceChildren();headerSlot.hidden=true;nav.replaceChildren();result.scrollTop=0;}
 function sharedHeader(fullTerm, separateWindows=false){
  const tables=[...result.querySelectorAll('.compare table')], first=tables[0]?.tHead;
  if(!first)return;
  const shell=document.createElement('div');shell.className='compare compare-column-head';
  const table=document.createElement('table');table.setAttribute('aria-label',t('הממשלות המושוות','Governments being compared'));
  for(const node of [table,...tables]){const cols=document.createElement('colgroup');cols.className='compare-columns';for(let i=0;i<3;i++)cols.append(document.createElement('col'));node.prepend(cols);}
  const heading=first.cloneNode(true);table.append(heading);
  for(const col of heading.querySelectorAll('[data-gov]'))col.dataset.lane=col.dataset.gov===a.value?'early':'late';
  if(separateWindows)for(const range of heading.querySelectorAll('.range'))range.remove();
  shell.append(table);headerSlot.replaceChildren(shell);headerSlot.hidden=false;addPortraits(fullTerm);alignPickerRow();
  for(const body of tables){
   const head=body.tHead;if(!head)continue;
   if(separateWindows){
    const tr=body.tBodies[0]?.insertRow(0);if(tr){tr.className='section-window';
     for(const [i,th] of [...head.rows[0].cells].entries()){
      const td=tr.insertCell(),coverage=th.querySelector('.range');
      if(i===0)td.textContent=t('תקופת המדידה','Coverage');else if(coverage)td.append(coverage.cloneNode(true));
     }
    }
   }
   head.classList.add('compare-accessible-head');
   for(const th of head.querySelectorAll('th[data-gov]'))th.textContent=`${t('ממשלה','Gov.')} ${th.dataset.gov}`;
  }
  const links=result.querySelector('.term-links');
  if(links){
   const labels=t(['כלכלה','ביטחון','הגירה ורווחה','כינון'],['Economy','Safety','Migration','Votes']);
   [...links.children].forEach((btn,i)=>{btn.setAttribute('aria-label',btn.textContent);btn.textContent=labels[i];});const menu=document.createElement('details');menu.className='term-jump-menu';menu.open=!mobileLayout.matches;const caption=document.createElement('summary');caption.textContent=t('מדדים','Indicators');menu.append(caption,links);nav.append(menu);
  }
 }
 function reorderWeek(){
  const [year,lead,annual,week,weekly,method]=[...result.children];
  if(!weekly?.matches('.compare')||!annual?.matches('.compare'))return;
  const box=document.createElement('details');box.className='first-year-details';const caption=document.createElement('summary');caption.textContent=year.textContent;box.append(caption,lead,annual);year.remove();
  week.textContent=t('שבעת הימים המלאים הראשונים','First seven full days');
  const note=document.createElement('p');note.className='week-coverage-note';note.textContent=t('טרם אומת כיסוי יומי מלא לקורבנות רצח ולהרוגים אזרחים בפעולות איבה.','Full daily coverage for homicide victims and civilian hostile-act deaths has not been verified.');
  for(const id of ['homicide','hostile'])weekly.querySelector(`[data-metric="${id}"]`)?.remove();
  result.replaceChildren(week,weekly,note,box,...(method?[method]:[]));
 }
 function mobileComparisonRows(){
  let idx=0;
  for(const row of result.querySelectorAll('.compare tbody tr:is([data-term-metric],[data-metric])')){
   const head=row.querySelector('th[scope=row]');if(!head)continue;
   const cells=[...row.querySelectorAll('td[data-gov]')];if(cells.length!==2)continue;
   const id=`cmp-row-extras-${++idx}`, cloned=document.createElement('div');cloned.className='mobile-metric-name';
   const metric=head.querySelector('.metric')||head.firstElementChild, sub=head.querySelector('.frequency');
   cloned.textContent=metric?.textContent||head.textContent;if(sub?.textContent){const small=document.createElement('span');small.className='mobile-metric-frequency';small.textContent=sub.textContent;cloned.append(small);}
   const bar=document.createElement('tr');bar.className='mobile-metric-bar';bar.dataset.original=row.dataset.termMetric||row.dataset.metric;
   const label=bar.insertCell();label.colSpan=3;const line=document.createElement('div');line.className='mobile-metric-line';line.append(cloned);label.append(line);cloned.setAttribute('aria-hidden','true');
   if(row.classList.contains('term-unavailable'))bar.classList.add('term-unavailable');row.before(bar);
   const shelfIds=[];
   cells.forEach((cell,i)=>{
    if(cell.querySelector('.missing'))return;
    const visibleSummary=cell.querySelector('.gov-headline,.term-value,.change');if(!visibleSummary)return;
    let count=0;
    for(const node of cell.querySelectorAll('.endpoints,.benchmark-values,.term-source,.term-dated > .period,.term-estimate > .period,td > .period')){
     if(node.closest('td')!==cell||node.closest('.section-window,.term-coverage,.mobile-detail-part'))continue;
     if(row.dataset.metric==='roads')continue;
     if(!cell.querySelector('.term-gov-gap,.gap,.benchmark')&&node.matches('.period,.term-source')&&!cell.classList.contains('term-estimate')){
      if(!cell.querySelector('.term-estimate'))continue;
     }
     node.classList.add('mobile-detail-part');node.id=`${id}-${i}-${++count}`;shelfIds.push(node.id);
    }
   });
   if(shelfIds.length){const btn=document.createElement('button');btn.className='mobile-row-details';btn.type='button';btn.textContent=t('פרטים','Details');btn.setAttribute('aria-label',`${btn.textContent}: ${metric?.textContent||head.textContent}`);btn.setAttribute('aria-controls',shelfIds.join(' '));btn.setAttribute('aria-expanded','false');btn.addEventListener('click',()=>{const open=row.classList.toggle('show-mobile-details');btn.setAttribute('aria-expanded',String(open));});line.append(btn);}
  }
 }
 function jumpTo(heading){if(!heading)return;heading.focus({preventScroll:true});result.scrollTo({top:result.scrollTop+heading.getBoundingClientRect().top-result.getBoundingClientRect().top-4});}
 const outlineRule=t('חץ ירוק: שיפור. חץ אדום: החמרה. אליפסה: הערך העדיף בין הממשלות. צבע הפער: מול הייחוס.','Green arrow: improvement. Red arrow: worsening. Outline: better value of the two governments. Gap color: against the benchmark.');
 function markPresetHeadlines(){
  const {favoured,winnerDescription,changeKind,changeMeaning}=globalThis.govCompletedComparison;
  for(const row of result.querySelectorAll('tr[data-metric]')){
   const id=row.dataset.metric, nums=[...row.querySelectorAll('td[data-gov] .gov-primary-number[data-headline-value]')];
   const j=nums.length===2?favoured(id,...nums.map(el=>Number(el.dataset.headlineValue)),id==='roads'?0:2):-1;
   nums.forEach((num,i)=>{
    const parent=num.parentElement, arrow=parent.querySelector('.arr'), unit=parent.querySelector('small');
    const label=document.createElement('span');label.className='gov-headline';label.dir='ltr';parent.insertBefore(label,parent.firstChild);
    if(arrow){const kind=changeKind(id,Number(num.dataset.headlineValue));arrow.classList.add('gov-trend-arrow');arrow.dataset.trend=kind;label.append(arrow);
     const meaning=changeMeaning(kind), aria=parent.getAttribute('aria-label');if(meaning&&aria)parent.setAttribute('aria-label',`${aria}, ${meaning}`);
    }
    label.append(num);if(unit){unit.classList.add('gov-delta-unit');unit.dir='auto';label.append(unit);}
    if(i===j){label.classList.add('is-favoured');const sr=document.createElement('span');sr.className='gov-ellipse-sr';sr.textContent=` (${winnerDescription})`;label.after(sr);}
   });
   for(const change of row.querySelectorAll('.ref-change')){
    const m=change.textContent.trim().match(/^([↑↓→])\s*(.+)$/);if(!m)continue;
    const arrow=document.createElement('span');arrow.className='gov-trend-arrow ref-arrow';arrow.dataset.trend=changeKind(id,m[1]==='↑'?1:m[1]==='↓'?-1:0);
    arrow.textContent=m[1];
    const unitText=m[2].match(/\s+(pp|נק׳(?: אחוז)?)$/);
    if(unitText){const unit=document.createElement('small');unit.className='gov-delta-unit';unit.dir='auto';unit.textContent=unitText[1];change.replaceChildren(arrow,` ${m[2].slice(0,unitText.index)} `,unit);}
    else change.replaceChildren(arrow,` ${m[2]}`);
   }
  }
 }
 function explainOutline(){
  const p=document.createElement('p');p.className='gov-ellipse-key';p.textContent=outlineRule;result.prepend(p);
  const compact=document.createElement('details');compact.className='mobile-outline-legend';const label=document.createElement('summary');label.textContent=t('מקרא: חצים, אליפסה ופער','Key: arrows, outline and gap');const desc=document.createElement('p');desc.textContent=outlineRule;compact.append(label,desc);
  (nav.querySelector('.term-jump-menu')||nav.lastElementChild)?.after(compact);if(!compact.isConnected)nav.append(compact);
  const details=result.querySelector('.method');if(!details)return;
  const method=document.createElement('p');method.className='gov-ellipse-method';method.textContent=t('הסימון משווה רק ערכים בני־השוואה. בתמ״ג ערך גבוה יותר עדיף; באבטלה, בעוני, באי־שוויון, בשיעורי התמותה ובחלק הביטחון בצריכה הציבורית ערך נמוך יותר עדיף. במדדי המחירים עלייה קטנה יותר עדיפה רק כששני הערכים חיוביים. כשיש גירעון בשתי התקופות, גירעון קטן יותר עדיף. בעלייה ובחזרת ישראלים מסומן שיעור גבוה יותר; ביציאת ישראלים מסומן שיעור נמוך יותר. בכהונות שהסתיימו אפשר לסמן גם אומדן מסומן מאותה סדרה. אפשר להשוות שינויים כששני הצדדים נמדדו באותה שיטה, גם אם משך הכהונה שונה. אין סימון בתיקו, בנתון חסר או לא בר־השוואה, או כשאין כיוון עדיף חד־משמעי.','The outline compares like with like. Higher is better for GDP; lower is better for unemployment, poverty, inequality, death rates and defense share of public consumption. A smaller price rise is preferred only when both changes are positive. When both periods ran a deficit, the smaller deficit is marked. Higher rates of aliyah and returning Israelis are marked, and lower rates of departing Israelis are marked. Labeled estimates in the same series can be marked. Completed-term changes can be compared across terms of different lengths when measured on the same basis. Ties, missing or incompatible data, and measures with no single better direction are not marked.');details.querySelector('summary')?.after(method);
 }
 const hashPair=url=>/^#compare=(\d{1,2}-\d{1,2})$/.exec(url.hash)?.[1];
 function linkedPair(){
  const url=new URL(location.href), val=url.searchParams.get('compare')??hashPair(url);
  if(!/^\d{1,2}-\d{1,2}$/.test(val||''))return null;
  const ns=val.split('-').map(Number).sort((a,b)=>a-b),[x,y]=ns;
  if(x===y||!govByNumber(x)||!govByNumber(y)||(!presetKeys.has(ns.join('-'))&&(!govByNumber(x).e||!govByNumber(y).e)))return null;
  return ns;
 }
 function sharePair(key){
  const url=new URL(location.href);
  if(hashPair(url))url.hash='';
  if(key)url.searchParams.set('compare',key);else url.searchParams.delete('compare');
  if(url.href!==location.href)window.history.replaceState(window.history.state,'',url.href);
 }
 function show(){
  resetHeader();
  const [early,late]=[+a.value,+b.value].sort((x,y)=>x-y);
  [a.value,b.value]=[early,late].map(String);const key=`${early}-${late}`;
  picks.forEach((s,i)=>{for(const option of s.options)option.disabled=option.value===picks[1-i].value;});
  syncPortraitPickers();
  for(const btn of panel.querySelectorAll('[data-pair]'))btn.setAttribute('aria-pressed',String(btn.dataset.pair===key));
  const version=++request, ids=key.split('-').map(Number), gs=ids.map(n=>D.g.find(g=>g.n===n)), completed=gs.length===2&&gs.every(g=>g?.e)&&ids[0]!==ids[1];
  const preset=presetKeys.has(key), drivenByCompleted=completed&&(!preset||mode!=='matched');
  if(dialog.open)sharePair(completed||preset?key:null);
  views.hidden=!(preset&&completed);
  for(const btn of views.querySelectorAll('[data-view]'))btn.setAttribute('aria-pressed',String(btn.dataset.view===(drivenByCompleted?'completed':'matched')));
  if(drivenByCompleted){
   status.textContent=t('כהונות שהסתיימו · לפי כיסוי המדד','Completed terms · by indicator coverage');
   result.innerHTML=`<p class="empty">${t('טוען נתוני כהונה…','Loading term data…')}</p>`;
   globalThis.govCompletedComparison.load().then(data=>{if(request!==version)return; result.innerHTML=globalThis.govCompletedComparison.render(gs,data);sharedHeader(true);mobileComparisonRows();explainOutline();}).catch(err=>{if(request!==version)return;console.error(err);result.innerHTML=`<p class="empty">${t('נתוני הכהונה לא נטענו. בחרו ממשלה מחדש כדי לנסות שוב.','Term data did not load. Choose a government again to retry.')}</p>`;});return;
  }
  status.textContent=key==='36-37'?t('365 הימים הראשונים מההשבעה','First 365 days from swearing-in'):key==='34-35'?t('365 הימים הראשונים מההשבעה · עם מדדי ייחוס בין־לאומיים','First 365 days from swearing-in · with international benchmarks'):key==='37-38'?t('השוואה: השבוע הראשון','First-week comparison'):t('אין השוואת כהונה מלאה לממשלה מכהנת','No completed-term comparison for a sitting government');
  if(!preset){result.innerHTML=`<p class="empty">${t('להשוואת כהונות בחרו שתי ממשלות שסיימו כהונה (1–37). להשוואה עם ממשלה 38, השתמשו בצמד 37 ו־38 לשבוע הראשון.','Choose any two completed governments (1–37) for a term comparison. For Government 38, use the 37 vs 38 first-week preset.')}</p>`;return;}
  if(payload){
   result.innerHTML=payload[key];if(key==='37-38')reorderWeek();sharedHeader(false,key==='37-38');markPresetHeadlines();mobileComparisonRows();explainOutline();
   return;
  }
  result.innerHTML=`<p class="empty" data-preset-loading>${t('טוען נתוני השוואה…','Loading comparison data…')}</p>`;
  if(!loading)loading=fetch(new URL('popup-data.json?v=investiture-scatter-preview-20261219',base)).then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{payload=data[lang];show();}).catch(()=>{loading=null;if(!result.querySelector('[data-preset-loading]'))return;const retry=document.createElement('button');retry.type='button';retry.className='weekly-jump';retry.textContent=t('נתוני ההשוואה לא נטענו. ניסיון נוסף','Comparison data did not load. Try again');retry.addEventListener('click',show,{once:true});const message=document.createElement('p');message.className='empty';message.append(retry);result.replaceChildren(message);});
 }
 result.addEventListener('click',e=>{const btn=e.target.closest('.term-missing-toggle');if(!btn)return;btn.setAttribute('aria-pressed',String(result.classList.toggle('show-unavailable')));});
 close.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{sharePair(null);if(opener?.isConnected)opener.focus({preventScroll:true});});
 for(const sel of picks)sel.addEventListener('change',()=>{
  const chosen=sel.value, active=shadow.activeElement, focusChosen=active===sel||active?.classList.contains('gov-picker-trigger');mode='auto';show();
  if(focusChosen){const next=picks.find(s=>s.value===chosen);if(next)(next.hidden?next.nextElementSibling:next).focus({preventScroll:true});}
 });
 for(const btn of views.querySelectorAll('[data-view]'))btn.addEventListener('click',()=>{mode=btn.dataset.view;show();});
 nav.addEventListener('click',e=>{const btn=e.target.closest('[data-term-jump]');if(btn){const menu=btn.closest('details');if(menu&&matchMedia('(max-width:560px)').matches)menu.open=false;jumpTo(result.querySelector(`#term-block-${btn.dataset.termJump}`));}});
 function open(button,pair=null){
  if(dialog.open)return;
  opener=button;buildPresets();populate();
  if(pair&&pair.every(n=>[...a.options].some(o=>Number(o.value)===n)))[a.value,b.value]=pair.map(String);
  dialog.showModal();show();
 }
 document.addEventListener('click',e=>{const button=e.target.closest('.term-compare-entry');if(button)open(button);});
 function openLinked(){const pair=linkedPair();if(pair)open(document.querySelector('.term-compare-entry'),pair);}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',openLinked,{once:true});else openLinked();
})();
