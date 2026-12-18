import {lookup} from './snp-lookup.js';
import {distribution,distributionHTML} from './distribution.js';
import {cardSource} from './card-sources.js';
import {showMatchCard} from './match-share.js?v=1';
import {loadTree,nodeAge,exactMatches,variantChoices} from './ftdnastat-tree.js?v=snp17';
import {snpFromInput,exactClade,parseCladePage,findCatalogKin,findBroadYKin,findMtKin,mtClade,displayLineage} from './cousins-core.js?v=molgen-17';

import {validAge,timelineGroups,ageInfo,lookupSnapshot,historicalYear,historyDate,historicalScale,lookupCatalogPath} from './timeline-core.js?v=era-2';
import {places} from './map-places.js';
const mapIds=new Set(places.map(p=>p.id));
const base='https://ftdnastat.github.io';
const people=(window.HAPLO_DISPLAY_RECORDS||[]).filter(p=>!p.excludeFromKin);
const translations=window.HAPLO_TRANSLATIONS||{ru:{},en:{}};
const loadPaths=url=>fetch(url).then(r=>r.ok?r.json():{records:{}}).catch(()=>({records:{}}));
const kinPathsPromise=Promise.all([loadPaths('data/kin-paths.json'),loadPaths('data/kin-anchors.json'),loadPaths('data/discover-review.json')]).then(([full,partial,discover])=>({records:{...partial.records,...full.records,...Object.fromEntries(Object.entries(discover.records||{}).filter(([,r])=>r.grade!=='P'&&/^[A-Z]-/.test(r.reportedBranch)).map(([id,r])=>[id,{reportedBranch:r.reportedBranch,matchedBranch:r.reportedBranch,source:r.url,path:r.path.filter(n=>/^[A-Z]+-/.test(n)).map(name=>({name,snp:name.split('-').at(-1).toUpperCase(),years:null}))}]))}}));
const snapshotPromise=loadPaths('data/kin-tmrca.json?v=tmrca-1').then(data=>data.pages||{});
const timeline=document.querySelector('#kin-timeline-overview');
const form=document.querySelector('#subclade-form');
const input=document.querySelector('#subclade-input');
const status=document.querySelector('#result-status');
const results=document.querySelector('#kin-results');
const summary=document.querySelector('#source-summary');
const pageCache=new Map();
const searchCache=new Map();
const cachePrefix='topperson-clade-v2:';
function cachedPage(key){try{const item=JSON.parse(localStorage.getItem(cachePrefix+key)||'null');return item&&Date.now()-item.time<7*86400000?{...item.page,snapshot:true}:null}catch{return null}}
function savePage(key,page){try{localStorage.setItem(cachePrefix+key,JSON.stringify({time:Date.now(),page}))}catch{}}
let lang=localStorage.getItem('haplo-lang')==='en'?'en':'ru';
let dnaType=new URLSearchParams(location.search).get('type')==='mt'?'MT':'Y';
let revision=0;

