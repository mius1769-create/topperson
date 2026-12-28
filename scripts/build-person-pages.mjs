import {cardSource} from '../card-sources.js';
import {indexMaps,findMap,mapPanel} from '../tools/map-generator/profiles.mjs';
import {birthYear} from '../map-core.js';
import {discovery} from "./discovery.mjs";
import {evidence,methods,levels} from "../evidence.js";
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {groupSummary,branchSummary} from './branch-summary.mjs';
import {fileURLToPath} from 'node:url';
import {paths,labels,version,tentativePaths} from '../tree-paths.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const env=vm.createContext({window:{}});
for(const p of ['data.js','display-records.js','translations.js','photos.js'])vm.runInContext(read(p),env);
const people=env.window.HAPLO_DISPLAY_RECORDS;
const portraits=new Map(JSON.parse(read('lines15/records.js').slice(8,-1)).map(r=>[+r.i,r]));
for(const p of people){
 const r=portraits.get(p.id);
 if(r?.editorialSources?.length) p.biography={...p.biography,ru:r.b,en:r.eb,source:r.editorialSources[0]};
 if(!r?.img||p.id===679||p.id===680)continue;
 p.photo=new URL(r.img,process.env.SITE_URL||"https://top.genopoisk.ru/").href;
 p.photoAttribution=[r.author,r.license].filter(Boolean).join(' · ')||'Архив проекта';
 p.photoNoteRu=r.note;p.photoNote=r.note;p.photoCredit=r.credit;p.photoLicense=r.license;p.photoLicenseUrl=r.licenseUrl;
}
const tr=env.window.HAPLO_TRANSLATIONS;
const base=(process.env.SITE_URL||'https://top.genopoisk.ru/').replace(/\/?$/,'/');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl=s=>{try{return new URL(s).protocol==='https:'?s:null}catch{return null}};
const personUrl=p=>base+'person/'+p.id+'/';
const subclade=p=>env.window.HAPLO_SUBCLADE_LABEL(p,"ru");
const localized=p=>({...p,...tr.ru[p.id]});
const linked=new Map();
for(const [a,b] of [[3,252],[41,149],[70,165],[82,201],[107,175],[119,146],[638,130],[688,687],[704,705]]){
 const y=people.find(p=>p.id===a),mt=people.find(p=>p.id===b);
 if(!y||!mt)continue;
 if(y.type!=='Y'||mt.type!=='MT'||localized(y).name!==localized(mt).name||y.years!==mt.years)throw Error('Check linked profiles '+a);
 linked.set(a,mt);linked.set(b,y);
}
// Explicitly reviewed pairs with different spellings or date formats.
for(const [a,b] of [[99,489],[343,691],[104,169],[14,174],[40,148],[314,207],[2,164],[329,681],[332,301]]){
 const y=people.find(p=>p.id===a),mt=people.find(p=>p.id===b);
 if(!y||!mt)continue;
 if(y.type!=='Y'||mt.type!=='MT'||linked.has(a)||linked.has(b))throw Error('Invalid paired records '+a);
 linked.set(a,mt);linked.set(b,y);
}
const snapshot=people.map(p=>{
 const tr=localized(p);
 return {id:p.id,name:tr.name,years:p.years||'',role:tr.knownFor||'',type:p.type,group:p.group||'',branch:p.branch||'',bio:p.biography?.ru?.join('\n\n')||'',source:p.urls?.[0]||''}
});
fs.writeFileSync(path.join(root,'editor-catalog.json'),JSON.stringify(snapshot));
function nextSteps(p){
 const y=p.type==='Y',other=linked.get(p.id);
 const label=r=>'<small>'+(r.type==='Y'?'Отцовская линия':'Материнская линия')+'</small>'+esc(r.group+' · '+subclade(r));
 const both=other?'<h2>Две линии одной персоны</h2><div class="pair-lines"><strong>'+label(p)+'</strong><a href="../'+other.id+'/">'+label(other)+' →</a></div>':'';
 const product=(id,title)=>'<a data-test="'+id+'" rel="noreferrer" href="https://genopoisk.ru/'+id+'?utm_source=lines&amp;utm_medium=profile">'+title+' ↗</a>';
 return '<section class="next-line">'+both+'<h2>Как узнать свою '+(y?'отцовскую':'материнскую')+' линию?</h2><p>Если вам известен субклад, проверьте, где сходятся ветви. Совпадение само по себе не доказывает близкого родства.</p><a class="choose" href="../../cousins.html?type='+(y?'y':'mt')+'">У меня есть результат →</a><p>Подобрать исследование</p>'+(y?product('ybase','Y Базовый')+product('strelka','STRELKA')+'<a href="../../guide.html">Сравнить возможности тестов</a>':product('mt','мтДНК Базовый')+product('fullmt','Полный митогеном'))+'<div id="person-feedback" data-id="'+p.id+'" data-name="'+esc(localized(p).name)+'" data-branch="'+esc(subclade(p))+'"></div></section>'
}

