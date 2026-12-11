const people=window.HAPLO_DISPLAY_RECORDS||[], translations=window.HAPLO_TRANSLATIONS||{};
const view=new URLSearchParams(location.search).get('view');
const mapMode=view==='map';
// Keep old collection bookmarks working by showing the people catalog.
if(view==='collections'){const url=new URL(location.href);url.searchParams.delete('view');history.replaceState(null,'',url);}
import {places} from './map-places.js';
import {birthYear,groupKey,groupLabel,groupColor,countryKey,countryName,matchesMap,clusterPoints} from './map-core.js';
const labels={ru:{home:'Главная',mine:'Моя линия',tree:'Древо',people:'Персоны',map:'Карта',all:'Все известные личности',science:'Учёные',russia:'Россия и российская история',politics:'Политики',arts:'Творческие люди',history:'Исторические личности',other:'Другие',title:'Коллекции персон',mapTitle:'Карта известных людей',intro:'Найдите персону по профессии, имени или генетической ветви.',mapIntro:'Места рождения по опубликованным биографиям; координаты приблизительные.',note:'Коллекции предварительно составлены по описаниям каталога; одна персона может входить в несколько коллекций. Генетическая атрибуция различается по достоверности.',mapNote:'На карте показаны только персоны с установленным местом рождения. Координаты приблизительны; генетическая атрибуция имеет отдельный уровень достоверности.',search:'Имя или субклад',source:'Источник места рождения',empty:'Нет записей по фильтру',count:'Записей',fallback:'Карта недоступна, смотрите список мест.'},en:{home:'Home',mine:'My lineage',tree:'Tree',people:'People',map:'Map',all:'All notable people',science:'Scientists',russia:'Russia and Russian history',politics:'Politicians',arts:'Arts and culture',history:'Historical figures',other:'Other',title:'People collections',mapTitle:'Notable people map',intro:'Explore by occupation, name or genetic branch.',mapIntro:'Birthplaces from published biographies; approximate coordinates.',note:'Preliminary collections based on catalog descriptions; people can belong to several collections. Genetic attribution has varying evidence levels.',mapNote:'Only people with documented birthplaces are mapped. Coordinates are approximate; genetic attribution has a separate evidence grade.',search:'Name or subclade',source:'Birthplace source',empty:'No matching records',count:'Records',fallback:'Map unavailable; see the list of places.'}};
let lang=localStorage.getItem('haplo-lang')==='en'?'en':'ru',category=(['science','russia','politics','arts','history','other'].includes(new URLSearchParams(location.search).get('category'))?new URLSearchParams(location.search).get('category'):'all'),map,layer,initialMap=true,visibleRows=[];
const locById=new Map(places.map(x=>[x.id,x]));
const idsParam=new URLSearchParams(location.search).get('ids');
let kinIds=idsParam===null?null:new Set(idsParam.split(',').filter(x=>/^\d+$/.test(x)).map(Number));
const maxYear=new Date().getFullYear(),minYear=Math.min(...people.filter(p=>locById.has(p.id)).map(p=>birthYear(p.years)).filter(y=>y!==null),maxYear);
const mapCopy={ru:{country:'Страна (современная)',allCountries:'Все страны',group:'Гаплогруппа',allGroups:'Все гаплогруппы',time:'Родились не позднее',allYears:'Все годы',reset:'Сбросить фильтры',coverage:'Покрытие карты',records:'ДНК-записей',locations:'мест',geoSource:'Координаты',profile:'Карточка персоны',kin:'На карте показаны результаты раздела «Моя линия», имеющие известное место рождения. Общая гаплогруппа сама по себе не доказывает близкого родства.',clearKin:'Показать всех',zoom:'Приблизить группу',mixed:'Несколько гаплогрупп',unknown:'Год рождения неизвестен'},en:{country:'Country (present day)',allCountries:'All countries',group:'Haplogroup',allGroups:'All haplogroups',time:'Born by',allYears:'All years',reset:'Reset filters',coverage:'Map coverage',records:'DNA records',locations:'locations',geoSource:'Coordinates',profile:'Person profile',kin:'Map shows results of My lineage with known birthplaces. A shared haplogroup alone does not establish close kinship.',clearKin:'Show everyone',zoom:'Zoom to group',mixed:'Multiple haplogroups',unknown:'Birth year unknown'}};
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
function sourceLink(url,label){const a=el('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a}
function profileLink(p,label){const a=el('a',label);a.href='tree.html?person='+p.id;return a}
function selectOptions(node,rows,first){const old=node.value;node.replaceChildren(new Option(first,''),...rows.map(([key,label])=>new Option(label,key)));if(rows.some(([key])=>key===old))node.value=old}
function mapControls(){
 const m=mapCopy[lang];
 $('map-tools').hidden=!mapMode;$('map-legend').hidden=!mapMode;
 if(!mapMode)return;
 $('country-label').textContent=m.country;$('group-label').textContent=m.group;$('map-reset').textContent=m.reset;
 const countries=new Map(),groups=new Set();
 for(const p of people){const loc=locById.get(p.id);if(!loc)continue;countries.set(countryKey(loc),countryName(loc,lang));groups.add(groupKey(p))}
 selectOptions($('country'),[...countries].sort((a,b)=>a[1].localeCompare(b[1],lang)),m.allCountries);
 selectOptions($('haplogroup'),[...groups].sort().map(k=>[k,groupLabel(k)]),m.allGroups);
 const slide=$('birth-to');$('time-label').textContent=Number(slide.value)===maxYear?m.allYears:m.time+' '+slide.value;
 $('kin-notice').hidden=!kinIds;$('kin-notice').replaceChildren();if(kinIds){const clear=el('button',m.clearKin);clear.type='button';clear.onclick=()=>{kinIds=null;const u=new URL(location.href);u.searchParams.delete('ids');history.replaceState(null,'',u);initialMap=true;render()};$('kin-notice').append(el('span',m.kin+' '),clear)}
}
function drawLegend(rows){
 const legend=$('map-legend'),m=mapCopy[lang];legend.replaceChildren();
 for(const key of [...new Set(rows.map(({p})=>groupKey(p)))].sort()){const label=el('span'),dot=el('i');dot.style.background=groupColor(key);label.append(dot,document.createTextNode(groupLabel(key)));legend.append(label)}
 if(rows.length){const label=el('span'),dot=el('i');dot.style.background='#475569';label.append(dot,document.createTextNode(m.mixed));legend.append(label)}
}
function personPopup(p,loc){const v=localized(p),m=mapCopy[lang],t=labels[lang],article=el('article');
 if(p.photo&&p.photoKind!=='illustration'){const img=el('img');img.src=p.photo;img.alt='';img.loading='lazy';img.onerror=()=>img.remove();article.append(img)}
 article.append(el('strong',v.name),el('p',p.years||m.unknown),el('p',loc[lang]),el('p',groupLabel(groupKey(p))+' · '+p.branch),el('p',window.HAPLO_REVIEW_STATUS?.(p.reviewGrade,lang)||v.status||''),profileLink(p,m.profile),sourceLink(loc.source,t.source));if(loc.geoSource)article.append(sourceLink(loc.geoSource,m.geoSource));return article
}
function drawMarkers(){if(!layer)return;layer.clearLayers();const m=mapCopy[lang];
 const clusters=clusterPoints(visibleRows,loc=>map.project([loc.lat,loc.lon],map.getZoom()));
 for(const cluster of clusters){const items=cluster.items,keys=new Set(items.map(({p})=>groupKey(p)));const mixed=keys.size>1,color=mixed?'#475569':groupColor([...keys][0]),size=items.length>1?34:20;
 const icon=L.divIcon({className:'geo-marker',html:'<span style="background:'+color+'">'+(items.length>1?items.length:'')+'</span>',iconSize:[size,size],iconAnchor:[size/2,size/2]});
 const popup=el('div');popup.className='geo-popup';
 const unique=new Set(items.map(({loc})=>loc.lat+','+loc.lon));
 if(unique.size>1&&map.getZoom()<14){const b=el('button',m.zoom);b.type='button';b.onclick=()=>{map.closePopup();map.setView([cluster.lat,cluster.lon],Math.min(14,map.getZoom()+2))};popup.append(b)}
 for(const {p,loc} of items)popup.append(personPopup(p,loc));
 L.marker([cluster.lat,cluster.lon],{icon,title:items.length===1?localized(items[0].p).name:String(items.length)+' '+m.records,alt:items.length===1?localized(items[0].p).name:String(items.length)+' '+m.records}).bindPopup(popup,{maxWidth:320}).addTo(layer);
 }
}
function render(){const t=labels[lang],m=mapCopy[lang];document.documentElement.lang=lang;document.querySelectorAll('[data-t]').forEach(n=>n.textContent=t[n.dataset.t]);$('switch-lang').textContent=lang==='ru'?'EN':'RU';$('page-title').textContent=mapMode?t.mapTitle:(lang==='ru'?'Известные личности':'Notable people');$('intro').textContent=mapMode?t.mapIntro:t.intro;$('filter').placeholder=t.search;$('note').textContent=mapMode?'':t.note;$('map-note').textContent=t.mapNote+(lang==='ru'?' Страны указаны по современной географии. Числа на значках — количество ДНК-записей, не число уникальных людей.':' Countries reflect present-day geography. Marker counts are DNA records, not unique people.');
 $('categories').replaceChildren();for(const k of ['all','science','russia','politics','arts','history','other']){const b=el('button',t[k]);b.type='button';b.setAttribute('aria-pressed',String(category===k));b.onclick=()=>{category=k;render()};$('categories').append(b)}
 mapControls();
 const q=$('filter').value.toLowerCase().trim(),dna=$('dna').value;
 const rows=people.filter(p=>(!dna||p.type===dna)&&(category==='all'||tags(p).includes(category))&&[p.name,p.branch,p.group,translations.ru?.[p.id]?.name,translations.en?.[p.id]?.name].some(s=>String(s||'').toLowerCase().includes(q)));
 $('map-panel').hidden=!mapMode;$('grid').hidden=mapMode;$('grid').replaceChildren();$('places').replaceChildren();
 if(mapMode){
 const until=Number($('birth-to').value)===maxYear?Infinity:Number($('birth-to').value);
 const opts={country:$('country').value,group:$('haplogroup').value,until,ids:kinIds};
 visibleRows=rows.filter(p=>matchesMap(p,locById.get(p.id),opts)).map(p=>({p,loc:locById.get(p.id)}));
 const unique=new Set(visibleRows.map(({loc})=>loc.lat+','+loc.lon)).size;
 $('count').textContent=(visibleRows.length?visibleRows.length+' '+m.records+' · '+unique+' '+m.locations:t.empty)+' · '+m.coverage+': '+people.filter(p=>locById.has(p.id)).length+'/'+people.length;
 drawLegend(visibleRows);
 if(window.L&&!map){map=L.map('world-map').setView([35,0],2);L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',maxZoom:19}).addTo(map);layer=L.layerGroup().addTo(map);map.on('zoomend',drawMarkers)}
 if(!layer)$('world-map').textContent=t.fallback;
 for(const {p,loc} of visibleRows){const v=localized(p),row=el('div',v.name+' — '+loc[lang]+' · '+groupLabel(groupKey(p))+' · '+p.branch);row.append(sourceLink(loc.source,t.source),profileLink(p,m.profile));if(loc.geoSource)row.append(sourceLink(loc.geoSource,m.geoSource));$('places').append(row)}
 if(layer&&initialMap&&visibleRows.length){map.fitBounds(visibleRows.map(({loc})=>[loc.lat,loc.lon]),{padding:[35,35],maxZoom:5});initialMap=false}drawMarkers();return}
 $('count').textContent=rows.length?t.count+': '+rows.length:t.empty;
 for(const p of rows){const v=localized(p),a=el('a');a.className='catalog-profile';a.href='tree.html?person='+p.id;if(p.photo){const img=el('img');img.src=p.photo;img.alt='';img.loading='lazy';a.append(img)}a.append(el('h3',v.name),el('small',p.years||''),el('p',p.branch+' · '+(p.type==='Y'?'Y-DNA':'mtDNA')),el('p',v.knownFor||''),el('small',window.HAPLO_REVIEW_STATUS?.(p.reviewGrade,lang)||v.status||''));$('grid').append(a)}}
$('birth-to').min=minYear;$('birth-to').max=maxYear;$('birth-to').value=maxYear;
$('birth-to').oninput=render;$('country').onchange=()=>{initialMap=true;render()};$('haplogroup').onchange=render;
$('map-reset').onclick=()=>{$('country').value='';$('haplogroup').value='';$('birth-to').value=maxYear;$('filter').value='';$('dna').value='';category='all';initialMap=true;render()};
$('filter').oninput=render;$('dna').onchange=render;$('switch-lang').onclick=()=>{lang=lang==='ru'?'en':'ru';localStorage.setItem('haplo-lang',lang);render()};render();
