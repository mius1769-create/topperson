import {dated} from './lookup.js';

const one=(root,sel)=>root.querySelector(sel);
const text=(p,sel,v)=>{const el=one(p,sel);if(el)el.textContent=v};
const link=(href,label)=>Object.assign(document.createElement('a'),{href,textContent:label,rel:'noopener noreferrer',target:'_blank'});
const external='https://ftdnastat.github.io/';
function route(p,r){
 const prefix=p.matches('main')?'../../':'';
 one(p,'.actions a').href=prefix+'#tree/'+r;
 one(p,'.choose').href=prefix+'#mine/'+r;
}
export function prepare(p,r,all,en){
 const byId=new Map(all.map(z=>[z.i,z]));
 text(p,'h1',r.n);one(p,'#save-png').dataset.name=r.n;
 text(p,'.identity .muted',en?r.yen:r.yru);
 for(const a of p.querySelectorAll('.related a')){
  const z=byId.get(a.hash.split('/')[1]);if(!z)continue;
  text(a,'strong',z.n);if(one(a,'img'))one(a,'img').dataset.gray=z.bw;
 }
 if(r.other&&!one(p,'.pair-lines')){
  const z=byId.get(String(r.other));
  if(z){const a=link('#person/'+z.i,(z.t==='Y'?'Y-DNA':'mtDNA')+' · '+z.s+' →');a.removeAttribute('target');one(p,'.next-line').prepend(a)}
 }
 if(r.bioUrl&&!one(p,'.next-line + section a'))one(p,'.next-line + section').append(link(r.bioUrl,en?'Biography source ↗':'Источник биографии ↗'));
 if(!en)return;
 const translations={'Главная':'Home','Персоны':'People','мтДНК гаплогруппа':'mtDNA haplogroup','Y-ДНК гаплогруппа':'Y-DNA haplogroup','Субклад':'Subclade','На карте ↗':'Map ↗','На генетическом древе →':'View tree →','Скачать PNG':'Download PNG','Поделиться ↗':'Share ↗','Как проверяются данные':'Verification methods','У меня есть результат →':'I have a result →','Подобрать исследование':'Choose a test','Сравнить возможности тестов':'Compare tests','О персоне':'Biography','Две линии одной персоны':'Two lineages','Материнская линия':'Maternal lineage','Отцовская линия':'Paternal lineage','Генетическая родословная':'Genetic lineage','Другие персоны этой линии':'Others on this lineage','Ближайшие общие узлы':'Nearest shared nodes','Источники генетических данных':'Genetic sources','Метод и основание атрибуции':'Attribution method','Сведения об изображении':'Image credits','Открыть ветвь в источнике ↗':'Open branch ↗','Источник биографии ↗':'Biography source ↗'};
 for(const el of p.querySelectorAll('h2,h3,small,a,button,summary,p')){
  if(el.childElementCount)continue;
  el.textContent=translations[el.textContent]||el.textContent.replace('О гаплогруппе ','Haplogroup ').replace('О субкладе ','Subclade ').replace('То же обозначение ветви','Same branch label').replace('Нижележащие ветви','Downstream branches').replace('Общий узел:','Shared node:').replace('Полный митогеном','Full mitochondrial genome').replace('мтДНК Базовый','Basic mtDNA').replace('Y Базовый','Basic Y-DNA').replace('Указано в источнике','Reported').replace('указано в источнике','Reported')
 }
 text(p,'.next-line h2:last-of-type',r.t==='Y'?'How do I trace my paternal line?':'How do I trace my maternal line?');
 text(p,'.next-line p','Compare your subclade with this lineage. A shared branch alone does not establish close kinship.');
 text(p,'.role',r.eb?.[0]||r.n);
 const labels={'Проверено по источнику':'Verified against source','По данным источника':'Reported by source','Предикция / спорная атрибуция':'Predicted or disputed'};
 const badges=p.querySelectorAll('.identity span.badge');
 if(badges.length>1)badges[1].textContent=labels[r.v]||r.v;
 const crumb=one(p,'.crumb');crumb.lastChild.textContent=' / '+r.n;
 const meta=one(p,'.identity > small');
 if(meta)meta.lastChild.textContent=meta.lastChild.textContent.replace('Каталог на','Catalogue as of');
 const trust=one(p,'.identity p.muted a');if(trust)trust.parentElement.firstChild.textContent=(labels[r.v]||'See source')+' · ';
 const path=one(p,'.lineage');
 if(path){path.previousElementSibling.textContent='From the root haplogroup to the last available node.';path.nextElementSibling.textContent=(r.proposed?'Proposed branch · ':'Branch · ')+r.s}
 for(const h of p.querySelectorAll('h2')){
 if(h.textContent.startsWith('Haplogroup '))h.nextElementSibling.textContent='A haplogroup represents one ancestral line with shared inherited mutations. It does not establish a person’s ethnicity.';
 if(h.textContent.startsWith('Subclade '))h.nextElementSibling.textContent='A subclade is a more specific branch of a haplogroup, identified through inherited variants.';
 if(h.textContent.startsWith('Others on'))h.nextElementSibling.textContent='A shared node does not imply close kinship. Each attribution has its own evidence.';
 }
 const fig=one(p,'.spread');
 if(fig){(async()=>{
 try{const [{distributionHTML},data]=await Promise.all([import('../distribution.js'),fetch('data/distributions.json').then(r=>r.json())]);
 const name=one(fig,'figcaption').textContent.split(' · ').at(-1);
 const dist=data.nodes[r.t+':'+name];if(dist)fig.outerHTML=distributionHTML(dist,'en')}catch{}})()
 }
 text(p,'.identity .badge:not(a)',r.em||'See source');
 const bio=one(p,'.next-line + section');if(r.eb?.length){bio.querySelectorAll('p').forEach(x=>x.remove());for(const b of r.eb)bio.append(Object.assign(document.createElement('p'),{textContent:b}))}
}
export async function connect(p,en=false){
 const {id,dna,node,version}=p.dataset, tr=(ru,eng)=>en?eng:ru;
 route(p,id);
 const source=one(p,'.sources'),line=one(p,'.lineage');
 const report=one(p,'#save-png').dataset;
 const title=one(p,'h1').textContent;
 if(!p.matches('main'))document.title=title+' · '+report.line+' | '+tr('Линии истории','Lines of History');
 const chart=one(p,'figure.spread');
 if(chart){
  const cite=document.createElement('div');cite.className='source17';
  cite.append(link(external+'data/','FTDNAStat ↗'),' · '+tr('Версия данных ','Data version ')+version);
  chart.after(cite);
 }
 const tag=node.trim().replace(/\*$/,'');
 const terminal=one(p,'.terminal')?.textContent.trim()||'';
 if(!line||!tag||!/^[a-z0-9.-]+$/i.test(tag)||!(terminal===tag||terminal.endsWith('('+tag+')')))return;
 const url=external+'en/'+(dna==='Y'?'clade':'mt-clade')+'/'+encodeURIComponent(tag.toLowerCase())+'/';
 const age=document.createElement('div');age.className='age17';age.setAttribute('aria-live','polite');line.before(age);
 age.textContent=tr('Проверяем возраст узла…','Checking node age…');
 const live=await dated(tag,dna).catch(()=>null);
 const result=live||JSON.parse(p.dataset.cached||'null');
 if(!p.isConnected)return;
 age.replaceChildren();
 if(result){
  const fmt=v=>v.toLocaleString(en?'en':'ru');
  const heading=document.createElement('b');
  heading.textContent=tr('Общий предок ветви ','Common ancestor of ')+tag+' · ≈ '+fmt(result.mean)+tr(' лет назад',' years ago');
  age.append(heading,live?'':tr('Сохранённая оценка · ','Saved estimate · '),tr('Диапазон ','Range ')+fmt(result.low)+'–'+fmt(result.high)+tr(' лет назад',' years ago'),' · ',link(url,'FTDNAStat ↗'),result.updated?' · '+result.updated:'');
  if(source){const li=document.createElement('li');li.append(link(url,'FTDNAStat · '+tag+' ↗'));source.append(li)}
 }else age.append(tr('Для этого узла не удалось подтвердить датировку. ','No confirmed date available. '),link(external+'data/','FTDNAStat ↗'));
}
const page=document.querySelector('main.profile17');
if(page){
 const nav=one(document,'.person-nav div'),toggle=document.createElement('button');
 const theme=dark=>{document.body.classList.toggle('night',dark);toggle.textContent=dark?'☀':'☾';toggle.title=dark?'Светлая тема':'Тёмная тема'};
 theme(localStorage.linesMode==='dark');toggle.onclick=()=>{theme(!document.body.classList.contains('night'));localStorage.linesMode=document.body.classList.contains('night')?'dark':'light'};
 const lang=link('../../#person/'+page.dataset.id,'EN');lang.removeAttribute('target');lang.onclick=()=>localStorage.linesLang='en';nav.append(lang,toggle);connect(page)
}