const link=(url,caption)=>cardSource(url)?'<a href="'+esc(url)+'" rel="noopener noreferrer" target="_blank">'+esc(caption)+'</a>':'';
const photo=p=>p.photo&&(safeUrl(p.photo)||/^(assets|top)\/[\w.-]+$/.test(p.photo))?new URL(p.photo,base).href:null;
const groupRoute=(type,group)=>'haplogroup/'+type.toLowerCase()+'/'+encodeURIComponent(group.toLowerCase())+'/';
const jsonld=obj=>'<script type="application/ld+json">'+JSON.stringify(obj).replace(/</g,'\\u003c')+'</script>';
const breadcrumb=(items)=>({'@type':'BreadcrumbList',itemListElement:items.map(([name,item],i)=>({'@type':'ListItem',position:i+1,name,item}))});
const common=(a,b)=>{let i=0;while(i<a.length&&i<b.length&&a[i]===b[i])i++;return i};
// Trim only the presentation; original paths remain authoritative for matching.
const rootKey=p=>p.group.match(/^[A-Z]/)?.[0]||p.group;
const visiblePath=p=>{const chain=tentativePaths[p.id]||paths[p.id]||[], root=rootKey(p);const i=chain.findIndex(n=>p.type==='Y'?n.startsWith(root+'-'):n===root);return i>=0?chain.slice(i):chain.length?[chain.at(-1)]:[]};
const geo=JSON.parse(read('data/distributions.json')),geoVersion=geo.version;
const dates=JSON.parse(read('data/kin-tmrca.json'));
function cachedDate(p){
 const name=p.branch.replace(/\*$/,'');
 const key=p.type+':'+name,latest=geo.ages?.[key];
 if(latest)return {...latest,updated:geoVersion};
 const page=dates.pages[(p.type==='Y'?'clade/':'mt-clade/')+name.toLowerCase()];
 if(page?.path.at(-1)?.name===name&&page.age?.mean&&page.age.low&&page.age.high)return {...page.age,updated:page.updated||dates.retrieved};
 return null
}
const folder=path.join(root,'person');
const lineageMaps=indexMaps(root);
const forPerson=p=>{
 const map=p&&findMap(lineageMaps,p,subclade(p));
 if(!map)return;
 const record=portraits.get(p.id);
 return {...map,tentative:!!record?.proposed||record?.v==='Предикция / спорная атрибуция'||!!p.excludeFromKin};
};
fs.mkdirSync(folder,{recursive:true});
// Remove only obsolete generated numeric profile directories.
const visibleIds=new Set(people.map(p=>String(p.id)));
for(const entry of fs.readdirSync(folder,{withFileTypes:true}))if(entry.isDirectory()&&/^\d+$/.test(entry.name)&&!visibleIds.has(entry.name))fs.rmSync(path.join(folder,entry.name),{recursive:true});
for(const p of people){
 const v={...localized(p),name:portraits.get(p.id)?.n||localized(p).name}, dna=p.type==='Y'?'Y-ДНК':'мтДНК', chain=paths[p.id]||[], shown=visiblePath(p), image=photo(p);
 const status=env.window.HAPLO_REVIEW_STATUS(p.reviewGrade,'ru')||v.status;
 const title=v.name+' — '+dna+', '+p.group+' / '+subclade(p)+' | Линии истории';
 const proof=evidence(p,v);
 const description=[v.name,dna+': '+p.group+', '+subclade(p),v.knownFor,status].filter(Boolean).join('. ').slice(0,250);
 const matches=people.filter(q=>q.id!==p.id&&!q.excludeFromKin&&!p.excludeFromKin&&q.type===p.type&&rootKey(q)===rootKey(p)&&paths[q.id]?.length&&chain.length).map(q=>({q,n:common(chain,paths[q.id])})).filter(x=>x.n>0&&shown.includes(chain[x.n-1])).sort((a,b)=>b.n-a.n||a.q.id-b.q.id);
 const exact=matches.filter(({q,n})=>n===chain.length&&paths[q.id].length===chain.length&&q.branch.replace(/\*$/,'')===p.branch.replace(/\*$/,''));
 const downstream=matches.filter(({q,n})=>n===chain.length&&paths[q.id].length>chain.length&&p.branch.replace(/\*$/,'')===chain.at(-1));
 const other=matches.filter(x=>!exact.includes(x)&&!downstream.includes(x)).slice(0,6);
 const relatedCards=items=>'<div class="related">'+items.map(({q,n})=>'<a href="../'+q.id+'/">'+(photo(q)?'<img loading="lazy" src="'+esc(photo(q))+'" alt="">':'')+'<strong>'+esc(localized(q).name)+'</strong><small>'+esc(subclade(q))+'</small><small>Общий узел: '+esc(chain[n-1])+'</small><small>'+esc(env.window.HAPLO_REVIEW_STATUS(q.reviewGrade,'ru')||localized(q).status)+'</small></a>').join('')+'</div>';
 const credits=[p.photoAttribution,p.photoNoteRu||p.photoNote,link(p.photoCredit,p.photoLicense||'Источник изображения'),link(p.photoLicenseUrl,'Лицензия')].filter(Boolean).map((s,i)=>s.startsWith('<a ')?s:esc(s)).join(' · ');
 const sources=[...new Set([...(p.urls||[]),...(p.genopoiskTested?[]:p.reviewUrls||[])])].filter(cardSource);
 const href=personUrl(p);
 const profileSchema=jsonld({'@context':'https://schema.org','@graph':[{'@type':'ProfilePage','url':href,'name':title,'description':description,'mainEntity':{'@type':p.recordKind==='family'?'Organization':'Person','name':v.name,'url':href,...(image&&!p.photoNote&&!p.photoNoteRu?{image}:{} )}},breadcrumb([['Главная',base],['Персоны',base+'person/'],[v.name,href]])]});
 const html=`<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#f6faf8"><title>${esc(title)}</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${esc(href)}"><meta property="og:type" content="profile"><meta property="og:locale" content="ru_RU"><meta property="og:site_name" content="Линии истории"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${esc(href)}">${image?'<meta property="og:image" content="'+esc(image)+'">':''}<meta name="twitter:card" content="${image?'summary_large_image':'summary'}"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(description)}"><meta name="robots" content="index,follow,max-image-preview:large">${profileSchema}<link rel="stylesheet" href="../../connection.css"><link rel="stylesheet" href="../../correction.css"><link rel="stylesheet" href="../../person.css"></head><body><header><nav class="person-nav" aria-label="Основная навигация"><a class="brand" href="../../"><img class="gp-brand-logo" src="https://static.tildacdn.com/tild3332-3037-4665-a364-333561366235/f4dd8464-941f-4403-a.png" alt="Генопоиск" width="36" height="36"> ЛИНИИ <span>ИСТОРИИ</span></a><div><a href="../../cousins.html">Моя линия</a><a href="../../tree.html">Древо</a><a href="../../catalog.html">Персоны</a><a href="../../catalog.html?view=map">Карта</a><a href="../../?add=1">Добавить персону</a></div></nav></header><main><div class="crumb"><a href="../../">Главная</a> / <a href="../../catalog.html">Персоны</a> / ${esc(v.name)}</div><section class="panel hero"><div class="portrait-wrap">${image?'<img class="portrait" src="'+esc(image)+'" alt="'+esc(v.name)+'" width="200" height="250">':'<div class="portrait empty" aria-label="Нет фотографии">'+esc(v.name.slice(0,1))+'</div>'}</div><div class="identity">${p.genopoiskTested?'<a class="badge" href="../../collection/genopoisk/">✓ Протестированы в Генопоиске</a>':''}<h1>${esc(v.name)}</h1><p class="role">${esc(v.knownFor)}</p><p class="muted">${esc(p.years)}</p><div class="stats"><div><small>${dna} гаплогруппа</small><strong><a href="../../${groupRoute(p.type,p.group)}">${esc(p.group)}</a></strong></div><div><small>Субклад</small><strong>${esc(subclade(p))}</strong></div></div><p><span class="badge">${methods[proof.method][0]}</span> <span class="badge">${levels[proof.level][0]}</span></p><small>${sources.length?link(sources[0],'Источник ДНК ↗')+' · ':''}Каталог на ${new Date().toISOString().slice(0,10).split('-').reverse().join('.')}</small>${p.contextRu?'<p class="muted">'+esc(p.contextRu)+'</p>':''}${/\*$/.test(subclade(p))?'<p class="muted">* — в источнике не установлена более глубокая дочерняя ветвь; это не исключает будущего уточнения.</p>':''}<p class="muted">Достоверность: ${esc(status||"не оценена")} · <a href="../../methodology.html">Как проверяются данные</a></p><div class="actions"><a class="button" href="../../tree.html?person=${p.id}">На генетическом древе →</a><button type="button" class="button secondary" id="save-png" data-name="${esc(v.name)}" data-years="${esc(p.years)}" data-line="${esc(dna+' · '+subclade(p))}" data-method="${esc(v.method||p.method||status)}" data-status="${esc(status)}" data-source="${esc(sources.length?new URL(sources[0]).hostname:p.source||'См. карточку')}" data-id="${p.id}">Скачать PNG</button><button type="button" class="button secondary" id="share">Поделиться ↗</button></div><p id="share-status" aria-live="polite"></p></div></section>${nextSteps(p)}<section class="panel"><h2>О персоне</h2>${(p.biography?.ru||[v.knownFor]).filter(Boolean).map(x=>'<p>'+esc(x)+'</p>').join('')}${portraits.get(p.id)?.editorialSources?.map((url,i)=>link(url,'Источник '+(i+1)+' ↗')).join(' · ')||link(p.biography?.source,'Источник биографии ↗')}</section>${groupSummary(p.type,p.group,p)}${p.branch===p.group?'':branchSummary(p)}<section class="panel"><h2>Генетическая родословная</h2><p class="muted">Путь от корневой гаплогруппы персоны до доступного конечного узла. Если корневая ветвь не установлена в структуре, показан только доступный общий узел. Версия структуры: ${esc(version)}.</p>${shown.length?'<ol class="lineage">'+shown.map((x,i)=>'<li><span class="'+(i===shown.length-1?'terminal':'')+'">'+esc(labels[x]||x)+'</span></li>').join('')+'</ol>':'<p>Положение на древе не уточнено.</p>'}<p class="muted">${tentativePaths[p.id]?'Предполагаемая ветвь — '+esc(p.candidateBranch||tentativePaths[p.id].at(-1)):'Ветвь — '+esc(p.branch)}. ${p.id===88?'Принадлежность к R1a оспаривается.':p.candidateBranch?'Предполагаемый субклад не используется для расчёта родства без подтверждения.':''}</p>${link(p.treeUrl,'Открыть ветвь в источнике ↗')}</section><section class="panel"><h2>Другие персоны этой линии</h2><p class="muted">Совпадение узла не означает близкое родство. Статус атрибуции указан отдельно.</p>${exact.length?'<h3>То же обозначение ветви ('+exact.length+')</h3>'+relatedCards(exact):''}${downstream.length?'<h3>Нижележащие ветви ('+downstream.length+')</h3>'+relatedCards(downstream):''}${other.length?'<h3>Ближайшие общие узлы</h3>'+relatedCards(other):''}${!exact.length&&!downstream.length&&!other.length?'<p>В каталоге пока нет подходящих записей.</p>':''}</section><section class="panel"><h2>Источники генетических данных</h2><p><strong>${esc(p.source)}</strong></p><details><summary>Метод и основание атрибуции</summary><p>${esc(v.method)}</p>${v.sample?'<p>'+esc(v.sample)+'</p>':''}${p.reviewVerdict&&!p.genopoiskTested?'<p>'+esc(p.reviewVerdict)+'</p>':''}</details>${credits?'<details><summary>Сведения об изображении</summary><p>'+credits+'</p></details>':''}<ul class="sources">${sources.map(u=>'<li>'+link(u,new URL(u).hostname+' ↗')+'</li>').join('')}</ul></section></main><footer>Линии истории · Проект генетической генеалогии</footer><script src="../../correction.js?v=18" defer></script><script src="../../person-share.js?v=png1" defer></script></body></html>`;
 const r=portraits.get(p.id);
 const modern=html.replace('Чарлз Дарвин —','Чарльз Дарвин —')
 .replace('<section class="panel"><h2>Генетическая родословная',match=>mapPanel(forPerson(p),forPerson(linked.get(p.id)))+match)
 .replace('<ul class="sources">', '<ul class="sources">'+(r?.refs||[]).filter(u=>cardSource(u)&&!sources.includes(u)).map(u=>'<li>'+link(u,new URL(u).hostname+' ↗')+'</li>').join(''))
 .replace('<section class="panel"><h2>Генетическая родословная', (p.id===468?'<section class="panel"><h2>Художественная реконструкция</h2><img width="260" style="max-width:100%" src="../../lines15/f38a6e85b5bcd2302cff.webp" alt="Собирательный образ представителя рода"><p>Собирательный образ представителя рода. Иллюстрация не воспроизводит внешность конкретного исторического лица.</p></section>':'')+'<section class="panel"><h2>Генетическая родословная')
 .replace('https://static.tildacdn.com/tild3332-3037-4665-a364-333561366235/f4dd8464-941f-4403-a.png','../../lines15/755a91f33e849870dfbc.webp').replace(/#126854|#3da995|#c2d4d1/g,c=>({"#126854":"#303a57","#3da995":"#db5932","#c2d4d1":"#b9b5ad"})[c])
 .replace('<a href="../../?add=1">','<a href="../../about.html">О проекте</a><a href="../../?add=1">')
 .replace('<link rel="stylesheet" href="../../person.css">','<link rel="stylesheet" href="../../distribution.css">').replace('<main>', '<main class="profile17" data-id="'+p.id+'" data-dna="'+p.type+'" data-node="'+esc(p.branch)+'" data-cached="'+esc(JSON.stringify(cachedDate(p)))+'" data-version="'+esc(geoVersion)+'">')
 .replaceAll('src="'+base+'lines15/', 'src="../../lines15/')
 .replace('href="../../?add=1"','class="add17" href="../../classic.html#add"')
 .replace('href="../../cousins.html"', 'href="../../#mine"').replace('href="../../tree.html"', 'href="../../#tree"')
 .replaceAll('href="../../catalog.html"','href="../../#people"').replace('href="../../catalog.html?view=map"','href="../../#map"')
 .replace('class="choose"','data-compare="'+p.id+'" class="choose"')

 .replace('На генетическом древе →</a>','На генетическом древе →</a><a class="button secondary" href="../../#map/'+p.id+'">На карте ↗</a>')
 .replace('class="portrait"', 'data-gray="'+!!portraits.get(p.id)?.bw+'" class="portrait"')

 .replace('<div id="person-feedback"',(p.type==='MT'?'<a href="../../guide.html">Сравнить возможности тестов</a>':'')+'<div id="person-feedback"')
 .replace('</head>', '<link rel="stylesheet" href="../../lines15/profile.css?v=19"></head>')
 .replace('person-share.js?v=png1','person-share.js?v=17')
 .replace('</body>','<script type="module" src="../../lines15/profile.js?v=19"></script></body>');
 const dir=path.join(folder,String(p.id));fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'index.html'),modern);
}
fs.writeFileSync(path.join(folder,'index.html'),'<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Все персональные страницы — Линии истории</title><link rel="stylesheet" href="../person.css"><link rel="canonical" href="'+base+'person/"></head><body><main><a href="../catalog.html">← Каталог</a><h1>Все персональные страницы</h1><ul class="directory">'+[...people].sort((a,b)=>localized(a).name.localeCompare(localized(b).name,'ru')).map(p=>'<li><a href="'+p.id+'/">'+esc(localized(p).name)+' — '+esc(subclade(p))+'</a></li>').join('')+'</ul></main></body></html>');
const groups=new Map();
for(const p of people){const key=p.type+':'+p.group; if(!groups.has(key))groups.set(key,{type:p.type,group:p.group,records:[]});groups.get(key).records.push(p);}
const groupEntries=[...groups.values()].sort((a,b)=>a.type===b.type?a.group.localeCompare(b.group,'en',{numeric:true}):b.type.localeCompare(a.type));
const listPage=(route,title,description,body,items,depth)=>{
 const prefix='../'.repeat(depth), href=base+route;
 const schema=jsonld({'@context':'https://schema.org','@graph':[{'@type':'CollectionPage',url:href,name:title,description,mainEntity:{'@type':'ItemList',numberOfItems:items.length,itemListElement:items.map((p,i)=>({'@type':'ListItem',position:i+1,name:p.listName||localized(p).name,url:p.listUrl||personUrl(p)}))}},breadcrumb([['Главная',base],[title,href]])]});
 const html='<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+' | Линии истории</title><meta name="description" content="'+esc(description)+'"><link rel="canonical" href="'+esc(href)+'"><meta property="og:type" content="website"><meta property="og:title" content="'+esc(title)+'"><meta property="og:description" content="'+esc(description)+'"><meta property="og:url" content="'+esc(href)+'"><meta property="og:site_name" content="Линии истории"><meta name="twitter:card" content="summary">'+schema+'<link rel="stylesheet" href="'+prefix+'person.css"><link rel="stylesheet" href="'+prefix+'weekly.css"><link rel="stylesheet" href="'+prefix+'collection.css"></head><body><header><nav class="person-nav"><a class="brand" href="'+prefix+'"><img class="gp-brand-logo" src="https://static.tildacdn.com/tild3332-3037-4665-a364-333561366235/f4dd8464-941f-4403-a.png" alt="Генопоиск" width="36" height="36"> ЛИНИИ <span>ИСТОРИИ</span></a><div><a href="'+prefix+'cousins.html">Моя линия</a><a href="'+prefix+'tree.html">Древо</a><a href="'+prefix+'catalog.html">Персоны</a><a href="'+prefix+'catalog.html?view=map">Карта</a><a href="'+prefix+'?add=1">Добавить персону</a></div></nav></header><main><div class="crumb"><a href="'+prefix+'">Главная</a> / <a href="'+prefix+'haplogroup/">Гаплогруппы</a></div><h1>'+esc(title)+'</h1><p class="role">'+esc(description)+'</p>'+body+'</main><footer>Линии истории · Проект генетической генеалогии</footer></body></html>';
 const dir=path.join(root,route);fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'index.html'),html);
};
const cards=(records,prefix)=>'<div class="group-grid">'+[...records].sort((a,b)=>localized(a).name.localeCompare(localized(b).name,'ru')).map(p=>{const v=localized(p),img=photo(p),status=env.window.HAPLO_REVIEW_STATUS(p.reviewGrade,'ru')||v.status;return '<a class="group-card" href="'+prefix+'person/'+p.id+'/">'+(img?'<img loading="lazy" src="'+esc(img)+'" alt="'+esc(v.name)+'" width="72" height="72">':'<span class="group-initial">'+esc(v.name.slice(0,1))+'</span>')+'<strong>'+esc(v.name)+'</strong><small>'+esc(p.years)+'</small><p>'+esc(v.knownFor)+'</p><b>'+esc(p.group)+' · '+esc(subclade(p))+'</b><small>'+esc(status)+'</small>'+(p.genopoiskTested?'<span class="badge">✓ Протестированы в Генопоиске</span>':'')+'</a>'}).join('')+'</div>';
const chips=groupEntries.map(g=>'<a class="group-chip" href="'+groupRoute(g.type,g.group).replace('haplogroup/','')+'">'+esc(g.group)+' <small>'+g.records.length+'</small></a>');
listPage('haplogroup/','Гаплогруппы известных людей','Каталог гаплогрупп Y-ДНК и мтДНК: '+people.length+' ДНК-записей. Группировка по обозначениям в каталоге.','<section class="panel"><h2>Y-ДНК — отцовские линии</h2><div class="group-chips">'+chips.filter((_,i)=>groupEntries[i].type==='Y').join('')+'</div></section><section class="panel"><h2>мтДНК — материнские линии</h2><div class="group-chips">'+chips.filter((_,i)=>groupEntries[i].type==='MT').join('')+'</div></section><p><a class="button" href="../collection/genopoisk/">Протестированы в Генопоиске →</a></p>',groupEntries.map(g=>({listName:g.group+' ('+(g.type==='Y'?'Y-ДНК':'мтДНК')+')',listUrl:base+groupRoute(g.type,g.group)})),1);
for(const g of groupEntries){
 const dna=g.type==='Y'?'Y-ДНК':'мтДНК', route=groupRoute(g.type,g.group);
 const feedTitle='Линии истории · '+dna+' · '+g.group;
 const feedItems=[...g.records].sort((a,b)=>b.id-a.id).map(p=>{
  const v=localized(p);
  return '<item><title>'+esc(v.name+' · '+subclade(p))+'</title><link>'+esc(personUrl(p))+'</link><guid>'+esc(personUrl(p))+'</guid><description>'+esc(v.knownFor)+'</description></item>';
 });
 const dated=g.records.map(p=>({p,y:birthYear(p.years)})).filter(r=>r.y!==null).sort((a,b)=>a.y-b.y);
 const centuries=new Map();
 for(const {p,y} of dated){
  const c=Math.ceil(Math.abs(y)/100)+' век'+(y<0?' до н. э.':'');
  if(!centuries.has(c))centuries.set(c,[]);
  centuries.get(c).push('<a href="../../../person/'+p.id+'/">'+esc(localized(p).name)+'</a> · '+esc(p.years));
 }
 const timeline=dated.length?'<section class="panel"><h2>Персоны по векам рождения</h2>'+[...centuries].map(([c,rows])=>'<details><summary style="padding:10px;cursor:pointer">'+c+' · '+rows.length+'</summary><p>'+rows.join('<br>')+'</p></details>').join('')+'</section>':'';
 const sub=groupEntries.filter(x=>x.type===g.type&&x.group!==g.group&&x.group.startsWith(g.group)&&/^[A-Za-z0-9]+$/.test(x.group));
 const related=sub.length?'<section class="panel"><h2>Более конкретные обозначения в каталоге</h2><div class="group-chips">'+sub.map(x=>'<a class="group-chip" href="../../../'+groupRoute(x.type,x.group)+'">'+esc(x.group)+' <small>'+x.records.length+'</small></a>').join('')+'</div></section>':'';
 listPage(route,'Известные представители '+g.group+' ('+dna+')',g.records.length+' ДНК-записей с обозначением '+g.group+' в каталоге. Субклады, биографии и источники генетической атрибуции.', '<p><a href="feed.xml">Подписаться на новые записи '+esc(g.group)+' через RSS</a></p>'+groupSummary(g.type,g.group)+timeline+'<p class="muted">Записи сгруппированы по указанной в каталоге гаплогруппе; степень подтверждения различается. Общая гаплогруппа сама по себе не доказывает близкого родства.</p>'+cards(g.records,'../../../')+related,g.records,3);
 fs.writeFileSync(path.join(root,route,'feed.xml'),'<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>'+esc(feedTitle)+'</title><link>'+esc(base+route)+'</link><description>Персоны этой гаплогруппы</description>'+feedItems.join('')+'</channel></rss>');
}
const tested=people.filter(p=>p.genopoiskTested);


