import {normalize,suggestions} from './lookup.js?v=20';
import {cardSource} from './card-sources.js';
const people=window.HAPLO_DISPLAY_RECORDS||[], translations=window.HAPLO_TRANSLATIONS||{};
const view=new URLSearchParams(location.search).get('view');
const mapMode=view==='map';
let emptyTimer;
if(mapMode)await import('./vendor/leaflet/leaflet.js');
// Keep old collection bookmarks working by showing the people catalog.
if(view==='collections'){const url=new URL(location.href);url.searchParams.delete('view');history.replaceState(null,'',url);}
import {places} from './map-places.js?v=molgen-17';
import {birthYear,groupKey,groupColor,countryKey,countryName,matchesMap,clusterPoints,mapDnaMode,clusterGroups,mapYears,formatMapYear} from './map-core.js?v=molgen-17';
const labels={ru:{home:'Главная',mine:'Моя линия',tree:'Древо',people:'Персоны',map:'Карта',all:'Все известные личности',science:'Учёные',russia:'Россия и российская история',politics:'Политики',arts:'Творческие люди',history:'Исторические личности',other:'Другие',title:'Коллекции персон',mapTitle:'Карта известных людей',intro:'Найдите персону по профессии, имени или генетической ветви.',mapIntro:'Места рождения, находок и другие связи с местностью. Координаты приблизительные. Нажмите на метку, чтобы увидеть записи.',note:'Коллекции предварительно составлены по описаниям каталога; одна персона может входить в несколько коллекций. Одна персона может иметь две записи (Y-ДНК и мтДНК). Числа отражают состав каталога, а не частоту гаплогрупп в населении. † — предикция или спорная атрибуция; * — дочерняя ветвь не установлена в источнике.',mapNote:'Место находки не указывает на место рождения.',search:'Имя или субклад',source:'Источник места',empty:'Нет записей по фильтру',count:'Записей',fallback:'Карта недоступна, смотрите список мест.'},en:{home:'Home',mine:'My lineage',tree:'Tree',people:'People',map:'Map',all:'All notable people',science:'Scientists',russia:'Russia and Russian history',politics:'Politicians',arts:'Arts and culture',history:'Historical figures',other:'Other',title:'People collections',mapTitle:'Notable people map',intro:'Explore by occupation, name or genetic branch.',mapIntro:'Birthplaces, findspots and other geographic ties. Coordinates are approximate. Select a marker for details.',note:'Preliminary collections based on catalog descriptions; people can belong to several collections. A person may have two records (Y-DNA and mtDNA). Counts describe the catalog, not population frequencies. † — prediction or disputed attribution; * — no downstream branch established in the source.',mapNote:'A findspot does not establish a birthplace.',search:'Name or subclade',source:'Location source',empty:'No matching records',count:'Records',fallback:'Map unavailable; see the list of places.'}};
let lang=localStorage.getItem('haplo-lang')==='en'?'en':'ru',category=(['science','russia','politics','arts','history','other'].includes(new URLSearchParams(location.search).get('category'))?new URLSearchParams(location.search).get('category'):'all'),map,layer,initialMap=true,visibleRows=[];
const locById=new Map(places.map(x=>[x.id,x]));
const idsParam=new URLSearchParams(location.search).get('ids');
let kinIds=idsParam===null?null:new Set(idsParam.split(',').filter(x=>/^\d+$/.test(x)).map(Number));
let mapDna=mapDnaMode(new URLSearchParams(location.search).get('dna'),people,kinIds),mapGroup='';
let markerById=new Map(),pendingFocus=null;
const maxYear=new Date().getFullYear(),years=mapYears(people,maxYear),lastYearIndex=years.length-1;
const mapCopy={ru:{country:'Страна или территория',allCountries:'Все территории',group:'Гаплогруппа',allGroups:'Все гаплогруппы',time:'До года включительно',allYears:'Все годы',reset:'Сбросить фильтры',coverage:'Покрытие карты',records:'ДНК-записей',locations:'Мест',geoSource:'Координаты',profile:'Карточка персоны',kin:'На карте показаны результаты раздела «Моя линия», с известными координатами. Общая гаплогруппа сама по себе не доказывает близкого родства.',clearKin:'Показать всех',zoom:'Приблизить группу',mixed:'Несколько гаплогрупп',unknown:'Год рождения неизвестен'},en:{country:'Country or territory',allCountries:'All territories',group:'Haplogroup',allGroups:'All haplogroups',time:'Through year',allYears:'All years',reset:'Reset filters',coverage:'Map coverage',records:'DNA records',locations:'Locations',geoSource:'Coordinates',profile:'Person profile',kin:'Map shows results of My lineage with known locations. A shared haplogroup alone does not establish close kinship.',clearKin:'Show everyone',zoom:'Zoom to group',mixed:'Multiple haplogroups',unknown:'Birth year unknown'}};
const $=id=>document.getElementById(id);
function el(tag,txt){const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;return n}
function localized(p){return {...p,...translations[lang]?.[p.id]}}
function tags(p){const v=[p.knownFor,translations.ru?.[p.id]?.knownFor,translations.en?.[p.id]?.knownFor,p.biography?.ru?.[0],p.biography?.en?.[0]].filter(Boolean).join(' ');const t=[];
if(/scientist|physicist|chemist|mathematician|biologist|astronomer|geneticist|researcher|inventor|уч[её]н|физик|химик|математик|биолог|астроном|генетик|изобретател/iu.test(v))t.push('science');
if(/Russian|Russia|российск|русск|России|Российской империи/iu.test(v))t.push('russia');
if(/politic|president|prime minister|senator|legislator|statesman|government|политик|политическ|президент|государственн|министр|сенатор/iu.test(v))t.push('politics');
if(/actor|actress|singer|musician|composer|writer|poet|artist|director|novelist|painter|performer|акт[её]р|актрис|пев|музыкант|композитор|писател|поэт|художник|режисс[её]р/iu.test(v))t.push('arts');
if(/king|queen|emperor|empress|dynasty|pharaoh|monarch|medieval|ancient|корол|император|цариц|царь|династи|фараон|средневеков|древн/iu.test(v))t.push('history');
return t.length?t:['other']}
function sourceLink(url,label){if(!cardSource(url))return document.createDocumentFragment();const a=el('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a}
function profileLink(p,label){const a=el('a',label);a.href='person/'+p.id+'/';return a}
function selectOptions(node,rows,first){const old=node.value;node.replaceChildren(new Option(first,''),...rows.map(([key,label])=>new Option(label,key)));if(rows.some(([key])=>key===old))node.value=old}
const inMode=p=>mapDna==='ALL'||p.type===mapDna;
function dnaLabel(key){
 return key.split(':')[1];
}
function lineageLabel(key){
 return key.startsWith('Y:')?bilingual('Отцовская линия','Paternal line'):bilingual('Материнская линия','Maternal line');
}
const locationFilter=$('map-location');
const requestedLocation=new URLSearchParams(location.search).get('location');
if(['capital','located'].includes(requestedLocation))locationFilter.value=requestedLocation;
locationFilter.onchange=()=>{
 const url=new URL(location.href);
 if(locationFilter.value==='all')url.searchParams.delete('location');
 else url.searchParams.set('location',locationFilter.value);
 history.replaceState(null,'',url);initialMap=true;render();
};
const kindNames={
 birth:['Место рождения','Birthplace'],find:['Место находки','Findspot'],
 family:['Земли рода','Family lands'],origin:['Связь с регионом','Regional tie'],
 burial:['Место захоронения','Burial place'],relic:['Место хранения реликвии','Relic location']
};
const capitalReasons={
 family:['по связи рода со страной','family association'],
 link:['по биографии или месту деятельности','biographical tie'],
 country:['известна только страна','only the country is known'],
 realm:['по территории исторического государства','historical territory'],
 project:['по стране проекта, происхождение неизвестно','project country only, origin unknown'],
 territory:['по принадлежности территории','territorial affiliation'],
 uncertain:['страна предположительна','country uncertain'],
 conflict:['в источниках есть расхождения','conflicting sources']
};
function locationText(loc){
 const i=lang==='ru'?0:1;
 if(loc.kind==='capital')return ['Условная столица','Capital placeholder'][i]+': '+loc[lang]+' ('+capitalReasons[loc.basis][i]+')';
 let note='';
 if(loc.precision==='region')note=[' (примерный район)',' (approximate area)'][i];
 if(['probable','uncertain'].includes(loc.precision)&&!/предположительно|probabl/i.test(loc[lang]))note=[' (предположительно)',' (tentative)'][i];
 if([480,541,522].includes(loc.id))note+=[' · идентификация предварительная',' · tentative identification'][i];
 if(loc.id===123)note+=[' · генетическая связь не подтверждена',' · genetic link unconfirmed'][i];
 return kindNames[loc.kind][i]+': '+loc[lang]+note;
}
function placeSource(loc,label){
 return sourceLink(loc.source,loc.kind==='capital'?(lang==='ru'?'Основание привязки ↗':'Reference ↗'):label);
}
function popupPlace(loc){
 const node=el('p',locationText(loc));
 if(loc.kind==='capital')node.className='is-capital';
 return node;
}
function modeRows(){return people.filter(p=>inMode(p)&&locById.has(p.id))}
function mapControls(){
 const ru=lang==='ru';
 $('map-location-label').textContent=ru?'Привязка':'Location type';
 const choices=ru?['Все записи','Без условных столиц','Только условные столицы']:['All records','Exclude capital placeholders','Capital placeholders only'];
 Array.from(locationFilter.options).forEach((o,i)=>o.textContent=choices[i]);
 $('capital-note').hidden=locationFilter.value==='located';
 $('capital-note').textContent=ru?'Оранжевый пунктир означает, что среди записей есть условные метки. Если место неизвестно, запись показана в современной столице. Основание указано в карточке.':'An orange dashed outline marks groups containing placeholders. Records without a known location appear at a modern capital. See each card for details.';

 const m=mapCopy[lang];
 $('map-tools').hidden=!mapMode;$('map-legend').hidden=!mapMode;$('map-dna-switch').hidden=!mapMode;$('dna').hidden=mapMode;
 if(!mapMode)return;
 $('map-dna-switch').setAttribute('aria-label',lang==='ru'?'Тип ДНК':'DNA type');
 $('map-dna-switch').querySelectorAll('button').forEach(b=>{b.textContent=b.dataset.mapDna==='ALL'?bilingual('Все','All'):b.dataset.mapDna==='Y'?bilingual('Отцовская','Paternal'):bilingual('Материнская','Maternal');b.setAttribute('aria-pressed',String(b.dataset.mapDna===mapDna))});
 $('country-label').textContent=m.country;$('map-reset').textContent=m.reset;
 const countries=new Map();for(const p of modeRows()){const loc=locById.get(p.id);countries.set(countryKey(loc),countryName(loc,lang))}
 selectOptions($('country'),[...countries].sort((a,b)=>a[1].localeCompare(b[1],lang)),m.allCountries);
 const slide=$('birth-to'),year=years[Number(slide.value)];$('time-label').textContent=year===maxYear?m.allYears:m.time+' '+formatMapYear(year,lang);slide.setAttribute('aria-valuetext',$('time-label').textContent);$('time-start').textContent=formatMapYear(years[0],lang);$('time-end').textContent=formatMapYear(maxYear,lang);
 $('kin-notice').hidden=!kinIds;$('kin-notice').replaceChildren();if(kinIds){const clear=el('button',m.clearKin);clear.type='button';clear.onclick=()=>{kinIds=null;const u=new URL(location.href);u.searchParams.delete('ids');history.replaceState(null,'',u);initialMap=true;render()};$('kin-notice').append(el('span',m.kin+' '),clear)}
}
function drawLegend(){
 const legend=$('map-legend'),m=mapCopy[lang];legend.replaceChildren();
 const title=el('span',m.group+':');title.className='legend-title';legend.append(title);
 const all=el('button',lang==='ru'?'Все':'All');all.className='legend-all';all.type='button';all.setAttribute('aria-pressed',String(!mapGroup));all.onclick=()=>{mapGroup='';render()};legend.append(all);
 for(const key of [...new Set(people.filter(inMode).map(groupKey))].sort()){
  const b=el('button',dnaLabel(key));b.type='button';b.style.setProperty('--group-color',groupColor(key));b.setAttribute('aria-pressed',String(key===mapGroup));b.title=lineageLabel(key);b.setAttribute('aria-label',m.group+' '+dnaLabel(key)+', '+b.title);if(mapGroup&&mapGroup!==key)b.classList.add('is-muted');b.onclick=()=>{mapGroup=mapGroup===key?'':key;render()};legend.append(b);
 }
}
function groupChip(p){const chip=el('span',dnaLabel(groupKey(p)));chip.className='map-group-chip';chip.title=lineageLabel(groupKey(p));chip.style.setProperty('--group-color',groupColor(groupKey(p)));return chip}
function locationIcon(){const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true');const path=document.createElementNS(icon.namespaceURI,'path');path.setAttribute('d','M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z');icon.append(path);return icon}
function focusPerson(p,loc){
 if(!map)return;pendingFocus=p.id;map.setView([loc.lat,loc.lon],Math.max(7,map.getZoom()),{animate:false});if(pendingFocus!==null)drawMarkers();$('world-map').scrollIntoView({behavior:'smooth',block:'center'});
}
function mapPersonCard(p,loc){
 const v=localized(p),m=mapCopy[lang],t=labels[lang],card=el('article');card.className='map-person-card';card.dataset.personId=p.id;
 const top=el('div');top.className='map-person-top';const portrait=el('div',v.name.split(/\s+/).slice(0,2).map(x=>x[0]).join(''));portrait.className='map-portrait';
 if(p.photo&&p.photoKind!=='illustration'){const img=el('img');img.src=p.photo;img.alt=v.name;img.loading='lazy';img.onerror=()=>img.remove();portrait.append(img)}
 const info=el('div');info.className='map-person-info';const name=el('h3');name.append(profileLink(p,v.name));const years=el('small',p.years||m.unknown);years.className='map-person-years';const role=el('p',v.knownFor||'');role.className='map-person-role';info.append(name,years,role);top.append(portrait,info);
 const place=el('div');place.className='map-person-place';if(loc?.kind==='capital')place.classList.add('is-capital');if(loc)place.append(locationIcon(),el('span',locationText(loc)));
 const dna=el('div');dna.className='map-person-genetics';const branch=el('span',window.HAPLO_SUBCLADE_LABEL(p,lang));branch.className='map-person-branch';dna.append(groupChip(p),branch);
 const evidence=el('small',window.HAPLO_REVIEW_STATUS?.(p.reviewGrade,lang)||v.status||'');evidence.className='map-person-evidence';
 const actions=el('div');actions.className='map-person-actions';const open=profileLink(p,lang==='ru'?'Подробнее →':'Profile →');open.className='map-profile-button';actions.append(open,window.HAPLO_CORRECTION_BUTTON({...p,name:v.name},lang));
 if(map&&loc){const focus=el('button',lang==='ru'?'На карте':'On map');focus.type='button';focus.onclick=()=>focusPerson(p,loc);actions.append(focus)}
 const sources=el('div');sources.className='map-person-sources';if(loc)sources.append(placeSource(loc,lang==='ru'?'Источник места ↗':'Location source ↗'));if(loc?.geoSource)sources.append(sourceLink(loc.geoSource,m.geoSource+' ↗'));
 card.append(top);if(loc)card.append(place);card.append(dna);const status=el('div');status.className='map-person-status';status.append(evidence);if(p.genopoiskTested){const badge=el('div',lang==='ru'?'Протестированы в Генопоиске':'Tested by Genopoisk');badge.className='genopoisk-badge';status.append(badge)}card.append(status,trust(p),actions);if(sources.childElementCount)card.append(sources);return card;
}
function personPopup(p,loc){const v=localized(p),m=mapCopy[lang],t=labels[lang],article=el('article');
 if(p.photo&&p.photoKind!=='illustration'){const img=el('img');img.src=p.photo;img.alt='';img.loading='lazy';img.onerror=()=>img.remove();article.append(img)}
 article.append(el('strong',v.name),el('p',p.years||m.unknown),popupPlace(loc),el('p',[...new Set([dnaLabel(groupKey(p)),window.HAPLO_SUBCLADE_LABEL(p,lang)])].join(' · ')),el('p',window.HAPLO_REVIEW_STATUS?.(p.reviewGrade,lang)||v.status||''),profileLink(p,m.profile),placeSource(loc,t.source));if(loc.geoSource)article.append(sourceLink(loc.geoSource,m.geoSource));article.append(window.HAPLO_CORRECTION_BUTTON({...p,name:v.name},lang));return article
}
function drawMarkers(){if(!layer)return;layer.clearLayers();markerById.clear();const m=mapCopy[lang];
 const clusters=clusterPoints(visibleRows,loc=>map.project([loc.lat,loc.lon],map.getZoom()),68);
 for(const cluster of clusters){const items=cluster.items,groups=clusterGroups(items),mixed=groups.length>1;
 const pill=el('span');pill.className='marker-pill';
 if(items.some(({loc})=>loc.kind==='capital'))pill.classList.add('has-capital');
 if(pendingFocus!==null)items.sort((a,b)=>Number(b.p.id===pendingFocus)-Number(a.p.id===pendingFocus));
 const label=el('span');label.className='marker-label';
 if(mixed){label.classList.add('marker-mixed');label.textContent=String(items.length);const stripe=el('span');stripe.className='marker-stripe';for(const [key,n] of groups){const part=el('i');part.style.background=groupColor(key);part.style.flex=String(n);stripe.append(part)}pill.append(label,stripe)}
 else {label.style.background=groupColor(groups[0][0]);label.append(document.createTextNode(dnaLabel(groups[0][0])));if(items.length>1)label.append(el('small','· '+items.length));pill.append(label)}
 const width=mixed?42:Math.max(34,label.textContent.length*7+12),height=mixed?34:27;
 const icon=L.divIcon({className:'geo-marker',html:pill,iconSize:[width,height],iconAnchor:[width/2,height/2]});
 const popup=el('div');popup.className='geo-popup';
 const unique=new Set(items.map(({loc})=>loc.lat+','+loc.lon));
 if(unique.size>1&&map.getZoom()<14){const b=el('button',m.zoom);b.type='button';b.onclick=()=>{map.closePopup();map.setView([cluster.lat,cluster.lon],Math.min(14,map.getZoom()+2))};popup.append(b)}
 for(const {p,loc} of items)popup.append(personPopup(p,loc));
 const marker=L.marker([cluster.lat,cluster.lon],{icon,title:items.length===1?localized(items[0].p).name:groups.map(([k,n])=>dnaLabel(k)+': '+n).join(', '),alt:items.length===1?localized(items[0].p).name:String(items.length)+' '+m.records}).bindPopup(popup,{maxWidth:320}).addTo(layer);
 for(const {p} of items)markerById.set(p.id,marker);
 }
 if(pendingFocus!==null&&markerById.has(pendingFocus)){markerById.get(pendingFocus).openPopup();pendingFocus=null}
}
import {evidence as assess,methods,levels} from './evidence.js';
import {paths} from './tree-paths.js?v=audit-15';
const directory=$('directory'), updated=directory.dataset.date;
const proof=new Map(people.map(p=>[p.id,assess(p,{...p,...translations.ru[p.id]})]));
const bilingual=(ru,en)=>lang==='ru'?ru:en;
const filters={};
const panel=$('refine'), controls=panel.querySelector('div');
const occupations={
 writer:['Писатели и поэты','Writers and poets',/писател|поэт|романист|writer|poet|novelist/i],
 ruler:['Монархи','Monarchs',/император|корол[ьяе]|царь|царица|emperor|queen|\bking\b/i],
 military:['Военачальники','Military leaders',/полковод|генерал|адмирал|военачальник|general\b|admiral|commander/i],
 artist:['Музыканты','Musicians',/музыкант|композитор|певец|певица|musician|singer|composer/i],
 screen:['Кино и театр','Film and theatre',/акт[её]р|режисс[её]р|актрис|actor|actress|filmmaker/i],
 sport:['Спортсмены','Athletes',/спортсмен|футболист|теннисист|бокс[её]р|athlete|football|boxer/i]
};
const eras={old:['До 500 г.','Before 500'],middle:['500–1499','500–1499'],early:['1500–1799','1500–1799'],xix:['1800–1899','1800–1899'],modern:['С 1900 г.','1900 onwards'],unknown:['Год неизвестен','Unknown year']};
function era(y){return y===null?'unknown':y<500?'old':y<1500?'middle':y<1800?'early':y<1900?'xix':'modern'}
const fields={group:['Гаплогруппа','Haplogroup'],place:['Страна на карте','Map country'],era:['Год рождения','Birth year',eras],role:['Род занятий','Occupation',occupations],level:['Достоверность','Evidence level',levels],method:['Основание','Method',methods],order:['Сортировка','Sort by',{az:['По имени','Name'],early:['Сначала ранние','Earliest first'],late:['Сначала поздние','Latest first'],group:['По гаплогруппе','Haplogroup']}]};
if(!mapMode){
 import('./compare.js?v=16').then(()=>{$('compare-panel').hidden=lang!=='ru'}).catch(()=>{});
 panel.hidden=false;panel.open=matchMedia('(min-width: 850px)').matches;
 for(const k of Object.keys(fields)){
  const label=el('label'),select=el('select');select.id='by-'+k;
  filters[k]=select;select.onchange=render;label.append(el('span'),select);controls.append(label);
 }
 const clear=el('button');clear.type='button';clear.onclick=()=>{
  for(const s of Object.values(filters))s.value='';
  $('filter').value=$('dna').value='';category='all';history.replaceState(null,'',location.pathname);render();
 };controls.append(clear);
}
let panelLang;
function setupFilters(){
 if(mapMode||panelLang===lang)return;
 panelLang=lang;
 $('compare-panel').hidden=lang!=='ru'||!$('compare-options').children.length;
 panel.querySelector('summary').textContent=bilingual('Фильтры и сортировка','Filters and sorting');
 controls.querySelector('button').textContent=bilingual('Сбросить всё','Reset all');
 for(const [k,s] of Object.entries(filters)){
  const [ru,en,opts]=fields[k];s.previousSibling.textContent=bilingual(ru,en);
  const choices=opts?Object.entries(opts).map(([key,val])=>[key,bilingual(...val)]):
    [...new Map(people.map(p=>{const l=locById.get(p.id);return k==='group'?[p.group,p.group]:[countryKey(l),countryName(l,lang)]}))]
    .sort((a,b)=>a[1].localeCompare(b[1],lang,{numeric:true}));
  selectOptions(s,choices,k==='order'?bilingual('Как в каталоге','Default'):bilingual('Все','All'));
 }
}
function refine(rows){
 const f=Object.fromEntries(Object.entries(filters).map(([k,s])=>[k,s.value]));
 const out=rows.filter(p=>{
  const e=proof.get(p.id);
  return (!f.group||p.group===f.group)&&(!f.place||countryKey(locById.get(p.id))===f.place)&&
   (!f.era||era(birthYear(p.years))===f.era)&&(!f.method||f.method===e.method)&&(!f.level||f.level===e.level)&&
   (!f.role||occupations[f.role][2].test([p.knownFor,translations.ru[p.id]?.knownFor].join(' ')));
 });
 if(f.order)out.sort((a,b)=>{
  if(f.order==='group')return a.group.localeCompare(b.group,lang,{numeric:true});
  if(f.order==='az')return localized(a).name.localeCompare(localized(b).name,lang);
  const x=birthYear(a.years),y=birthYear(b.years);
  return x===null||y===null?Number(x===null)-Number(y===null):(x-y)*(f.order==='early'?1:-1);
 });
 return out;
}
function trust(p){
 const e=proof.get(p.id),block=el('div');block.className='proof';
 const badge=el('span',bilingual(...levels[e.level]));badge.className=e.level;
 block.append(badge,el('span',bilingual(...methods[e.method])),sourceLink(p.urls.find(cardSource),bilingual('Источник ДНК ↗','DNA source ↗')),el('small',bilingual('Каталог на ','Catalog as of ')+updated));
 if(p.contextRu)block.append(el('small',bilingual('Пояснение атрибуции — в карточке','Attribution context in profile')));
 if(/\*$/.test(window.HAPLO_SUBCLADE_LABEL(p,lang)))block.append(el('small',bilingual('* — дочерняя ветвь не установлена в источнике.','* — no downstream branch established in the source.')));
 return block;
}
function portrait(p,v){
 const box=el('span',v.name.split(/\s+/).slice(0,2).map(s=>s[0]).join(''));box.className='catalog-face';
 if(p.photo){const img=el('img');img.alt='';img.loading='lazy';img.onerror=()=>img.remove();img.src=p.photo;box.append(img)}
 return box;
}

function appendPages(container,items,make){
 const size=matchMedia('(max-width: 760px)').matches?36:items.length;
 let i=0;
 const more=el('button');more.type='button';more.style.cssText='grid-column:1/-1;padding:14px;cursor:pointer';more.dataset.more='true';
 function show(){
  const fragment=document.createDocumentFragment(),limit=Math.min(items.length,i+size);
  while(i<limit)fragment.append(make(items[i++]));
  if(i<items.length){
   more.textContent=bilingual('Показать ещё · осталось ','Load more · remaining ')+(items.length-i);
   fragment.append(more)
  }else more.remove();
  container.append(fragment)
 }
 more.onclick=show;show()
}
function noHits(){
 clearTimeout(emptyTimer);emptyTimer=setTimeout(()=>{if(document.getElementById('no-hits')&&$('filter').value.trim())document.dispatchEvent(new Event('empty-query'))},850);
 const box=el('div');box.id='no-hits';box.setAttribute('role','status');
 box.style.cssText='display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:16px 0';
 const reset=el('button',bilingual('Сбросить поиск и фильтры','Clear search and filters'));reset.type='button';
 reset.onclick=()=>{(mapMode?$('map-reset'):controls.querySelector('button')).click();$('filter').focus()};
 box.append(el('p',bilingual('Попробуйте указать только фамилию или убрать часть фильтров.','Try a surname alone or remove some filters.')),reset);
 const raw=$('filter').value.trim();
 const marker=/^[a-zа-я][a-zа-я0-9 ‑–—-]{1,39}$/i.test(raw)&&/\d/.test(raw);
 if(marker){
  box.append(el('p',bilingual('В каталоге может не быть точного обозначения. Проверьте общую ветвь в разделе «Моя линия».','Try looking up a shared branch in My lineage.')));
  const line=el('a',bilingual('Найти общую ветвь →','Find a shared branch →'));
  const type=(mapMode?mapDna:$('dna').value)==='MT'?'mt':'y';
  line.href='cousins.html?type='+type+'#input='+encodeURIComponent(raw);box.append(line);
 }
 const tree=el('a',bilingual('Открыть древо →','Open tree →'));tree.href='tree.html';tree.style.marginInlineStart='12px';box.append(tree);
 $('count').after(box);
}
function render(){setupFilters();const t=labels[lang],m=mapCopy[lang];document.documentElement.lang=lang;document.querySelectorAll('[data-t]').forEach(n=>n.textContent=t[n.dataset.t]);$('switch-lang').textContent=lang==='ru'?'EN':'RU';$('page-title').textContent=mapMode?t.mapTitle:(lang==='ru'?'Известные личности':'Notable people');$('intro').textContent=mapMode?t.mapIntro:t.intro;$('filter').placeholder=t.search;$('note').textContent=mapMode?'':t.note;$('map-note').textContent=t.mapNote+(lang==='ru'?' Границы указаны по современной карте. Число на метке показывает, сколько ДНК-записей объединено в этой точке.':' Countries reflect present-day geography. Marker counts are DNA records, not unique people.');
 $('categories').replaceChildren();for(const k of ['all','science','russia','politics','arts','history','other']){const b=el('button',t[k]);b.type='button';b.setAttribute('aria-pressed',String(category===k));b.onclick=()=>{category=k;render()};$('categories').append(b)}
 mapControls();
 document.getElementById('no-hits')?.remove();
 const q=normalize($('filter').value),dna=mapMode?mapDna:$('dna').value;
 const eligible=people.filter(p=>(!dna||dna==='ALL'||p.type===dna)&&(category==='all'||tags(p).includes(category)));
 let rows=eligible.filter(p=>(!q||[p.name,p.branch,...(paths[p.id]||[]),p.knownFor,translations.ru[p.id]?.knownFor,p.candidateBranch,window.HAPLO_SUBCLADE_LABEL(p,lang),p.group,translations.ru?.[p.id]?.name,translations.en?.[p.id]?.name].some(s=>normalize(s).includes(q))));
 if(q&&!rows.length){
  const raw=$('filter').value;
  const aliases=p=>[p.name,translations.ru[p.id]?.name,translations.en[p.id]?.name].filter(Boolean);
  const close=new Set(suggestions(raw,people.flatMap(aliases)));
  rows=eligible.filter(p=>aliases(p).some(n=>close.has(n)));
 }
 if(!mapMode)rows=refine(rows);
 $('map-panel').hidden=!mapMode;$('grid').hidden=mapMode;$('grid').replaceChildren();$('places').replaceChildren();$('unmapped-places').replaceChildren();$('unmapped-section').hidden=true;
 if(mapMode){
 const until=Number($('birth-to').value)===lastYearIndex?Infinity:years[Number($('birth-to').value)];
 const opts={country:$('country').value,group:mapGroup,until,ids:kinIds};
 visibleRows=rows.filter(p=>matchesMap(p,locById.get(p.id),opts)).map(p=>({p,loc:locById.get(p.id)}))
 .filter(({loc})=>locationFilter.value==='all'||(locationFilter.value==='capital')===(loc.kind==='capital'));
 const capitalCount=visibleRows.filter(({loc})=>loc.kind==='capital').length;
 const unique=new Set(visibleRows.map(({loc})=>loc.lat+','+loc.lon)).size;
 $('count').textContent=(visibleRows.length?visibleRows.length+' '+m.records+' · '+m.locations+': '+unique+(lang==='ru'?' · Условных записей: ':' · Placeholders: ')+capitalCount:t.empty)+' · '+m.coverage+': '+modeRows().length+'/'+people.filter(inMode).length;
 drawLegend();
 if(window.L&&!map){map=L.map('world-map').setView([35,0],2);map.attributionControl.setPrefix('<a href="https://leafletjs.com/" title="Leaflet">Leaflet</a>');L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',maxZoom:19}).addTo(map);layer=L.layerGroup().addTo(map);map.on('zoomend',drawMarkers)}
 if(!layer)$('world-map').textContent=t.fallback;
 $('map-results-title').textContent=lang==='ru'?'Персоны на карте':'People on the map';$('map-results-count').textContent=visibleRows.length+' '+m.records;
 appendPages($('places'),visibleRows,({p,loc})=>mapPersonCard(p,loc));
 if(!visibleRows.length){noHits();const empty=el('p',t.empty);empty.className='map-empty';$('places').append(empty)}
 const unmapped=rows.filter(p=>!locById.has(p.id)&&!opts.country&&(!opts.group||groupKey(p)===opts.group)&&(!opts.ids||opts.ids.has(p.id))&&(until===Infinity||(birthYear(p.years)!==null&&birthYear(p.years)<=until)));
 $('unmapped-section').hidden=!unmapped.length;
 $('unmapped-title').textContent=lang==='ru'?'Записи без точки на карте':'Records without coordinates';
 $('unmapped-count').textContent=unmapped.length+' '+m.records;
 $('unmapped-note').textContent=lang==='ru'?'Место не подтверждено или запись относится к целому роду.':'The location is unconfirmed or the record covers a lineage.';
 for(const p of unmapped)$('unmapped-places').append(mapPersonCard(p,null));

 if(layer&&initialMap&&visibleRows.length){map.fitBounds(visibleRows.map(({loc})=>[loc.lat,loc.lon]),{padding:[35,35],maxZoom:5});initialMap=false}drawMarkers();return}
 if(!rows.length)noHits();
 $('count').textContent=rows.length?t.count+': '+rows.length:t.empty;
 appendPages($('grid'),rows,p=>{const v=localized(p),a=el('a');a.className='catalog-profile';a.href='person/'+p.id+'/';a.append(portrait(p,v));a.style.borderTop='4px solid '+groupColor(groupKey(p));a.append(el('h3',v.name),el('small',p.years||''),el('p',[...new Set([p.group,window.HAPLO_SUBCLADE_LABEL(p,lang)])].join(' · ')+' · '+(p.type==='Y'?'Y-DNA':'mtDNA')),el('p',v.knownFor||''),el('small',window.HAPLO_REVIEW_STATUS?.(p.reviewGrade,lang)||v.status||''));if(p.genopoiskTested){const badge=el('span',lang==='ru'?'Протестированы в Генопоиске':'Tested by Genopoisk');badge.className='genopoisk-badge';a.append(badge)}const shell=el('div');shell.className='catalog-card-shell';shell.append(a,trust(p),window.HAPLO_CORRECTION_BUTTON({...p,name:v.name},lang));return shell})}
$('birth-to').min=0;$('birth-to').max=lastYearIndex;$('birth-to').value=lastYearIndex;
$('birth-to').oninput=render;$('country').onchange=()=>{initialMap=true;render()};
$('map-reset').onclick=()=>{
 $('country').value='';mapGroup='';$('birth-to').value=lastYearIndex;
 $('filter').value='';$('dna').value='';category='all';pendingFocus=null;
 mapDna=mapDnaMode(null,people,kinIds);
 const url=new URL(location.href);
 locationFilter.value='all';url.searchParams.delete('location');url.searchParams.delete('dna');url.searchParams.delete('q');
 history.replaceState(null,'',url);
 initialMap=true;render();
};
$('map-dna-switch').querySelectorAll('button').forEach(b=>{b.onclick=()=>{if(mapDna===b.dataset.mapDna)return;mapDna=b.dataset.mapDna;mapGroup='';initialMap=true;pendingFocus=null;const url=new URL(location.href);url.searchParams.set('dna',mapDna);history.replaceState(null,'',url);render()}});
$('filter').value=new URLSearchParams(location.search).get('q')||'';$('filter').oninput=render;$('dna').onchange=render;$('switch-lang').onclick=()=>{lang=lang==='ru'?'en':'ru';localStorage.setItem('haplo-lang',lang);render()};render();



if(people.length)directory.remove();
