const GITHUB_REPO='mius1769-create/topperson';
const ui={ru:{navCatalog:'Каталог',navAbout:'О проекте',add:'Добавить персону',heroKicker:'ГЕНЕТИЧЕСКАЯ ГЕНЕАЛОГИЯ • ОТКРЫТЫЙ ПРОЕКТ',heroTitle:'У каждой ветви<br><em>есть история</em>',heroDesc:'Исследуйте Y-ДНК и материнские линии известных людей. В каждой записи показаны обозначение ветви, способ определения и ссылку на источник.',heroCta:'Исследовать каталог',statRecords:'исходных записей',statPublic:'публичных карточек',statY:'карточек Y-ДНК',statMt:'карточек мтДНК',statsNote:'Публичный каталог не включает неопубликованные записи и повторные карточки одной персоны.',exploreKicker:'ИНТЕРАКТИВНЫЙ КАТАЛОГ',exploreTitle:'Гаплогруппы и люди',exploreDesc:'Выберите корневую гаплогруппу, чтобы увидеть связанных людей.',search:'Найти субклад или персону',all:'Все',source:'Источник:',random:'Случайная персона ✳',mapTitle:'КОРНЕВЫЕ ГАПЛОГРУППЫ',horizontal:'Горизонтально',vertical:'Вертикально',aboutKicker:'ОТКРЫТЫЙ ПРОЕКТ',aboutTitle:'О проекте',aboutP1:'Проект «Линии истории» носит открытый характер. Все представленные данные собраны из открытых источников.',aboutP2:'Сведения о генетической принадлежности персон сопровождаются ссылками на источники и оценкой достоверности, когда она установлена.',footer:'Открытый исследовательский проект',formKicker:'ПРЕДЛОЖИТЬ ЗАПИСЬ',formTitle:'Добавить персону',formIntro:'Заявка появится в каталоге только после проверки источников и модерации.',name:'ФИО *',years:'Годы жизни',bio:'Краткая информация о личности *',type:'Тип ДНК *',group:'Гаплогруппа *',branch:'Субклад *',nomen:'Номенклатура *',evidenceSource:'Источник атрибуции *',evidenceUrl:'Ссылка на доказательство *',photo:'Фотография или реконструкция',photoNote:'Файл останется у вас до отправки заявки. При подаче через GitHub прикрепите его к заявке.',preview:'Предпросмотр',submit:'Отправить на модерацию',other:'Другой',records:'записей',groups:'гаплогрупп',people:'персон',noMatches:'Совпадений не найдено',noBranches:'Для этого фильтра ветвей нет',groupHint:'Здесь показаны люди выбранной корневой гаплогруппы.',branchHint:'Обозначение из таблицы',personSources:'ПЕРСОНЫ И ИСТОЧНИКИ',method:'Определение',sample:'Образец',branchField:'Ветвь',sourceField:'Источник',sourceRow:'Строка MASTER',noQuery:'Попробуйте другой запрос.',previewTitle:'Предпросмотр заявки',photoAttach:'Фото выбрано. При отправке через GitHub прикрепите его вручную к заявке.'},en:{navCatalog:'Catalog',navAbout:'About',add:'Add a person',heroKicker:'GENETIC GENEALOGY • OPEN PROJECT',heroTitle:'Every branch<br><em>has a story</em>',heroDesc:'Explore the paternal and maternal lineages of notable people. Each record shows its branch, evidence method, and source link.',heroCta:'Explore the catalog',statRecords:'source records',statPublic:'public profiles',statY:'Y-DNA profiles',statMt:'mtDNA profiles',statsNote:'The public catalog excludes unpublished records and duplicate profiles for the same person.',exploreKicker:'INTERACTIVE CATALOG',exploreTitle:'Haplogroups & people',exploreDesc:'Choose a root haplogroup to see the people in it.',search:'Search for a branch or person',all:'All',source:'Source:',random:'Random person ✳',mapTitle:'ROOT HAPLOGROUPS',horizontal:'Horizontal',vertical:'Vertical',aboutKicker:'OPEN PROJECT',aboutTitle:'About the project',aboutP1:'Lines of History is an open project. All presented data are collected from publicly available sources.',aboutP2:'Genetic attributions are accompanied by source links and an evidence assessment where established.',footer:'Open research project',formKicker:'SUGGEST A RECORD',formTitle:'Add a person',formIntro:'The record will appear in the catalog only after source review and moderation.',name:'Full name *',years:'Years of life',bio:'Short biography *',type:'DNA type *',group:'Haplogroup *',branch:'Subclade *',nomen:'Nomenclature *',evidenceSource:'Attribution source *',evidenceUrl:'Evidence URL *',photo:'Photo or reconstruction',photoNote:'The file stays on your device until submission. Attach it to the GitHub issue when submitting.',preview:'Preview',submit:'Submit for review',other:'Other',records:'records',groups:'haplogroups',people:'people',noMatches:'No matches',noBranches:'No branches for this filter',groupHint:'People in the selected root haplogroup are shown here.',branchHint:'Label in the database',personSources:'PEOPLE AND SOURCES',method:'Method',sample:'Sample',branchField:'Branch',sourceField:'Source',sourceRow:'MASTER row',noQuery:'Try another search.',previewTitle:'Submission preview',photoAttach:'Photo selected. Attach it manually to the GitHub issue.'}};