// Weekly editorial feature: stable dated articles and an archive, using only existing sourced catalog records.
const weeklyStart=Date.UTC(2026,11,7), weekMs=7*86400000;
const weekIndex=Math.max(0,Math.floor((Date.now()-weeklyStart)/weekMs));
const editorialIds=[97,224,4,119,3,27,91,102,93,120,143,184,147,130,113,242];
const editorial=editorialIds.map(id=>people.find(p=>p.id===id)).filter(p=>p&&p.biography?.ru?.length&&p.urls?.length);
if(!editorial.length)throw Error('Weekly editorial pool empty');
const weeklyRoutes=[];
const weeklyHead=(title,desc,url,image,schema)=>'<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+'</title><meta name="description" content="'+esc(desc)+'"><link rel="canonical" href="'+esc(url)+'"><meta property="og:type" content="article"><meta property="og:site_name" content="Линии истории"><meta property="og:title" content="'+esc(title)+'"><meta property="og:description" content="'+esc(desc)+'"><meta property="og:url" content="'+esc(url)+'">'+(image?'<meta property="og:image" content="'+esc(image)+'">':'')+'<meta name="twitter:card" content="'+(image?'summary_large_image':'summary')+'">'+jsonld(schema);
let weeklyCurrent='';
const archive=[];
for(let i=0;i<=weekIndex;i++){
 const p=editorial[i%editorial.length],v=localized(p),date=new Date(weeklyStart+i*weekMs).toISOString().slice(0,10),route='weekly/'+date+'/',url=base+route,image=photo(p),dna=p.type==='Y'?'Y-ДНК':'мтДНК',status=env.window.HAPLO_REVIEW_STATUS(p.reviewGrade,'ru')||v.status,desc=v.name+' — '+v.knownFor+'. '+dna+': '+p.group+' / '+subclade(p)+'. История и генетическая атрибуция.';
 const headline=v.name+' — персона недели';
 const sourceLinks=(p.urls||[]).filter(cardSource).map(u=>'<li>'+link(u,new URL(u).hostname)+'</li>').join('');
 const editorialContext=p.id===97?'<p>Пушкин (1799–1837) начал писать стихи в Царскосельском лицее. После его окончания в 1817 году жил в Петербурге; в 1820 году вышла поэма «Руслан и Людмила», а затем последовала южная ссылка.</p><p>Роман в стихах «Евгений Онегин» создавался в 1823–1831 годах. Его особая строфическая форма и сочетание повествования с авторскими отступлениями стали важной частью русской литературной традиции.</p><p>Исторические источники: <a href="https://www.poetryfoundation.org/poets/alexander-pushkin">Poetry Foundation</a> · <a href="https://doi.org/10.1017/9781108655620.012">The New Cambridge History of Russian Literature</a>.</p>':'';
 const bio=p.biography.ru.map(s=>'<p>'+esc(s)+'</p>').join('')+editorialContext;
 const card='<article class="weekly-card">'+(image?'<img src="'+esc(image)+'" alt="'+esc(v.name)+'" width="160" height="200" loading="lazy">':'')+'<div><small>ПЕРСОНА НЕДЕЛИ · '+date+'</small><h2>'+esc(v.name)+'</h2><p>'+esc(v.knownFor)+'</p><p><strong>'+esc(dna+' · '+p.group+' · '+subclade(p))+'</strong></p><p>'+esc(p.biography.ru[0])+'</p>'+'<a class="button" href="'+esc(base+route)+'">Читать историю →</a> <a href="'+esc(base+'weekly/')+'">Все выпуски</a></div></article>';
 const body='<article><div class="crumb"><a href="../../">Главная</a> / <a href="../">Персона недели</a></div><h1>'+esc(headline)+'</h1><p class="role"><time datetime="'+date+'">'+date+'</time> · '+esc(v.knownFor)+'</p>'+card.replace(/<a class="button"[^]*?<\/div><\/article>$/,'</div></article>')+'<section class="panel"><h2>Исторический контекст</h2>'+bio+'</section><section class="panel"><h2>Генетическая линия</h2><p>'+esc(dna+': '+p.group+' · '+subclade(p))+'</p><p>Основание атрибуции: '+esc(v.method||p.method||'Не указано')+'. Статус: '+esc(status||'Не установлен')+'.</p><p>Принадлежность к общей гаплогруппе не доказывает близкого родства. Указанная ветвь отражает доступные опубликованные данные.</p>'+ (p.id===97?'<p>В каталоге R-A11924 относится к реконструированной отцовской линии, а не к прямому анализу останков поэта. Y-ДНК описывает одну линию происхождения и не характеризует всю совокупность его предков.</p>':'') +'<h3>Источники генетических данных</h3><ul>'+sourceLinks+'</ul><a href="../../person/'+p.id+'/">Полная карточка персоны →</a></section></article>';
 const schema={'@context':'https://schema.org','@type':'Article',headline,datePublished:date,url,description:desc,author:{'@type':'Organization',name:'Генопоиск',url:'https://genopoisk.ru/'},publisher:{'@type':'Organization',name:'Генопоиск'},...(image&&!p.photoNote&&!p.photoNoteRu?{image}:{}),mainEntityOfPage:url};
 const dir=path.join(root,route);fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'index.html'),'<!doctype html><html lang="ru"><head>'+weeklyHead(headline+' | Линии истории',desc,url,image,schema)+'<link rel="stylesheet" href="../../person.css"><link rel="stylesheet" href="../../weekly.css"></head><body><main>'+body+'</main></body></html>');
 weeklyRoutes.push(route);archive.unshift({listName:headline+' · '+date,listUrl:url});if(i===weekIndex)weeklyCurrent=card;
}
listPage('weekly/','Персона недели','Еженедельные исторические и генетические разборы известных людей: биографии, субклады, статус атрибуции и источники.',weeklyCurrent+'<section class="panel"><h2>Архив выпусков</h2><ul>'+archive.map(x=>'<li><a href="'+esc(x.listUrl)+'">'+esc(x.listName)+'</a></li>').join('')+'</ul></section>',archive,1);
const homePath=path.join(root,'classic.html');let weeklyHome=fs.readFileSync(homePath,'utf8');weeklyHome=weeklyHome.replace(/<!-- WEEKLY_START -->[\s\S]*?<!-- WEEKLY_END -->/,'<!-- WEEKLY_START -->'+weeklyCurrent+'<!-- WEEKLY_END -->');fs.writeFileSync(homePath,weeklyHome);

