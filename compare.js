import {loadTree,commonNode,nodeAge} from './ftdnastat-tree.js';
const people=window.HAPLO_DISPLAY_RECORDS||[], translations=window.HAPLO_TRANSLATIONS?.ru||{};
const type=document.querySelector('#compare-type'),a=document.querySelector('#compare-a'),b=document.querySelector('#compare-b'),options=document.querySelector('#compare-options'),result=document.querySelector('#compare-result');
const name=p=>translations[p.id]?.name||p.name;
const label=p=>name(p)+' · '+p.branch+' [#'+p.id+']';
let choices=new Map(),revision=0;
const el=(tag,txt)=>{const n=document.createElement(tag);n.textContent=txt;return n};
function refresh(){revision++;choices=new Map(people.filter(p=>p.type===type.value).sort((a,b)=>name(a).localeCompare(name(b),'ru')).map(p=>[label(p),p]));options.replaceChildren(...[...choices.keys()].map(k=>{const n=document.createElement('option');n.value=k;return n}));a.value=b.value='';result.replaceChildren()}
type.addEventListener('change',refresh);refresh();
const acceptable=p=>['A','B','A/B'].includes(p.reviewGrade)||p.source==='FTDNAStat'||p.source==='Scientific research'||p.genopoiskTested;
document.querySelector('#compare-form').addEventListener('submit',async e=>{
 e.preventDefault();const run=++revision,p=choices.get(a.value),q=choices.get(b.value),kind=type.value;
 result.replaceChildren();if(!p||!q||p.id===q.id){result.append(el('p','Выберите две разные записи из списка.'));return}
 for(const x of [p,q]){const link=el('a',name(x)+' — '+x.branch);link.href='person/'+x.id+'/';const line=el('p','');line.append(link);result.append(line)}
 if(!acceptable(p)||!acceptable(q)){result.append(el('p','Для одной или обеих записей недостаточно проверенных данных для расчёта общего узла. См. основания атрибуции в карточках.'));return}
 const pending=el('p','Загружаем дерево FTDNAStat…');result.append(pending);
 try{const tree=await loadTree(kind);if(run!==revision)return;pending.remove();
 const resolve=x=>{const n=tree.resolve(x.branch);return n&&(kind!=='Y'||n.name[0]===x.group[0])?n:null};
 const x=resolve(p),y=resolve(q);if(!x||!y){result.append(el('p','Не удалось однозначно определить обе ветви. Датировка не выполняется.'));return}
 const shared=commonNode(tree,x,y);if(!shared){result.append(el('p','Общий узел не установлен в доступном дереве.'));return}
 result.append(el('h2','Общий узел: '+shared.name));const age=nodeAge(shared);
 if(age){result.append(el('p','TMRCA: '+age.mean.toLocaleString('ru-RU')+' лет до 1950 года'+(Number.isFinite(age.low)&&Number.isFinite(age.high)?' (диапазон '+age.low.toLocaleString('ru-RU')+'–'+age.high.toLocaleString('ru-RU')+')':'')))}else result.append(el('p','Датировка узла отсутствует.'));
 result.append(el('p','Это оценка возраста ветви, а не доказательство близкого родства.'));const src=el('a','Источник: FTDNAStat · '+(tree.version||'данные'));src.href='https://ftdnastat.github.io/data/';result.append(src)
 }catch{if(run===revision){pending.remove();result.append(el('p','Источник временно недоступен. Попробуйте позже.'))}}
});