let lang=localStorage.getItem('haplo-lang')==='en'?'en':'ru';const T=()=>ui[lang];
function el(tag,className,text){const x=document.createElement(tag);if(className)x.className=className;if(text!==undefined)x.textContent=text;return x}

const dialog=document.querySelector('#person-dialog'),form=document.querySelector('#person-form'),formResult=document.querySelector('#form-result');
document.querySelector('#add-person').addEventListener('click',()=>dialog.showModal());document.querySelector('#close-dialog').addEventListener('click',()=>dialog.close());dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
function proposal(){const f=new FormData(form);const group=String(f.get('group')||'').trim(),branch=String(f.get('branch')||'').trim();const type=String(f.get('type')),nomen=String(f.get('nomenclature'));const code=type==='MT'?(/^[A-Z][0-9a-z]+$/.test(branch)?branch:null):(/^[A-Z]{1,3}-[A-Za-z0-9]+$/.test(branch)?branch:/^[A-Za-z0-9]+$/.test(branch)&&/^[A-Z]{1,3}[0-9a-z]*$/.test(group)?`${group[0]}-${branch}`:null);const treeUrl=code&&nomen?(nomen==='YFull'?`https://www.yfull.com/${type==='Y'?'tree':'mtree'}/${encodeURIComponent(code)}/`:type==='Y'?`https://discover.familytreedna.com/y-dna/${encodeURIComponent(code)}/tree`:null):null;return {name:String(f.get('name')||'').trim(),years:String(f.get('years')||'').trim(),bio:String(f.get('bio')||'').trim(),type,group,branch,nomenclature:nomen,evidenceSource:String(f.get('source')),evidenceUrl:String(f.get('evidenceUrl')||'').trim(),treeUrl,moderationStatus:'pending'}}
function showProposal(p){formResult.replaceChildren();const card=el('div','proposal-preview');card.append(el('strong','',`${T().previewTitle}: ${p.name}`),el('p','',[p.years,p.bio].filter(Boolean).join(' · ')),el('p','',[p.type==='Y'?'Y-DNA':'mtDNA',p.group,p.branch,p.nomenclature].filter(Boolean).join(' · ')),el('p','',`${T().evidenceSource.replace(' *','')}: ${p.evidenceSource}`),el('p','',`${T().evidenceUrl.replace(' *','')}: ${p.evidenceUrl}`));if(p.treeUrl){const a=el('a','',p.nomenclature+' ↗');a.href=p.treeUrl;a.target='_blank';a.rel='noopener noreferrer';card.append(a)}formResult.append(card)}
document.querySelector('#preview-person').addEventListener('click',()=>{if(!form.reportValidity())return;showProposal(proposal())});
form.addEventListener('submit',e=>{e.preventDefault();if(step<2){advance();return}if(!form.reportValidity())return;const p=proposal();showProposal(p);const body=[`## ${lang==='ru'?'Персона':'Person'}`,`- ${lang==='ru'?'ФИО':'Full name'}: ${p.name}`,`- ${lang==='ru'?'Годы жизни':'Years'}: ${p.years||'—'}`,`- ${lang==='ru'?'Тип ДНК':'DNA type'}: ${p.type}`,`- ${lang==='ru'?'Гаплогруппа':'Haplogroup'}: ${p.group}`,`- ${lang==='ru'?'Субклад':'Subclade'}: ${p.branch}`,`- ${lang==='ru'?'Номенклатура':'Nomenclature'}: ${p.nomenclature}`,`- ${lang==='ru'?'Источник атрибуции':'Attribution source'}: ${p.evidenceSource}`,`- ${lang==='ru'?'Ссылка на доказательство':'Evidence URL'}: ${p.evidenceUrl}`,`- ${lang==='ru'?'Предлагаемая ссылка на дерево (проверить при модерации)':'Proposed tree link (verify during moderation)'}: ${p.treeUrl||'—'}`,`\n## ${lang==='ru'?'Краткая информация':'Short biography'}\n${p.bio}`,`\n${lang==='ru'?'Статус: ожидает модерации. Не добавлять в каталог до проверки.':'Status: pending review. Do not add to catalog before verification.'}`].join('\n');const url=`https://github.com/${GITHUB_REPO}/issues/new?title=${encodeURIComponent('Персона: '+p.name)}&body=${encodeURIComponent(body)}`;document.dispatchEvent(new Event('proposal-ready'));window.open(url,'_blank','noopener,noreferrer');formResult.append(el('p','draft-message',lang==='ru'?'Открыта заявка GitHub. Проверьте поля и нажмите «Submit new issue».':'A GitHub issue draft was opened. Check the fields and submit the issue.'))});

