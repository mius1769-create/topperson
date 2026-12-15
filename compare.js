import {paths,version} from './tree-paths.js?v=audit-15';
function localComparison(p,q){
 const left=paths[p.id]||[],right=paths[q.id]||[];
 let i=0;
 while(i<left.length&&left[i]===right[i])i++;
 if(!i)return null;
 const note=el('div','');
 const shared=left[i-1];
 const indirect=!acceptable(p)||!acceptable(q);
 note.append(el('h2',(indirect?'Общая ветвь по данным карточек · ':'Общая ветвь · ')+shared));
 const ids=new Set([p.id,q.id]);
 if(ids.has(578)&&ids.has(429))note.append(el('p','Александр Невский принадлежал к династии Рюриковичей. Ветвь N-VL11 входит в N-Y10931, указанную для династии.'));
 if(ids.has(578)&&ids.has(343))note.append(el('p','Дмитрий Александрович — сын Александра Невского. Обе карточки опираются на данные об одной отцовской линии.'));
 for(const path of [left,right]){
  if(path.length>i){
   const row=el('p',path.slice(i-1).join(' → '));
   row.style.overflowWrap='anywhere';note.append(row);
  }
 }
 if(ids.has(578))note.append(el('p','Ветвь Невского указана предположительно, по опубликованным сведениям об исследовании останков его сына Дмитрия Александровича. Прямого результата теста Невского в проекте нет.'));
 else if(indirect)note.append(el('p','Для одной или обеих записей принадлежность к ветви требует уточнения. Здесь показано их положение на древе проекта.'));
 note.append(el('small','По общей ветви нельзя определить степень родства.'));
 return note;
}
import {loadTree,commonNode,nodeAge} from './ftdnastat-tree.js';
const people=window.HAPLO_DISPLAY_RECORDS||[], translations=window.HAPLO_TRANSLATIONS?.ru||{};
const type=document.querySelector('#compare-type'),a=document.querySelector('#compare-a'),b=document.querySelector('#compare-b'),options=document.querySelector('#compare-options'),result=document.querySelector('#compare-result');
const name=p=>translations[p.id]?.name||p.name;
const label=p=>name(p)+' · '+p.branch+' [#'+p.id+']';
let choices=new Map(),revision=0;
const el=(tag,txt)=>{const n=document.createElement(tag);n.textContent=txt;return n};
function refresh(){revision++;choices=new Map(people.filter(p=>p.type===type.value).sort((a,b)=>name(a).localeCompare(name(b),'ru')).map(p=>[label(p),p]));options.replaceChildren(...[...choices.keys()].map(k=>{const n=document.createElement('option');n.value=k;return n}));a.value=b.value='';result.replaceChildren()}
type.addEventListener('change',refresh);refresh();
const acceptable=p=>['A','B','A/B','F'].includes(p.reviewGrade)||p.source==='FTDNAStat'||p.source==='Scientific research'||p.genopoiskTested;
document.querySelector('#compare-form').addEventListener('submit',async e=>{
 e.preventDefault();const run=++revision,p=choices.get(a.value),q=choices.get(b.value),kind=type.value;
 result.replaceChildren();if(!p||!q||p.id===q.id){result.append(el('p','Выберите две разные записи из списка.'));return}
 for(const x of [p,q]){const link=el('a',name(x)+' — '+x.branch);link.href='person/'+x.id+'/';const line=el('p','');line.append(link);result.append(line)}
 const local=localComparison(p,q);if(local)result.append(local);
 if(!acceptable(p)||!acceptable(q)){
  if(!local)result.append(el('p','Пока нет подробной информации'));
  return;
 }
 const pending=el('p','Уточняем возраст ветви…');result.append(pending);
 try{const tree=await loadTree(kind);if(run!==revision)return;pending.remove();
 const resolve=x=>{const n=tree.resolve(x.branch);return n&&(kind!=='Y'||n.name[0]===x.group[0])?n:null};
 const x=resolve(p),y=resolve(q);if(!x||!y){if(local)return;result.append(el('p','Пока нет подробной информации'));return}
 const shared=commonNode(tree,x,y);if(!shared){if(local)return;result.append(el('p','Общую ветвь пока не удалось определить.'));return}
 local?.remove();
 const steps=n=>tree.path(n).length-tree.path(shared).length;
 result.append(el('h2','Общая ветвь · '+shared.name),el('p','Число переходов до общей ветви по древу: '+name(p)+' — '+steps(x)+', '+name(q)+' — '+steps(y)+'. Это не число поколений.'));const age=nodeAge(shared);
 if(age){result.append(el('p','TMRCA: '+age.mean.toLocaleString('ru-RU')+' лет до 1950 года'+(Number.isFinite(age.low)&&Number.isFinite(age.high)?' (диапазон '+age.low.toLocaleString('ru-RU')+'–'+age.high.toLocaleString('ru-RU')+')':'')))}else result.append(el('p','Датировка узла отсутствует.'));
 result.append(el('p','Это оценка возраста ветви, а не доказательство близкого родства.'));
 }catch{if(run===revision){pending.remove();if(local)return;result.append(el('p','Источник временно недоступен. Попробуйте позже.'))}}
});