const copy={
 ru:{brand:'Линии истории',home:'Главная',tree:'Древо',nav:'Ваш субклад',add:'Добавить персону',kicker:'НАЙТИ СВОЮ ВЕТВЬ',title:'Кто на вашей ветви истории?',find:'Найти общую ветвь ↗',examples:'Попробуйте:',rk:'СОПОСТАВЛЕНИЕ',start:'Введите субклад, чтобы начать',method:'Как читать результат',source:'Источник датировок:',loading:'Проверяем дерево FTDNAStat…',invalidY:'Введите субклад в формате R-L1029 или L1029.',invalidMt:'Введите материнскую ветвь, например U5a1a1.',unresolved:'Для SNP нет однозначной страницы FTDNAStat. Показаны только точные совпадения, без датировки.',sourceError:'FTDNAStat сейчас недоступен. Показаны только точные совпадения, без датировки.',found:'Найдено записей',yourLine:'Ваша линия',shared:'Общая ветвь',sharedWith:'Общая ветвь с',broadShared:'Общая гаплогруппа',commonAge:'Оценка TMRCA общего узла',age:'TMRCA ветви',years:'лет назад',missingAge:'Оценка FTDNA Discover недоступна',methodLabel:'Основание записи',open:'Открыть карточку в дереве ↗',chain:'Цепочка FTDNAStat',range:'диапазон',asOf:'Данные',noPersonal:'Это возраст общего узла; дата личного предка двух людей может отличаться.',broad:'Показана широкая группа каталога. Близость родства и TMRCA здесь не установлены.',emptyY:'В проверенном каталоге не найден общий узел или широкая группа.',emptyMt:'В каталоге пока нет персон на этой материнской ветви или её предках.',mtResult:'Показана корневая материнская ветвь каталога. Её TMRCA — оценка возраста ветви, а не дата личной общей праматери.',
  Y:{desc:'Введите свой Y-ДНК субклад. Мы найдём ближайший общий узел с проверенными линиями известных людей, включая соседние ветви. Если такой узел не найден, покажем представленную в каталоге широкую гаплогруппу отдельно.',label:'Ваш субклад Y-ДНК',placeholder:'Например, R-L1029',caveat:'TMRCA ветви — статистическая оценка времени жизни общего предка её тестированных носителей. Она не устанавливает имя предка и не равна точному TMRCA двух конкретных людей.',methodBody:'Ближайшие общие узлы рассчитываются по путям FTDNAStat для проверенных Y-ДНК записей. Широкая группа каталога показывается отдельно, если близкий узел не найден; это не доказательство близкого родства.',examples:['R-L1029','I-P109']},
  MT:{desc:'Введите свой материнский субклад. Сайт покажет всю его корневую ветвь: для U5a1a1 — все записи U5a, включая дочерние линии. Если такой ветви нет, поиск поднимется к представленной родительской ветви.',label:'Ваш субклад мтДНК',placeholder:'Например, U5a1a1',caveat:'TMRCA материнской ветви — статистическая оценка FTDNA Discover. Она не датирует личную общую праматерь двух конкретных людей.',methodBody:'Для мтДНК берётся корневая ветвь вида U5a, H1a или J1c и все её дочерние записи. Возраст общего узла запрашивается у FTDNAStat; если оценки нет, дата не показывается. Проверяйте атрибуцию в карточке.',examples:['H1af2','J1c2c']}
 },
 en:{brand:'Lines of History',home:'Home',tree:'Tree',nav:'Your subclade',add:'Add a person',kicker:'FIND YOUR BRANCH',title:'Who shares your branch of history?',find:'Find a shared branch ↗',examples:'Try:',rk:'MATCHES',start:'Enter a subclade to begin',method:'How to read the result',source:'Age source:',loading:'Checking the FTDNAStat tree…',invalidY:'Enter a subclade such as R-L1029 or L1029.',invalidMt:'Enter a maternal branch such as U5a1a1.',unresolved:'No unique FTDNAStat page was found. Only exact matches are shown, without an age.',sourceError:'FTDNAStat is unavailable. Only exact matches are shown, without an age.',found:'Records found',yourLine:'Your lineage',shared:'Shared branch',sharedWith:'Shared branch with',broadShared:'Shared haplogroup',commonAge:'Shared-node TMRCA estimate',age:'Branch TMRCA',years:'years ago',missingAge:'No FTDNA Discover estimate available',methodLabel:'Record basis',open:'Open profile in the tree ↗',chain:'FTDNAStat path',range:'range',asOf:'Data',noPersonal:'This is the age of the shared node; the date of a personal ancestor may differ.',broad:'This is a broad catalog group. Close kinship and TMRCA are not established.',emptyY:'No shared node or broad group was identified in the reviewed catalog.',emptyMt:'The catalog has no people on this maternal branch or its ancestors yet.',mtResult:'Showing the catalog maternal root branch. Its TMRCA estimates branch age, not the date of a personal shared foremother.',
  Y:{desc:'Enter your Y-DNA subclade. We find the nearest shared node with reviewed lineages, including neighboring branches. If none is found, a broad catalog haplogroup is shown separately.',label:'Your Y-DNA subclade',placeholder:'For example, R-L1029',caveat:'A branch TMRCA is a statistical estimate for tested carriers. It neither names an ancestor nor gives the exact TMRCA of two people.',methodBody:'Nearest shared nodes use FTDNAStat paths for reviewed Y-DNA records. A broad catalog group appears separately when no nearby node is found; it does not prove close kinship.',examples:['R-L1029','I-P109']},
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
 if(!pageCache.has(key))pageCache.set(key,fetch(urlFor(slug,kind),{signal:AbortSignal.timeout(12000)}).then(r=>{if(!r.ok)throw Error(`HTTP ${r.status}`);return r.text()}).then(html=>{const page=parseCladePage(html);if(!page.path.length&&!validAge(page.age))throw Error('Empty clade page');savePage(key,page);return page}).catch(async e=>{const saved=cachedPage(key)||(await snapshotPromise)[key];if(saved)return {...saved,snapshot:true};pageCache.delete(key);throw e}));
 return pageCache.get(key);
}
const formatYears=n=>Number(n).toLocaleString(lang==='ru'?'ru-RU':'en-US',{maximumFractionDigits:0});
const tr=(ru,en)=>lang==='ru'?ru:en;
function sourceLink(info){
 if(!cardSource(info?.url))return null;
 const a=el('a','timeline-source',info.url.includes('yfull.com')?'YFull ↗':'Discover ↗');a.href=info.url;a.target='_blank';a.rel='noopener noreferrer';return a;
}
function ageText(age){
 const n=Math.round(age.mean);
 const unit=lang==='ru'?({one:'год',few:'года',many:'лет'}[new Intl.PluralRules('ru').select(n)]+' назад'):t().years;
 return formatYears(n)+' '+unit;
}
function ageRange(age){return age.low!==null&&age.high!==null?tr('Диапазон: ','Range: ')+formatYears(age.low)+'–'+formatYears(age.high)+' '+t().years:null}
function ageProvenance(info){
 if(info?.url?.includes('yfull.com'))return tr('Оценка YFull MTree','YFull MTree estimate')+' · '+(info.updated||'');
 return [info.rounded?tr('Округлённая оценка из пути дерева','Rounded estimate from tree path'):tr('Оценка FTDNA Discover','FTDNA Discover estimate'),info.snapshot?tr('сохранённые данные','saved data'):null,info.updated].filter(Boolean).join(' · ');
}
function calendarLabel(year){
 const y=Math.round(year);return formatYears(y<=0?1-y:y)+(y<=0?tr(' до н. э.',' BCE'):tr(' н. э.',' CE'));
}
function svgShape(tag,attrs){
 const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
 for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);return node;
}
function epochChart(group,scale,userLine){
 const section=el('section','history-group'),head=el('div','history-group-head');
 const title=el('div','history-group-title');
 title.append(el('span','history-kicker',tr('ОБЩИЙ УЗЕЛ','SHARED NODE')),el('strong','',group.name),el('span','history-calendar','≈ '+calendarLabel(historicalYear(group.age.mean))));
 const metric=el('div','history-metric');
 metric.append(el('strong','',ageText(group.age)));
 const interval=ageRange(group.age);if(interval)metric.append(el('small','',interval));
 head.append(title,metric);section.append(head);
 const scroller=el('div','history-scroll');scroller.tabIndex=0;
 scroller.setAttribute('aria-label',tr('Историческая шкала, прокрутка по горизонтали','Historical timeline, horizontal scrolling'));
 const canvas=el('div','history-canvas'),axis=el('div','history-axis'),ribbon=el('div','history-ribbon');
 const xp=y=>4+92*scale.position(y);
 for(const band of scale.bands){
  const block=el('div','history-era',band[lang==='ru'?'ru':'en']);block.style.background=band.color;
  block.style.flexBasis=(band.width*100)+'%';block.title=calendarLabel(band.start)+' — '+calendarLabel(band.end);ribbon.append(block);
 }
 for(const year of [scale.from,...scale.bands.slice(1).map(b=>b.start),scale.to]){
  const tick=el('span','history-tick',calendarLabel(year));tick.style.left=xp(year)+'%';axis.append(tick);
 }
 canvas.append(axis,ribbon);
 const ancestor=historicalYear(group.age.mean),dated=[],undated=[];
 for(const person of group.people){const date=historyDate(person.years);
  if(date!==null&&date>=ancestor&&date<=scale.to)dated.push({person,date});else undated.push(person);
 }
 dated.sort((a,b)=>a.date-b.date||label(a.person).localeCompare(label(b.person)));
 const h=174+dated.length*66,plot=el('div','history-plot');plot.style.height=h+'px';
 const svg=svgShape('svg',{viewBox:'0 0 1000 '+h,preserveAspectRatio:'none','aria-hidden':'true'});
 const px=y=>xp(y)*10;
 for(const band of scale.bands){
  svg.append(svgShape('rect',{x:px(band.start),y:0,width:px(band.end)-px(band.start),height:h,fill:band.wash}));
  svg.append(svgShape('line',{x1:px(band.start),x2:px(band.start),y1:0,y2:h,stroke:band.color,'stroke-opacity':'.18','stroke-dasharray':'3 5'}));
 }
 svg.append(svgShape('line',{x1:px(scale.to),x2:px(scale.to),y1:0,y2:h,stroke:'#24745d','stroke-opacity':'.3'}));
 const ax=px(ancestor),ay=49;
 if(group.age.low!==null){
  const l=px(historicalYear(group.age.high)),r=px(historicalYear(group.age.low));
  svg.append(svgShape('line',{x1:l,x2:r,y1:ay,y2:ay,stroke:'#b98635','stroke-width':12,'stroke-opacity':'.28','stroke-linecap':'round'}));
  for(const x of [l,r])svg.append(svgShape('line',{x1:x,x2:x,y1:ay-6,y2:ay+6,stroke:'#a9782b','stroke-width':1.5}));
 }
 function branch(year,y,color){
  const x=px(year),d=x-ax;
  svg.append(svgShape('path',{d:'M '+ax+' '+ay+' C '+(ax+d*.46)+' '+ay+' '+(ax+d*.57)+' '+y+' '+x+' '+y,fill:'none',stroke:color,'stroke-width':2.8,'stroke-linecap':'round','vector-effect':'non-scaling-stroke'}));
 }
 branch(scale.to,116,'#16847f');
 for(const [i,p] of dated.entries())branch(p.date,174+i*66,'#78869f');
 plot.append(svg);
 function node(year,y,kind,title,sub,person){
  const marker=el(person?'a':'div','history-node '+kind+(xp(year)>62?' history-left':''));
  marker.style.left=xp(year)+'%';marker.style.top=y+'px';
  const dot=el('span','history-dot');
  if(person?.photo){const img=el('img');img.src=person.photo;img.alt='';img.loading='lazy';img.onerror=()=>{img.remove();dot.textContent=label(person).slice(0,1)};dot.append(img)}
  else dot.textContent=kind==='history-ancestor'?'✦':kind==='history-user'?'Y':label(person).slice(0,1);
  if(kind==='history-user')dot.textContent=dnaType==='Y'?'Y':'mt';
  const textBox=el('span','history-node-text');textBox.append(el('strong','',title),el('small','',sub));marker.append(dot,textBox);
  if(person)marker.href='#kin-person-'+person.id;plot.append(marker);
 }
 node(ancestor,ay,'history-ancestor',group.name,tr('Общий предок · ','Shared ancestor · ')+'≈ '+calendarLabel(ancestor));
 node(scale.to,116,'history-user',userLine,tr('Ваша линия · сегодня','Your lineage · today'));
 for(const [i,p] of dated.entries())node(p.date,174+i*66,'history-person',label(p.person),years(p.person)||calendarLabel(p.date),p.person);
 canvas.append(plot);scroller.append(canvas);section.append(scroller);
 if(undated.length){
  const extra=el('div','history-undated');extra.append(el('span','',tr('Без однозначной даты на шкале:','Without an unambiguous date on the timeline:')));
  for(const p of undated){const a=el('a','timeline-person',label(p));a.href='#kin-person-'+p.id;extra.append(a)}section.append(extra);
 }
 const provenance=el('div','history-provenance',ageProvenance(group));const source=sourceLink(group);if(source)provenance.append(source);section.append(provenance);return section;
}
function appendUndated(entries,userLine){
 const groups=new Map();
 for(const entry of entries){const key=entry.match.shared; if(!groups.has(key))groups.set(key,[]);groups.get(key).push(entry.match)}
 for(const [name,matches] of groups){
  const section=el('section','history-group');
  section.append(el('strong','',name+' · '+tr(matches[0].broad?'Широкая гаплогруппа':'Общий узел без датировки',matches[0].broad?'Broad haplogroup':'Undated shared node')));
  section.append(el('p','timeline-empty',tr('Ваша линия: ','Your lineage: ')+userLine));
  const links=el('div','history-undated');
  for(const match of matches){const a=el('a','timeline-person',label(match.person));a.href='#kin-person-'+match.person.id;links.append(a)}
  section.append(links);timeline.append(section);
 }
}
function renderTimeline(entries,userLine){
 timeline.replaceChildren();timeline.hidden=true;
 const groups=timelineGroups(entries);
 if(!entries.length)return;
 timeline.hidden=false;
 const head=el('div','timeline-heading');
 const title=el('div');title.append(el('div','timeline-eyebrow',tr('ВАША ГЕНЕТИЧЕСКАЯ ИСТОРИЯ','YOUR GENETIC HISTORY')),el('h3','',tr('Возраст общих предков','Shared ancestor ages')));
 head.append(title,el('span','timeline-user',userLine));timeline.append(head);
 if(!groups.length){timeline.append(el('p','timeline-empty',tr('Для найденных совпадений подтверждённая датировка общего узла недоступна. Ниже — сопоставление без временной шкалы.','No confirmed shared-node age is available. The comparison below has no time scale.')));appendUndated(entries,userLine);return}
 timeline.append(el('p','timeline-intro',tr('От общего генетического узла — через исторические эпохи к известным людям и вашей линии.','From the shared genetic node through historical eras to notable people and your lineage.')));
 const legend=el('div','history-legend');
 for(const [cls,ru,en] of [['ancestor','Общий предок','Shared ancestor'],['range','Диапазон TMRCA','TMRCA range'],['user','Ваша линия','Your lineage'],['person','Известная персона','Notable person']]){
  const item=el('span');item.append(el('i','history-key-'+cls),el('span','',tr(ru,en)));legend.append(item);
 }
 timeline.append(legend);
 const scale=historicalScale(groups);
 for(const group of groups)timeline.append(epochChart(group,scale,userLine));
 const missing=entries.filter(x=>!x.match.broad&&!validAge(x.info?.age)).length;
 if(missing||entries.some(x=>x.match.broad))appendUndated(entries.filter(x=>x.match.broad||!validAge(x.info?.age)),userLine);
 timeline.append(el('p','timeline-note',tr('Эпохи условны (ориентир — Европа и Западная Евразия); ширина эпох адаптивная, шкала нелинейная. Календарная дата узла приблизительно пересчитана от 1950 г. (BP). Даты персон — из каталога, не обязательно даты рождения. Ветви показывают связь с общим узлом, а не документированное родословное дерево. TMRCA — статистическая оценка, не точная дата личного предка пары.','Era boundaries are illustrative (Europe and western Eurasia); era widths are adaptive and the scale is nonlinear. Node dates are approximately converted using 1950 CE (BP). Person dates come from the catalog and are not necessarily birth dates. Branches show a shared node, not a documented genealogy. TMRCA is a statistical estimate, not the exact date of a pair’s personal ancestor.')));
}
function renderMatch(match,ageInfo,userLine){
 const person=match.person,card=el('article','kin-card');
 card.tabIndex=0;card.id='kin-person-'+person.id;
 card.setAttribute('aria-label',`${t().open}: ${label(person)}`);
 card.addEventListener('click',event=>{if(event.target.closest('a,details,summary,button'))return;location.href=`person/${person.id}/`});
 card.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.target.closest('a,details,summary,button'))location.href=`person/${person.id}/`});
 const photo=person.photo?el('img','kin-photo'):el('span','kin-photo kin-initial',label(person).slice(0,1));
 if(person.photo){photo.src=person.photo;photo.alt='';photo.loading='lazy';photo.onerror=()=>{photo.onerror=null;photo.src=person.fallbackPortrait}}
 const body=el('div','kin-body'),head=el('div','kin-title');head.append(el('h3','',label(person)),el('span','kin-years',years(person)));body.append(head);
 for(const paragraph of person.biography?.[lang]||[translations[lang]?.[person.id]?.knownFor||person.knownFor])body.append(el('p','kin-known',paragraph));
 const relation=el('div','kin-relationship');
 const yPrefix=match.person.branch.match(/^[A-Z]+(?=-)/)?.[0];
 const shared=ageInfo?.branch||(dnaType==='Y'&&!match.broad&&yPrefix?yPrefix+'-':'')+match.shared;
 relation.append(el('div','kin-user-line',t().yourLine+': '+userLine));
 relation.append(el('div','kin-other-line',tr('Линия персоны','Person’s lineage')+': '+person.branch));
 if(match.partial)relation.append(el('p','kin-method',tr('Общий узел по опубликованному размещению; более близкий узел пока не установлен.','Shared node according to published placement; a closer node has not yet been established.')));
 relation.append(el('div','kin-common-line',(match.broad?t().broadShared:t().shared)+': '+shared));
 if(!match.broad){
  const age=validAge(ageInfo?.age),metric=el('div','kin-tmrca');
  metric.append(el('span','kin-age-label',tr('Возраст общего узла (TMRCA)','Age of the shared node (TMRCA)')));
  if(age){
   metric.append(el('strong','kin-age-number',ageText(age)));
   const range=ageRange(age);if(range)metric.append(el('span','kin-age-range',range));
   metric.append(el('small','kin-age-source',ageProvenance(ageInfo)));
  }else metric.append(el('span','kin-age-unavailable',t().missingAge));
  relation.append(metric);

 }
 if(person.reviewGrade==='C')relation.append(el('p','kin-method',tr('Спорная атрибуция; см. обоснование в карточке.','Disputed attribution; see the profile for evidence.')));
 body.append(relation);
 if(cardSource(match.anchorSource)){const a=el('a','',lang==='ru'?'Источник сопоставления ветви ↗':'Branch placement source ↗');a.href=match.anchorSource;a.target='_blank';a.rel='noopener noreferrer';relation.append(a)}
 
 const links=el('div','kin-links'),profile=el('a','',t().open);profile.href=`person/${person.id}/`;links.append(profile);
 const share=el('button','match-share-button',tr('Поделиться генетическим совпадением','Share genetic match'));share.type='button';share.onclick=async()=>{share.disabled=true;try{const age=!match.broad&&validAge(ageInfo?.age);await showMatchCard({lang,dna:dnaType==='Y'?'Y-ДНК / Y-DNA':'мтДНК / mtDNA',name:label(person),userLine,personLine:person.branch,shared,broad:!!match.broad,age:age?ageText(age):'',range:age?ageRange(age):''})}catch{share.textContent=tr('Не удалось создать PNG — повторить','Could not create PNG — retry')}finally{share.disabled=false}};links.append(share);
 body.append(links,window.HAPLO_CORRECTION_BUTTON({...person,name:translations[lang]?.[person.id]?.name||person.name},lang));card.append(photo,body);return card;
}
function resetResults(){shareLine.hidden=true;delete document.getElementById('test-offer').dataset.valid;document.getElementById('test-offer').hidden=true;timeline.replaceChildren();timeline.hidden=true;results.replaceChildren();summary.hidden=true;summary.replaceChildren();document.getElementById('results-count').textContent='';status.textContent=''}
function addMapLink(matches){
 const ids=[...new Set(matches.map(m=>m.person.id))],n=ids.filter(id=>mapIds.has(id)).length;
 if(!n)return;
 const a=el('a','kin-test-link',lang==='ru'?'Показать на карте ('+n+' из '+ids.length+') ↗':'Show on map ('+n+' of '+ids.length+') ↗');
 a.href='catalog.html?view=map&ids='+ids.join(',');results.prepend(a);
}
function chooseBranch(tree,nodes,query){
 document.getElementById('results-title').textContent=tr('Уточните ветвь','Choose a branch');
 status.textContent=tr('Маркер '+query+' встречается в нескольких ветвях. Выберите ту, у которой совпадает путь в вашем результате теста.','The marker '+query+' occurs on multiple branches. Choose the path shown in your test results.');
 for(const n of nodes){
  const button=el('button','branch-choice',tree.path(n).slice(-4).map(x=>x.name).join(' → '));
  button.type='button';
  button.onclick=()=>{input.value=n.name;search(n.name)};
  status.append(button);
 }
}
async function packageSearch(type,query,run){
 let tree,node,local=false;
 if(type==='Y'){
  const indexed=await lookup(query).catch(()=>null);
  if(run!==revision)return true;
  if(indexed?.nodes.length){
   tree=indexed.tree;local=true;
   if(indexed.nodes.length>1){chooseBranch(tree,indexed.nodes,query);return true}
   node=indexed.nodes[0];
  }
 }
 if(!node){
  tree=await loadTree(type);
  node=tree.resolve(query);
  if(type==='Y'&&(!node||tree.variantsFor(query.split('-').at(-1)).length>1)){
   const choices=await variantChoices(tree,query);
   if(run!==revision)return true;
   if(choices.length>1){chooseBranch(tree,choices,query);return true}
   node=choices[0];
  }
 }
 if(!node)return false;
 if(run!==revision)return true;
 const matches=exactMatches(tree,people,node);
 document.getElementById('results-title').textContent=t().yourLine+': '+node.name;
 document.getElementById('results-count').textContent=matches.length?t().found+': '+matches.length:'';
 summary.hidden=false;
 summary.append(el('strong','',t().chain+': '),el('span','',displayLineage(tree.path(node),type).join(' → ')));
 if(local){
  const geo=el('div','branch-geo');
  summary.append(geo);
  loadTree('Y').then(full=>{
   if(run!==revision)return;
   const source=full.resolve(node.name);
   if(source?.name===node.name)geo.innerHTML=distributionHTML(distribution(source,full.byId),lang);
  }).catch(()=>{});
 }else summary.insertAdjacentHTML('beforeend',distributionHTML(distribution(node,tree.byId),lang));
 status.textContent=matches.length?t().noPersonal:(type==='Y'?t().emptyY:t().emptyMt);
 if(type==='Y'&&matches.length){
  const top=matches[0],near=matches.filter(m=>m.depth===top.depth);
  const names=near.slice(0,3).map(m=>label(m.person)).join(', ')+(near.length>3?'…':'');
  const lead=el('div','nearest-branch');
  lead.append(el('strong','',tr('Ближайшая общая ветвь','Closest shared branch')+' · '+top.shared));
  lead.append(el('p','',names+(top.sharedYears!=null?' · '+ageText(nodeAge(top.sharedNode)):'')));
  if(top.sharedYears!=null)lead.append(el('small','',tr('Указан возраст общей ветви. По нему нельзя определить степень родства.','The age of the shared branch does not establish a degree of kinship.')));
  status.replaceChildren(lead);
 }
 const entries=matches.map(match=>({match,info:ageInfo({age:nodeAge(match.sharedNode),updated:tree.version},match.sharedNode.name,'https://ftdnastat.github.io/data/')})); 
 renderTimeline(entries,node.name);if(entries.length)document.dispatchEvent(new Event('found-line'));
 for(const entry of entries)results.append(renderMatch(entry.match,entry.info,node.name));addMapLink(matches);return true;
}
const shareLine=document.getElementById('share-line');
shareLine.onclick=async()=>{
 const url=location.href;
 if(navigator.share){
  try{await navigator.share({title:document.title,url});return}catch(e){if(e.name==='AbortError')return}
 }
 try{await navigator.clipboard.writeText(url);shareLine.textContent=tr('Ссылка скопирована','Copied')}
 catch{window.prompt(tr('Скопируйте ссылку','Copy link'),url)}
};
async function search(value){
 const id=revision+1;
 await runSearch(value);
 if(id!==revision||!document.getElementById('test-offer').dataset.valid)return;
 document.getElementById('test-offer').hidden=false;
 shareLine.hidden=false;
 shareLine.textContent=tr('Поделиться ссылкой на мою ветвь','Share my branch link');
}
// A cached chart is shown only for a unique exact name, never for a nearby match.
async function cachedDistribution(type,query,run){
 try{
  const response=await fetch('data/distributions.json');
  if(!response.ok)return;
  const cache=await response.json();
  if(run!==revision||summary.querySelector('.spread'))return;
  const token=query.toUpperCase().replace(/\*$/,'');
  const hits=Object.entries(cache.nodes).filter(([key,n])=>n&&key.startsWith(type+':')&&
   (n.name.toUpperCase()===token||(type==='Y'&&!token.includes('-')&&n.name.split('-').at(-1).toUpperCase()===token)));
  if(hits.length!==1)return;
  summary.hidden=false;
  summary.insertAdjacentHTML('beforeend',distributionHTML(hits[0][1],lang));
 }catch{}
}
async function runSearch(value){
 const run=++revision,query=String(value||'').trim();resetResults();
 const parsed=dnaType==='Y'?snpFromInput(query):mtClade(query);
 if(!parsed){status.textContent=dnaType==='Y'?t().invalidY:t().invalidMt;return}
 const offer=document.getElementById('test-offer');
 offer.dataset.valid='1';
 offer.querySelector('strong').textContent=tr('Хотите уточнить свою ветвь?', 'Want to refine your branch?');
 offer.querySelector('p').textContent=dnaType==='Y'?tr('Тест Y-ДНК исследует прямую отцовскую линию. Для него нужен образец мужчины этой линии.','A Y-DNA test requires a male sample from the direct paternal line.'):tr('Тест мтДНК исследует прямую материнскую линию. Его могут пройти и мужчины, и женщины.','An mtDNA test traces the direct maternal line for both women and men.');
 offer.querySelector('a').textContent=tr('Заказать ДНК-тест ↗','Order a DNA test ↗');
 offer.querySelector('[data-test-person]').textContent=tr('Хочу протестировать персону ↗','Suggest a person for testing ↗');
 history.replaceState(null,'',`?type=${dnaType.toLowerCase()}&clade=${encodeURIComponent(dnaType==='Y'?parsed.input:parsed)}`);
 // U3b3c1 and its two documented YFull descendants are not present in the bundled FTDNA mt tree.
 if(dnaType==='MT'&&/^U3B3C1(?:A1?)?$/.test(parsed)){
  const matches=people.filter(p=>p.type==='MT'&&p.branch==='U3b3c1').map(person=>({person,shared:'U3b3c1',anchorSource:'https://www.yfull.com/mtree/U3b3c1/'}));
  if(matches.length){
   const info={branch:'U3b3c1',age:{mean:2700,low:null,high:null},url:'https://www.yfull.com/mtree/U3b3c1/',updated:'2026-12-08'};
   document.getElementById('results-title').textContent=t().yourLine+': '+parsed;
   document.getElementById('results-count').textContent=t().found+': '+matches.length;
   status.textContent=tr('Общий узел по YFull MTree. Реконструкции спорных линий отмечены отдельно; прямое совпадение не доказывает близкого родства.','Shared node in YFull MTree. Disputed reconstructed lines are marked; a shared haplogroup does not prove close kinship.');
   summary.hidden=false;summary.append(el('strong','',t().chain+': '),el('span','','U → U3 → U3b → U3b3 → U3b3c → U3b3c1'));
   const entries=matches.map(match=>({match,info}));renderTimeline(entries,parsed);if(entries.length)document.dispatchEvent(new Event('found-line'));
 for(const entry of entries)results.append(renderMatch(entry.match,entry.info,parsed));addMapLink(matches);return;
  }
 }
 status.textContent=t().loading;
 try{if(await packageSearch(dnaType,dnaType==='Y'?parsed.input:parsed,run))return}catch{}
 if(run!==revision)return;
 cachedDistribution(dnaType,dnaType==='Y'?parsed.input:parsed,run);
 if(dnaType==='MT'){
  const found=findMtKin(people,parsed);document.getElementById('results-title').textContent=`${t().yourLine}: ${parsed}`;
  document.getElementById('results-count').textContent=found.matches.length?`${t().found}: ${found.matches.length}`:'';
  if(!found.matches.length){status.textContent=t().emptyMt;return}
  status.textContent=t().loading;
  const mtUrl=urlFor(found.shared.toLowerCase(),'mt-clade');
  const mtPage=await cladePage(found.shared.toLowerCase(),'mt-clade').catch(()=>null);
  if(run!==revision)return;
  status.textContent=t().mtResult;
  const node=mtPage?.path?.at(-1)?.name||found.shared;
  const info=ageInfo(mtPage,node,mtUrl);
  const entries=found.matches.map(match=>({match:{...match,shared:found.shared},info}));
  renderTimeline(entries,parsed);
  if(entries.length)document.dispatchEvent(new Event('found-line'));
 for(const entry of entries)results.append(renderMatch(entry.match,entry.info,parsed));
  addMapLink(found.matches);
  return;
 }
 status.textContent=t().loading;let page=null,sourceIssue=null;
 const paths=(await kinPathsPromise).records||{};
 try{
  const letter=parsed.snp[0].toLowerCase();
  if(!searchCache.has(letter))searchCache.set(letter,fetch(`${base}/search/clade-${letter}.json`,{signal:AbortSignal.timeout(12000)}).then(r=>{if(!r.ok)throw Error(`HTTP ${r.status}`);return r.json()}).catch(e=>{searchCache.delete(letter);throw e}));
  const hit=exactClade(await searchCache.get(letter),parsed);
  if(hit)page={slug:hit[1],...(await cladePage(hit[1]))};else sourceIssue='unresolved';
 }catch{sourceIssue='sourceError'}
 if(!page&&parsed.prefix){
  const slug=parsed.prefix[0].toLowerCase()+'-'+parsed.snp.toLowerCase();
  const direct=await cladePage(slug).catch(()=>null);
  if(direct?.path?.at(-1)?.name.toUpperCase()===slug.toUpperCase())page={slug,...direct};
 }
 if(!page)page=lookupSnapshot(await snapshotPromise,parsed)||lookupCatalogPath(paths,parsed);
 if(page){sourceIssue=null;parsed.snp=page.path.at(-1)?.snp||parsed.snp}
 if(run!==revision)return;
 // The terminal path node lacks an age in FTDNAStat navigation: fill it from the explicit TMRCA.
 if(page?.path?.length&&validAge(page.age))page={...page,path:page.path.map((node,i)=>i===page.path.length-1?{...node,years:page.age.mean}:node)};
 let reviewed=findCatalogKin(people,parsed.snp,page?.path||[],paths);
 if(!reviewed.length&&page?.path?.length){
  const distant=findCatalogKin(people,parsed.snp,page.path,paths,Infinity);
  if(distant.length){const nearest=distant[0].depth;reviewed=distant.filter(m=>m.depth===nearest);}
 }
 const broad=reviewed.length?{matches:[]}:findBroadYKin(people,parsed.input,page?.path||[]);
 const matches=reviewed.length?reviewed:broad.matches;
 document.getElementById('results-title').textContent=`${t().yourLine}: ${parsed.input}`;
 document.getElementById('results-count').textContent=matches.length?`${t().found}: ${matches.length}`:'';
 if(page?.path?.length){summary.hidden=false;summary.append(el('strong','',t().chain+': '),el('span','',displayLineage(page.path,'Y').join(' → ')));if(page.updated)summary.append(el('small','',`${t().asOf}: ${page.updated}${page.snapshot?' · '+tr('сохранённая копия','saved copy'):''}`))}
 status.textContent=broad.matches.length?t().broad:sourceIssue?t()[sourceIssue]:reviewed.length?t().noPersonal:t().emptyY;
 if(!matches.length)return;
 const ages=new Map();for(const match of reviewed){const crumb=page?.path?.find(x=>x.snp===match.shared);if(!crumb)continue;const slug=crumb.url?.split('/').filter(Boolean).at(-1)||page.slug;if(!ages.has(match.shared))ages.set(match.shared,slug===page.slug?Promise.resolve(page):cladePage(slug).catch(()=>null))}
 const resolved=new Map(await Promise.all([...ages].map(async ([s,p])=>[s,await p])));if(run!==revision)return;
 const entries=matches.map(match=>{
  const data=resolved.get(match.shared),crumb=page?.path?.find(x=>x.snp===match.shared);
  const info=crumb&&!match.broad?ageInfo(data,crumb.name,crumb.url||urlFor(page.slug),crumb.years):null;
  if(info?.rounded&&!data){info.updated=page.updated;info.snapshot=!!page.snapshot}
  return {match,info};
 });
 renderTimeline(entries,parsed.input);
 if(entries.length)document.dispatchEvent(new Event('found-line'));
 for(const entry of entries)results.append(renderMatch(entry.match,entry.info,parsed.input));
 addMapLink(matches);
}
form.addEventListener('submit',event=>{event.preventDefault();search(input.value)});
document.querySelectorAll('[data-example]').forEach(button=>button.addEventListener('click',()=>{input.value=button.dataset.example;search(input.value)}));
document.querySelectorAll('[data-lang]').forEach(button=>button.addEventListener('click',()=>{lang=button.dataset.lang;localStorage.setItem('haplo-lang',lang);localize();if(input.value.trim())search(input.value)}));
document.querySelectorAll('[data-dna-type]').forEach(button=>button.addEventListener('click',()=>{dnaType=button.dataset.dnaType;revision++;input.value='';resetResults();history.replaceState(null,'',`?type=${dnaType.toLowerCase()}`);localize()}));
localize();const initial=new URLSearchParams(location.search).get('clade');if(initial){input.value=initial;search(initial)}
else{
 const draft=new URLSearchParams(location.hash.slice(1)).get('input');
 if(draft&&draft.length<=40){
  input.value=draft;history.replaceState(null,'',location.pathname+location.search);input.focus();
 }
}