const translatedNodes=[...document.querySelectorAll('[data-en]')].map(n=>({n,ru:n.innerHTML,en:n.dataset.en}));
function setHomeLang(next){lang=next;document.documentElement.lang=lang;localStorage.setItem('haplo-lang',lang);for(const {n,ru,en} of translatedNodes) if(lang==='en')n.textContent=en;else n.innerHTML=ru;document.querySelectorAll('[data-lang]').forEach(b=>b.classList.toggle('active',b.dataset.lang===lang));}
document.querySelectorAll('[data-lang]').forEach(b=>b.addEventListener('click',()=>setHomeLang(b.dataset.lang)));setHomeLang(lang);
if(new URLSearchParams(location.search).get('add')==='1')dialog.showModal();

let step=0;
const prev=form.querySelector('#prev-step'),next=form.querySelector('#next-step');
const fields=[...form.querySelectorAll('.form-grid label')];
function updateStep(){
 const en=lang==='en';
 fields.forEach((label,i)=>{label.hidden=(i<3?0:i<7?1:2)!==step});
 form.querySelector('#step-name').textContent=(step+1)+' / 3 · '+(en?['Person','DNA lineage','Evidence']:['Персона','Гаплогруппа','Источник'])[step];
 prev.hidden=step===0;prev.textContent=en?'Back':'Назад';
 next.hidden=step===2;next.textContent=en?'Next':'Далее';
 for(const id of ['preview-person','submit-person'])form.querySelector('#'+id).hidden=step!==2;
 formResult.replaceChildren();
}
function advance(){
 for(const field of fields)if(!field.hidden&&!field.querySelector('input,textarea,select').reportValidity())return;
 step=Math.min(2,step+1);updateStep();
 fields.find(f=>!f.hidden).querySelector('input,textarea,select').focus();
}
next.onclick=advance;
prev.onclick=()=>{step=Math.max(0,step-1);updateStep()};
form.addEventListener('keydown',e=>{if(e.key==='Enter'&&step<2&&e.target.tagName==='INPUT'){e.preventDefault();advance()}});
form.addEventListener('input',()=>formResult.replaceChildren());
document.querySelectorAll('[data-lang]').forEach(b=>b.addEventListener('click',updateStep));
document.querySelectorAll('.sample img').forEach(img=>{img.onerror=()=>img.remove();if(img.complete&&!img.naturalWidth)img.remove()});
updateStep();

;(()=>{
const letters={'а':'a','в':'b','е':'e','к':'k','м':'m','н':'h','о':'o','р':'r','с':'c','т':'t','у':'y','х':'x'};
function normalize(text){
 const s=String(text||'').trim().toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ');
 if(!/\d/.test(s)|| !/^[a-zа-я][a-zа-я0-9 ‑–—-]*$/i.test(s))return s;
 return s.replace(/[ ‑–—-]/g,'').replace(/[авекмнорстух]/g,c=>letters[c]);
}
function near(a,b){
 if(a===b||Math.abs(a.length-b.length)>1)return false;
 if(a.length>b.length)return near(b,a);
 let i=0;while(i<a.length&&a[i]===b[i])i++;
 if(a.length!==b.length)return a.slice(i)===b.slice(i+1);
 return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
}
function suggestions(query,names){
 const q=normalize(query);
 if(!/^[a-zа-я]{4,}$/i.test(q))return [];
 return [...new Set(names.filter(name=>normalize(name).split(/[ -]/).some(word=>near(q,word))))];
}

const field=document.getElementById('hero-query');
if(!field?.list)return;

const data=JSON.parse(document.getElementById('person-index')?.textContent||'[]');
const names=data.flatMap(row=>row.slice(1,3));
const result=el('div','person-matches');
result.setAttribute('aria-live','polite');
field.form.after(result);
let single;
function suggest(){
 result.replaceChildren();result.hidden=true;single=null;
 const q=normalize(field.value);
 if(q.length<4||!/^[a-zа-я -]+$/i.test(q))return;
 let hits=data.filter(row=>row.slice(1,3).some(n=>normalize(n).includes(q)));
 if(!hits.length){
  const close=new Set(suggestions(q,names));
  hits=data.filter(row=>row.slice(1,3).some(n=>close.has(n)));
 }
 if(!hits.length)return;
 if(hits.length===1)single=hits[0][0];
 result.hidden=false;
 for(const [id,ru,en,years,type,branch] of hits.slice(0,5)){
  const a=el('a');a.href='person/'+id+'/';
  a.style.cssText='display:block;background:white;color:#133b40;padding:12px 16px;margin:6px 0;border:1px solid #bddcd4;border-radius:12px;text-decoration:none';
  const dna=lang==='en'?(type==='Y'?'Y-DNA':'mtDNA'):(type==='Y'?'Y-ДНК':'мтДНК');
  a.append(el('strong','',lang==='en'?en:ru),el('br'),el('small','',[years,dna,branch].filter(Boolean).join(' · ')));
  result.append(a);
 }
 if(hits.length>5)result.append(el('small','',(lang==='en'?'Total: ':'Всего найдено: ')+hits.length));
}
field.form.addEventListener('submit',e=>{
 suggest();
 if(single){e.preventDefault();location.assign('person/'+single+'/')}
});
document.querySelectorAll('[data-lang]').forEach(b=>b.addEventListener('click',suggest));
field.addEventListener('input',suggest);suggest();
})();
