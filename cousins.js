import {snpFromInput,exactClade,parseCladePage,findCatalogKin,findBroadYKin,findMtKin,mtClade} from './cousins-core.js';

import {places} from './map-places.js';
const mapIds=new Set(places.map(p=>p.id));
const base='https://ftdnastat.github.io';
const people=window.HAPLO_DISPLAY_RECORDS||[];
const translations=window.HAPLO_TRANSLATIONS||{ru:{},en:{}};
const loadPaths=url=>fetch(url).then(r=>r.ok?r.json():{records:{}}).catch(()=>({records:{}}));
const kinPathsPromise=Promise.all([loadPaths('data/kin-paths.json'),loadPaths('data/kin-anchors.json')]).then(([full,partial])=>({records:{...partial.records,...full.records}}));
const form=document.querySelector('#subclade-form');
const input=document.querySelector('#subclade-input');
const status=document.querySelector('#result-status');
const results=document.querySelector('#kin-results');
const summary=document.querySelector('#source-summary');
const pageCache=new Map();
let lang=localStorage.getItem('haplo-lang')==='en'?'en':'ru';
let dnaType=new URLSearchParams(location.search).get('type')==='mt'?'MT':'Y';
let revision=0;

const copy={
 ru:{brand:'Линии истории',home:'Главная',tree:'Древо',nav:'Ваш субклад',add:'Добавить персону',kicker:'НАЙТИ СВОЮ ВЕТВЬ',title:'Кто на вашей ветви истории?',find:'Найти общую ветвь ↗',examples:'Попробуйте:',rk:'СОПОСТАВЛЕНИЕ',start:'Введите субклад, чтобы начать',method:'Как читать результат',source:'Источник датировок:',loading:'Проверяем дерево FTDNAStat…',invalidY:'Введите субклад в формате R-L1029 или L1029.',invalidMt:'Введите материнскую ветвь, например U5a1a1.',unresolved:'Для SNP нет однозначной страницы FTDNAStat. Показаны только точные совпадения, без датировки.',sourceError:'FTDNAStat сейчас недоступен. Показаны только точные совпадения, без датировки.',found:'Найдено записей',yourLine:'Ваша линия',shared:'Общая ветвь',sharedWith:'Общая ветвь с',broadShared:'Общая гаплогруппа',commonAge:'Оценка TMRCA общего узла',age:'TMRCA ветви',years:'лет назад',missingAge:'Оценка FTDNA Discover недоступна',methodLabel:'Основание записи',open:'Открыть карточку в дереве ↗',chain:'Цепочка FTDNAStat',range:'диапазон',asOf:'Данные',noPersonal:'Это возраст общего узла; дата личного предка двух людей может отличаться.',broad:'Показана широкая группа каталога. Близость родства и TMRCA здесь не установлены.',emptyY:'В проверенных ветвях нет общего узла моложе примерно 5000 лет, а широкая группа не определена.',emptyMt:'В каталоге пока нет персон на этой материнской ветви или её предках.',mtResult:'Показана корневая материнская ветвь каталога. Её TMRCA — оценка возраста ветви, а не дата личной общей праматери.',
  Y:{desc:'Введите свой Y-ДНК субклад. Мы найдём ближайший общий узел с проверенными линиями известных людей, включая соседние ветви. Если такой узел не найден, покажем представленную в каталоге широкую гаплогруппу отдельно.',label:'Ваш субклад Y-ДНК',placeholder:'Например, R-L1029',caveat:'TMRCA ветви — статистическая оценка времени жизни общего предка её тестированных носителей. Она не устанавливает имя предка и не равна точному TMRCA двух конкретных людей.',methodBody:'Ближайшие общие узлы рассчитываются по путям FTDNAStat для проверенных Y-ДНК записей A, B и A/B. Широкая группа каталога показывается отдельно, если близкий узел не найден; это не доказательство близкого родства.',examples:['R-L1029','I-P109']},
  MT:{desc:'Введите свой материнский субклад. Сайт покажет всю его корневую ветвь: для U5a1a1 — все записи U5a, включая дочерние линии. Если такой ветви нет, поиск поднимется к представленной родительской ветви.',label:'Ваш субклад мтДНК',placeholder:'Например, U5a1a1',caveat:'TMRCA материнской ветви — статистическая оценка FTDNA Discover. Она не датирует личную общую праматерь двух конкретных людей.',methodBody:'Для мтДНК берётся корневая ветвь вида U5a, H1a или J1c и все её дочерние записи. Возраст общего узла запрашивается у FTDNAStat; если оценки нет, дата не показывается. Проверяйте атрибуцию в карточке.',examples:['H1af2','J1c2c']}
 },
 en:{brand:'Lines of History',home:'Home',tree:'Tree',nav:'Your subclade',add:'Add a person',kicker:'FIND YOUR BRANCH',title:'Who shares your branch of history?',find:'Find a shared branch ↗',examples:'Try:',rk:'MATCHES',start:'Enter a subclade to begin',method:'How to read the result',source:'Age source:',loading:'Checking the FTDNAStat tree…',invalidY:'Enter a subclade such as R-L1029 or L1029.',invalidMt:'Enter a maternal branch such as U5a1a1.',unresolved:'No unique FTDNAStat page was found. Only exact matches are shown, without an age.',sourceError:'FTDNAStat is unavailable. Only exact matches are shown, without an age.',found:'Records found',yourLine:'Your lineage',shared:'Shared branch',sharedWith:'Shared branch with',broadShared:'Shared haplogroup',commonAge:'Shared-node TMRCA estimate',age:'Branch TMRCA',years:'years ago',missingAge:'No FTDNA Discover estimate available',methodLabel:'Record basis',open:'Open profile in the tree ↗',chain:'FTDNAStat path',range:'range',asOf:'Data',noPersonal:'This is the age of the shared node; the date of a personal ancestor may differ.',broad:'This is a broad catalog group. Close kinship and TMRCA are not established.',emptyY:'No reviewed branch shares a node younger than about 5,000 years, and no broad catalog group was identified.',emptyMt:'The catalog has no people on this maternal branch or its ancestors yet.',mtResult:'Showing the catalog maternal root branch. Its TMRCA estimates branch age, not the date of a personal shared foremother.',
  Y:{desc:'Enter your Y-DNA subclade. We find the nearest shared node with reviewed lineages, including neighboring branches. If none is found, a broad catalog haplogroup is shown separately.',label:'Your Y-DNA subclade',placeholder:'For example, R-L1029',caveat:'A branch TMRCA is a statistical estimate for tested carriers. It neither names an ancestor nor gives the exact TMRCA of two people.',methodBody:'Nearest shared nodes use FTDNAStat paths for reviewed A, B and A/B Y-DNA records. A broad catalog group appears separately when no nearby node is found; it does not prove close kinship.',examples:['R-L1029','I-P109']},
  MT:{desc:'Enter your maternal subclade. The site shows its whole root branch: for U5a1a1, all U5a records and descendants. If that branch is absent, it climbs to a represented parent branch.',label:'Your mtDNA subclade',placeholder:'For example, U5a1a1',caveat:'Maternal branch TMRCA is a statistical FTDNA Discover estimate. It does not date the personal shared foremother of two specific people.',methodBody:'mtDNA results use a root branch such as U5a, H1a, or J1c and all its descendant records. Shared-node age comes from FTDNAStat; if no estimate exists, no date is shown. Review each attribution in its profile.',examples:['H1af2','J1c2c']}
 }
};
const t=()=>copy[lang];
const el=(tag,cls,value)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(value!==undefined)node.textContent=value;return node};
function label(person){return translations[lang]?.[person.id]?.name||person.name}
function years(person){const value=translations[lang]?.[person.id]?.years||person.years||'';return window.HAPLO_LOCAL_YEARS?.(value,lang)||value}
function localize(){
 document.documentElement.lang=lang;
 const ids={'brand':'brand','home-link':'home','tree-link':'tree','cousins-link':'nav','add-link':'add','hero-kicker':'kicker','hero-title':'title','find-button':'find','examples-label':'examples','results-kicker':'rk','method-title':'method'};
 for(const [id,key] of Object.entries(ids))document.getElementById(id).textContent=t()[key];
 for(const [id,key] of [['hero-desc','desc'],['input-label','label'],['hero-caveat','caveat'],['method-body','methodBody']])document.getElementById(id).textContent=t()[dnaType][key];
 input.placeholder=t()[dnaType].placeholder;
 document.getElementById('method-source').hidden=false;
 document.getElementById('method-source').firstChild.textContent=t().source+' ';
 document.querySelectorAll('[data-lang]').forEach(b=>b.classList.toggle('active',b.dataset.lang===lang));
 document.querySelector('[data-dna-type="MT"]').textContent=lang==='ru'?'мтДНК':'mtDNA';
 document.querySelectorAll('[data-dna-type]').forEach(b=>{b.classList.toggle('active',b.dataset.dnaType===dnaType);b.setAttribute('aria-pressed',b.dataset.dnaType===dnaType?'true':'false')});
 document.querySelectorAll('[data-example]').forEach((b,i)=>{b.dataset.example=t()[dnaType].examples[i];b.textContent=t()[dnaType].examples[i]});
 if(!input.value.trim())document.getElementById('results-title').textContent=t().start;
}
function urlFor(slug,kind='clade'){return `${base}/en/${kind}/${encodeURIComponent(slug)}/`}
async function cladePage(slug,kind='clade'){
 const key=`${kind}/${slug}`;
 if(!pageCache.has(key))pageCache.set(key,fetch(urlFor(slug,kind),{signal:AbortSignal.timeout(12000)}).then(r=>{if(!r.ok)throw Error(`HTTP ${r.status}`);return r.text()}).then(parseCladePage).catch(e=>{pageCache.delete(key);throw e}));
 return pageCache.get(key);
}
function ancestorText(age,branch){
 if(!age)return t().missingAge;
 const locale=lang==='ru'?'ru-RU':'en-US';
 const low=(age.low/1000).toLocaleString(locale,{maximumFractionDigits:1});
 const high=(age.high/1000).toLocaleString(locale,{maximumFractionDigits:1});
 return lang==='ru'?`Возраст общего узла ${branch} — примерно ${low}–${high} тыс. лет`:`Estimated age of the shared node ${branch}: ${low}–${high} thousand years`;
}
function renderMatch(match,ageInfo,userLine){
 const person=match.person,card=el('article','kin-card');
 card.tabIndex=0;
 card.setAttribute('aria-label',`${t().open}: ${label(person)}`);
 card.addEventListener('click',event=>{if(event.target.closest('a,details,summary,button'))return;location.href=`tree.html?person=${person.id}`});
 card.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.target.closest('a,details,summary,button'))location.href=`tree.html?person=${person.id}`});
 const photo=person.photo?el('img','kin-photo'):el('span','kin-photo kin-initial',label(person).slice(0,1));
 if(person.photo){photo.src=person.photo;photo.alt='';photo.loading='lazy';photo.onerror=()=>{photo.onerror=null;photo.src=person.fallbackPortrait}}
 const body=el('div','kin-body'),head=el('div','kin-title');head.append(el('h3','',label(person)),el('span','kin-years',years(person)));body.append(head);if(person.photoNote)body.append(el('p','kin-method',lang==='ru'?person.photoNoteRu:person.photoNote));
 for(const paragraph of person.biography?.[lang]||[translations[lang]?.[person.id]?.knownFor||person.knownFor])body.append(el('p','kin-known',paragraph));
 const relation=el('div','kin-relationship');
 const yPrefix=match.person.branch.match(/^[A-Z]+(?=-)/)?.[0];
 relation.append(el('div','kin-user-line',`${t().yourLine}: ${userLine}`));
 if(match.partial)relation.append(el('p','kin-method',lang==='ru'?'Общий узел по опубликованному размещению; более близкий узел пока не установлен.':'Shared node according to published placement; a closer node has not yet been established.'));
 relation.append(el('div','kin-common-line',`${match.broad?t().broadShared:t().shared}: ${dnaType==='Y'&&!match.broad&&yPrefix?`${yPrefix}-`:''}${match.shared}`));
 if(!match.broad){
  if(ageInfo?.age?.mean>0 && ['A','B','A/B'].includes(person.reviewGrade) && dnaType==='Y'){
   const details=el('details','kin-timeline'),heading=el('summary','',lang==='ru'?'Шкала времени общего узла':'Shared-node timeline');details.append(heading);
   const age=ageInfo.age,now=new Date().getFullYear(),fmt=n=>n<=0?Math.abs(n-1)+' '+(lang==='ru'?'до н.э.':'BCE'):String(n);
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 360 110');svg.setAttribute('width','100%');svg.setAttribute('role','img');svg.setAttribute('aria-label',ancestorText(age,match.shared));
   function draw(tag,attrs,value){const n=document.createElementNS(svg.namespaceURI,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(value)n.textContent=value;svg.append(n)}
   const span=Math.max(age.high||age.mean,age.mean,1),x=v=>18+324*(1-v/span);
   draw('line',{x1:18,y1:54,x2:342,y2:54,stroke:'currentColor',opacity:.4});
   if(Number.isFinite(age.low)&&Number.isFinite(age.high)&&age.high>=age.low&&age.low>=0)draw('rect',{x:x(age.high),y:43,width:Math.max(1,x(age.low)-x(age.high)),height:22,rx:4,fill:'#159c85',opacity:.25});
   draw('circle',{cx:x(age.mean),cy:54,r:5,fill:'#159c85'});draw('text',{x:x(age.mean),y:29,'text-anchor':x(age.mean)<65?'start':x(age.mean)>295?'end':'middle','font-size':11,fill:'currentColor'},match.shared);
   draw('text',{x:18,y:84,'font-size':10,fill:'currentColor'},fmt(now-span));draw('text',{x:342,y:84,'text-anchor':'end','font-size':10,fill:'currentColor'},String(now));
   details.append(svg,el('small','',lang==='ru'?'Показан возраст узла и опубликованный диапазон; индивидуальные ветви и даты жизни не восстановлены.':'Shared-node age and published range; individual paths and lifetimes are not reconstructed.'));relation.append(details);
  }
  relation.append(el('div','kin-tmrca',ancestorText(ageInfo?.age,`${dnaType==='Y'&&yPrefix?`${yPrefix}-`:''}${match.shared}`)));
  const test=el('a','kin-test-link',lang==='ru'?'Уточнить по ДНК-тесту ↗':'Refine with a DNA test ↗');
  test.href=dnaType==='Y'?'https://genopoisk.ru/strelka':'https://genopoisk.ru/fullmt';
  test.target='_blank';test.rel='noopener noreferrer';relation.append(test);
 }
 body.append(relation);
 if(match.anchorSource){const a=el('a','',lang==='ru'?'Источник сопоставления ветви ↗':'Branch placement source ↗');a.href=match.anchorSource;a.target='_blank';a.rel='noopener noreferrer';relation.append(a)}
 if(person.method)body.append(el('p','kin-method',`${t().methodLabel}: ${translations[lang]?.[person.id]?.method||person.method}`));
 const links=el('div','kin-links'),profile=el('a','',t().open);profile.href=`tree.html?person=${person.id}`;links.append(profile);
 if(ageInfo?.url){const source=el('a','','FTDNAStat ↗');source.href=ageInfo.url;source.target='_blank';source.rel='noopener noreferrer';links.append(source)}
 body.append(links);card.append(photo,body);return card;
}
function resetResults(){results.replaceChildren();summary.hidden=true;summary.replaceChildren();document.getElementById('results-count').textContent='';status.textContent=''}
function addMapLink(matches){
 const ids=[...new Set(matches.map(m=>m.person.id))],n=ids.filter(id=>mapIds.has(id)).length;
 if(!n)return;
 const a=el('a','kin-test-link',lang==='ru'?'Показать на карте ('+n+' из '+ids.length+') ↗':'Show on map ('+n+' of '+ids.length+') ↗');
 a.href='catalog.html?view=map&ids='+ids.join(',');results.prepend(a);
}
async function search(value){
 const run=++revision,query=String(value||'').trim();resetResults();
 const parsed=dnaType==='Y'?snpFromInput(query):mtClade(query);
 if(!parsed){status.textContent=dnaType==='Y'?t().invalidY:t().invalidMt;return}
 history.replaceState(null,'',`?type=${dnaType.toLowerCase()}&clade=${encodeURIComponent(dnaType==='Y'?parsed.input:parsed)}`);
 if(dnaType==='MT'){
  const found=findMtKin(people,parsed);document.getElementById('results-title').textContent=`${t().yourLine}: ${parsed}`;
  document.getElementById('results-count').textContent=found.matches.length?`${t().found}: ${found.matches.length}`:'';
  if(!found.matches.length){status.textContent=t().emptyMt;return}
  status.textContent=t().loading;
  const mtUrl=urlFor(found.shared.toLowerCase(),'mt-clade');
  const mtPage=await cladePage(found.shared.toLowerCase(),'mt-clade').catch(()=>null);
  if(run!==revision)return;
  status.textContent=t().mtResult;
  for(const match of found.matches)results.append(renderMatch({...match,shared:found.shared},mtPage?{age:mtPage.age,url:mtUrl}:null,parsed));
  addMapLink(found.matches);
  return;
 }
 status.textContent=t().loading;let page=null,sourceIssue=null;
 try{const rows=await fetch(`${base}/search/clade-${parsed.snp[0].toLowerCase()}.json`,{signal:AbortSignal.timeout(12000)}).then(r=>{if(!r.ok)throw Error(`HTTP ${r.status}`);return r.json()});const hit=exactClade(rows,parsed);if(hit)page={slug:hit[1],...(await cladePage(hit[1]))};else sourceIssue='unresolved'}catch{sourceIssue='sourceError'}
 if(run!==revision)return;
 const paths=(await kinPathsPromise).records||{};
 const reviewed=findCatalogKin(people,parsed.snp,page?.path||[],paths);
 const broad=reviewed.length?{matches:[]}:findBroadYKin(people,parsed.input,page?.path||[]);
 const matches=reviewed.length?reviewed:broad.matches;
 document.getElementById('results-title').textContent=`${t().yourLine}: ${parsed.input}`;
 document.getElementById('results-count').textContent=matches.length?`${t().found}: ${matches.length}`:'';
 if(page?.path?.length){summary.hidden=false;summary.append(el('strong','',t().chain+': '),el('span','',page.path.map(p=>p.name).join(' → ')));if(page.updated)summary.append(el('small','',`${t().asOf}: ${page.updated}`))}
 status.textContent=broad.matches.length?t().broad:sourceIssue?t()[sourceIssue]:reviewed.length?t().noPersonal:t().emptyY;
 if(!matches.length)return;
 const ages=new Map();for(const match of reviewed){const crumb=page?.path?.find(x=>x.snp===match.shared);if(!crumb)continue;const slug=crumb.url?.split('/').filter(Boolean).at(-1)||page.slug;if(!ages.has(match.shared))ages.set(match.shared,slug===page.slug?Promise.resolve(page):cladePage(slug).catch(()=>null))}
 const resolved=new Map(await Promise.all([...ages].map(async ([s,p])=>[s,await p])));if(run!==revision)return;
 for(const match of matches){const data=resolved.get(match.shared),crumb=page?.path?.find(x=>x.snp===match.shared);results.append(renderMatch(match,data?{age:data.age,url:crumb?.url||urlFor(page.slug)}:null,parsed.input))}
 addMapLink(matches);
}
form.addEventListener('submit',event=>{event.preventDefault();search(input.value)});
document.querySelectorAll('[data-example]').forEach(button=>button.addEventListener('click',()=>{input.value=button.dataset.example;search(input.value)}));
document.querySelectorAll('[data-lang]').forEach(button=>button.addEventListener('click',()=>{lang=button.dataset.lang;localStorage.setItem('haplo-lang',lang);localize();if(input.value.trim())search(input.value)}));
document.querySelectorAll('[data-dna-type]').forEach(button=>button.addEventListener('click',()=>{dnaType=button.dataset.dnaType;revision++;input.value='';resetResults();history.replaceState(null,'',`?type=${dnaType.toLowerCase()}`);localize()}));
localize();const initial=new URLSearchParams(location.search).get('clade');if(initial){input.value=initial;search(initial)}
