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
function bindMaps(p,en){
 const panel=one(p,'.lm-panel');
 if(!panel)return;
 // As with the distribution chart, attach the live data citation separately from the static person sources.
 one(panel,'.lm-attribution a').href=external+'en/data/';
 const views=[...panel.querySelectorAll('.lm-view')],buttons=[...panel.querySelectorAll('.lm-switch button')];
 const translate=s=>s.replace('Y-ДНК','Y-DNA').replace('мтДНК','mtDNA');
 if(en){
  text(panel,'h2','Geography of the genetic lineage');
  text(panel,'.lm-note','Colours show the share of people on the mapped branch and its descendants among database participants from each country or region. This is not the frequency in the general population. Each map has its own scale.');
  const notes=panel.querySelectorAll('.lm-attribution span');
  notes[0].textContent='Genopoisk calculations based on ';notes[1].textContent='Boundaries by ';
  for(const el of panel.querySelectorAll('.lm-credit b,.lm-switch button'))el.textContent=translate(el.textContent);
  for(const view of views){
   text(view,'.lm-caution','The attribution is tentative. This map shows statistics for the branch itself.');
   text(view,'.lm-alias span','Node label on the map');
   const fallback=one(view,'.lm-parent')?.dataset;
   if(fallback?.kind==='paragroup')text(view,'.lm-parent','No separate map is available for paragroup '+fallback.child+'. For context, the map shows the entire broader branch '+fallback.parent+', including descendants. Its frequencies do not apply to the paragroup.');
   else if(fallback)text(view,'.lm-parent','Insufficient data for '+fallback.child+'. This map shows the broader parent branch '+fallback.parent+' ('+fallback.levels+' levels up). Its frequencies do not apply to '+fallback.child+'.');
   text(view,'.lm-border','The Russian administrative system shown here includes Crimea, Sevastopol, the DPR, LPR, Zaporizhzhia and Kherson regions. It differs from internationally recognised borders. Actual control is not shown.');
   for(const btn of view.querySelectorAll('.lm-geo button'))btn.textContent={main:'Main region',world:'World',regional:'Russian federal subjects'}[btn.dataset.view];
   text(view,'.lm-links .lm-open','Enlarge map ↗');text(view,'a[download]','Download PNG ↓');
   one(view,'img').alt='Share by country · '+one(view,'.lm-credit b').textContent;
  }
 }
 for(const view of views){
  const image=one(view,'img'),links=view.querySelectorAll('a.lm-open,a[download]'),note=one(view,'.lm-border');
  const geo=view.querySelectorAll('.lm-geo button');
  for(const button of geo)button.onclick=()=>{
   const data=button.dataset;
   image.src=data.img;image.width=Number(data.width);image.height=Number(data.height);
   image.alt=button.textContent+' · '+one(view,'.lm-credit b').textContent;
   for(const a of links)a.href=data.png;
   if(note)note.hidden=data.view!=='regional';
   for(const btn of geo)btn.setAttribute('aria-pressed',String(btn===button));
  };
 }
 buttons.forEach((button,i)=>button.onclick=()=>{
  const next=one(views[i],'img');
  if(!next.hasAttribute('src'))next.src=next.dataset.src;
  views.forEach((view,j)=>{view.hidden=i!==j;buttons[j].setAttribute('aria-pressed',String(i===j))});
 });
 for(const anchor of panel.querySelectorAll('.lm-open'))anchor.onclick=event=>{
  if(event.ctrlKey||event.metaKey||event.shiftKey||!window.HTMLDialogElement)return;
  event.preventDefault();
  const modal=document.createElement('dialog'),close=document.createElement('button'),zoom=document.createElement('button');
  const toolbar=document.createElement('div'),scroll=document.createElement('div'),img=new Image();
  modal.className='lm-modal';
  img.alt=one(anchor.closest('.lm-view'),'img').alt;img.src=anchor.href;
  modal.setAttribute('aria-label',img.alt);
  close.textContent=en?'Close ×':'Закрыть ×';close.onclick=()=>modal.close();
  zoom.textContent='100%';zoom.onclick=img.onclick=()=>{
   const enlarged=scroll.classList.toggle('lm-actual');
   zoom.textContent=enlarged?(en?'Fit':'По размеру окна'):'100%';
  };
  toolbar.append(zoom,close);scroll.append(img);modal.append(toolbar,scroll);panel.append(modal);
  modal.onclose=()=>modal.remove();
  modal.showModal();
 };
}
export async function connect(p,en=false){
 bindMaps(p,en);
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