// Keep primary-page canonical and Open Graph URLs aligned with the configured deployment base.
for(const filename of ['index.html','catalog.html','tree.html','cousins.html','methodology.html']){
 const file=path.join(root,filename);const canonical=base+(filename==='index.html'?'':filename);
 const html=fs.readFileSync(file,'utf8').replace(/(<link rel="canonical" href=")[^"]+(")/,'$1'+esc(canonical)+'$2').replace(/(<meta property="og:url" content=")[^"]+(")/,'$1'+esc(canonical)+'$2');
 fs.writeFileSync(file,html);
}
const shelves=[
 ['writers','От Пушкина до Твена','Писатели, поэты, драматурги, сценаристы и публицисты разных стран.',[27,38,55,73,85,97,104,122,123,156,165,203,206,214,219,224,233,235,245,273,274,275,279,288,290,296,317,330,418,449,461,545,549,560,571,574,586,595,598,617,628,655,657,659,660,661,673,677]],
 ['science','Учёные и изобретатели','Исследователи природы и общества, учёные, инженеры и изобретатели.',[26,37,77,79,83,90,93,102,118,127,147,154,156,161,166,168,202,204,217,221,233,234,269,273,278,292,293,295,296,330,543,555,556,559,563,565,566,567,573,577,580,590,624,642,647,655,657,659,660,663,664,693]],
 ['rulers','Монархи Европы','Короли, императоры, правящие князья и их супруги с королевским или императорским титулом. Выберите линию, чтобы открыть её источники.',[3,56,96,99,110,111,119,133,134,135,136,137,139,140,141,144,153,158,183,184,185,186,187,188,191,193,194,195,196,197,198,199,200,225,249,255,259,281,282,283,343,430,476,477,479,480,481,482,483,484,486,487,488,490,491,492,493,494,500,501,502,505,506,507,508,513,515,516,517,518,521,522,524,527,528,531,532,533,538,539,540,541,578,667,682,683,684,685,688,689,695,701,702,703]]
];
function collection(slug,title,desc,records){
 const unique=new Map();
 for(const r of records){
  const pair=linked.get(r.id);
  const primary=pair&&r.type==='MT'?pair:r;
  unique.set(primary.id,primary);
 }
 const rows=[...unique.values()].sort((a,b)=>Number(linked.has(b.id))-Number(linked.has(a.id))||localized(a).name.localeCompare(localized(b).name,'ru'));
 const count=rows.filter(p=>linked.has(p.id)).length;
 const linkRow=p=>{
  const y=p.type==='Y';
  const status=env.window.HAPLO_REVIEW_STATUS(p.reviewGrade,'ru')||localized(p).status;
  const branch=[...new Set([p.group,subclade(p)].filter(Boolean))].join(' · ');
  return '<a class="strand '+(y?'y':'mt')+'" href="../../person/'+p.id+'/"><span>'+(y?'Y-ДНК · Отцовская линия':'мтДНК · Материнская линия')+' ↗</span><b>'+esc(branch)+'</b><small>'+esc(status)+'</small></a>'
 };
 const items=rows.map(p=>{
  const v=localized(p),pair=linked.get(p.id),image=photo(p)||(pair&&photo(pair));
  return '<article class="group-card" data-person="'+p.id+'"><a class="identity" href="../../person/'+p.id+'/">'+(image?'<img loading="lazy" src="'+esc(image)+'" alt="">':'<span class="group-initial">'+esc(v.name[0])+'</span>')+'<span><strong>'+esc(v.name)+'</strong><small>'+esc(p.years.replace(/^b\. (\d+)$/,'$1–'))+'</small></span></a><p>'+esc(v.knownFor)+'</p>'+linkRow(p)+(pair?linkRow(pair):'')+'</article>'
 }).join('');
 const links=shelves.filter(([s])=>s!==slug).map(([s,t])=>'<a href="../'+s+'/">'+esc(t)+'</a>').join(' · ');
 const controls='<div class="shelf-tools"><b>Персон: '+rows.length+' · ДНК-записей: '+(rows.length+count)+'</b><input type="search" aria-label="Поиск в коллекции" placeholder="Имя или гаплогруппа"><select aria-label="Тип линии"><option value="">Все линии</option><option value="y">Y-ДНК</option><option value="mt">мтДНК</option>'+(count?'<option value="both">Обе линии ('+count+')</option>':'')+'</select><output aria-live="polite"></output></div>';
 listPage('collection/'+slug+'/',title,desc,controls+'<div class="group-grid">'+items+'</div><p>'+links+'</p><script type="module" src="../../collection.js?v=20"></script>',rows,2);
 console.log(slug,rows.length,count)
}
collection('genopoisk','Протестированы в Генопоиске','Персоны, для которых в каталоге отмечено тестирование в Генопоиске.',tested);
for(const [slug,title,desc,ids] of shelves){
 const rows=people.filter(p=>ids.includes(p.id));
 if(rows.length!==ids.length)throw Error('Missing profile in '+slug+': '+ids.filter(id=>!rows.some(r=>r.id===id)));
 collection(slug,title,desc,rows);
}

const extraRoutes=[...shelves.map(([slug])=>'collection/'+slug+'/'),'weekly/',...weeklyRoutes,'haplogroup/','collection/genopoisk/',...groupEntries.map(g=>groupRoute(g.type,g.group))];
console.log('Generated '+groupEntries.length+' haplogroup pages; '+tested.length+' Genopoisk records');
fs.writeFileSync(path.join(root,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+['','guide.html','catalog.html','tree.html','cousins.html','faq.html','about.html','person/','methodology.html',...extraRoutes,...people.map(p=>'person/'+p.id+'/')].map(p=>'<url><loc>'+esc(base+p)+'</loc></url>').join('\n')+'</urlset>\n');
console.log('Generated '+people.length+' static person pages');

fs.writeFileSync(path.join(root,'robots.txt'),'User-agent: *\nAllow: /\nSitemap: '+base+'sitemap.xml\n');

// The analytics module is inert until a verified counter ID is configured.
for(const filename of ['index.html','catalog.html','tree.html','cousins.html','compare.html','faq.html','about.html','methodology.html','person/index.html',...people.map(p=>'person/'+p.id+'/index.html'),...extraRoutes.map(r=>r+'index.html')]){
 const file=path.join(root,filename);if(!fs.existsSync(file))continue;
 const prefix='../'.repeat(filename.split('/').length-1);
 let html=fs.readFileSync(file,'utf8');
 if(filename.includes('/')&&!html.includes('class="profile17"')){
  if(!html.includes('<header>')){
   const shared=read('methodology.html').match(/<header>.*?<\/header>/s)[0];
   const header=shared.replaceAll('href="./','href="').replaceAll('href="','href="'+prefix);
   html=html.replace('<body>','<body>'+header);
  }else{
   html=html.replace('>Карта</a>','>Карта</a><a href="'+prefix+'about.html">О проекте</a>');
  }
  if(html.includes('class="spread"'))html=html.replace('</head>','<link rel="stylesheet" href="'+prefix+'distribution.css?v=1"></head>');
  html=html.replace('</head>','<link rel="stylesheet" href="'+prefix+'menu.css?v=1"></head>');
  fs.writeFileSync(file,html);
 }
 if(!html.includes('analytics.js'))fs.writeFileSync(file,html.replace('</body>','<script defer src="'+prefix+'analytics.js?v=18"></script></body>'));
}

// Check the geography against exactly the records shown in the public catalog.
import {places as mapPlaces} from '../map-places.js';
const mappedIds=new Set(mapPlaces.map(place=>place.id));
const missingPlaces=people.filter(person=>!mappedIds.has(person.id));
if(mappedIds.size!==mapPlaces.length || mapPlaces.some(place=>!people.some(p=>p.id===place.id))){
 throw new Error('Duplicate or non-public record in map-places.js');
}
console.log('Map coverage: '+(people.length-missingPlaces.length)+'/'+people.length);
if(missingPlaces.length){
 throw new Error('Map review needed for IDs: '+missingPlaces.map(p=>p.id).join(', '));
}
discovery({root,people,localized,subclade,esc,base,jsonld,tr,paths,archive});
