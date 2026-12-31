import fs from 'node:fs';
import {paths,version as pathVersion} from '../tree-paths.js';
import {country,distributionHTML} from '../distribution.js';
import {cardSource} from '../card-sources.js';
const data=JSON.parse(fs.readFileSync(new URL('../data/distributions.json',import.meta.url),'utf8'));
const descriptions=JSON.parse(fs.readFileSync(new URL('../data/lineage-descriptions.json',import.meta.url),'utf8'));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const noDetails='<p>Пока нет подробной информации</p>';
function statistics(key){
 if(!key)return noDetails;
 return distributionHTML(data.nodes[key]);
}
function editorial(entry,person){
 if(!entry)return '';
 const links=(entry.sources||[]).filter(s=>{try{return new URL(s.url).protocol==='https:'}catch{return false}}).map(s=>cardSource(s.url)&&new URL(s.url).hostname!=='github.com'?'<a href="'+esc(s.url)+'">'+esc(s.title)+' ↗</a>':esc(s.title)).join(' · ');
 const caveat=person&&['C','D','P','A/C','B/C'].includes(person.reviewGrade)?'<p class="muted">Атрибуция этой генетической линии персоне требует подтверждения.</p>':'';
 return '<p>'+esc(entry.text)+'</p>'+caveat+(links?'<p class="muted">Источники: '+links+'</p>':'');
}
const dates=JSON.parse(fs.readFileSync(new URL('../data/kin-tmrca.json',import.meta.url),'utf8'));
const fmt=n=>n.toLocaleString('ru-RU');
const join=new Intl.ListFormat('ru',{type:'conjunction'});
const context={
 'Y:A':'A объединяет несколько древних отцовских линий у основания древа Y-хромосомы. Для их различения важны обозначения отдельных мутаций.',
 'Y:I2a1a':'I2a1a входит в состав I2, одной из двух основных ветвей европейской отцовской линии I. В разных версиях древа буквенно-цифровые индексы меняются, поэтому для сравнения полезнее названия мутаций.',
 'Y:N1a':'N1a входит в отцовскую линию N-M231. Её дочерние ветви прослеживаются у разных народов Северной Евразии. Для сопоставления родословных особенно важны более поздние мутации.',
 'MT:L':'L — собирательное обозначение древних материнских линий, разнообразие которых особенно велико в Африке. От одной из них, L3, происходят ветви M и N.',
 'MT:B':'B объединяет материнские линии, известные в Восточной Азии и Америке. Их история связана с разными переселениями. Одного обозначения B недостаточно, чтобы определить путь конкретной семьи.',
 'MT:D':'D — ветвь материнской линии M. Её потомки известны в Восточной Азии и Сибири, а отдельные линии D участвовали в заселении Америки.',
 'MT:F':'F — материнская ветвь внутри R9. Её дочерние линии встречаются в Восточной и Юго-Восточной Азии. Среди них различают несколько ветвей F1.',
};
const extra={
 'MT:B':{title:'Материнские линии Азии и Америки',url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC1682412/'},
 'MT:D':{title:'Материнские линии Азии и Америки',url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC1952074/'},
 'Y:N1a':{title:'Филогеография гаплогруппы N',url:'https://pubmed.ncbi.nlm.nih.gov/27392075/'},
 'MT:L':{title:'Материнские линии Африки',url:'https://pubmed.ncbi.nlm.nih.gov/21368343/'},
 'MT:F':{title:'Материнские линии Восточной Азии',url:'https://evolutsioon.ut.ee/publications/Yao2002.pdf'}
};
function treeEntry(p,isGroup,key){
 const name=isGroup?p.group:p.branch, code=p.type+':'+name;
 const marker=key?.slice(key.indexOf(':')+1);
 const clean=name.replace(/\*$/,'');
 const node=data.lineages?.[key],stats=data.nodes[key];
 const chain=paths[p.id]||[],index=chain.lastIndexOf(marker||clean);
 const parent=node?.parent||(index>0?chain[index-1]:null);
 const kind=p.type==='Y'?'отцовская':'материнская';
 const parts=[];
 const canonical=marker&&marker!==clean?' ('+marker+')':'';
 if(isGroup){
  parts.push(context[code]||name+canonical+' — '+kind+' линия'+(parent?' внутри ветви '+parent:'')+'.');
 }else if(key&&key===data.groups[p.type+':'+p.group]){
  parts.push(name+' и '+p.group+' обозначают один узел древа. В этой карточке более узкая линия не установлена.');
 }else{
  parts.push(name+canonical+' — '+kind+' ветвь гаплогруппы '+p.group+'.');
  if(parent)parts.push('Её ближайшая родительская ветвь на древе — '+parent+'.');
  else parts.push('Для этого обозначения в доступном древе не удалось однозначно определить родительскую ветвь.');
 }
 if(node?.count>1&&isGroup){
  parts.push((node.count>3?'Среди её дочерних ветвей — ':'От этого узла отходят ветви ')+join.format(node.children)+'.');
 }
 const exact=marker||clean;
 const page=dates.pages[(p.type==='Y'?'clade/':'mt-clade/')+exact.toLowerCase()];
 const age=data.ages?.[key]||(page?.path?.at(-1)?.name===exact?page.age:null);
 const dated=age&&age.low>0&&age.high>=age.mean&&age.mean>=age.low;
 if(dated)parts.push('Возраст общего предка изученных линий '+exact+' оценивается примерно в '+fmt(age.mean)+' лет (интервал оценки от '+fmt(age.low)+' до '+fmt(age.high)+' лет).');
 else parts.push('Для '+exact+' в доступных данных нет надёжной датировки общего предка.');
 if(stats?.rows?.length){
  const total=stats.rows.reduce((n,r)=>n+r[1],0);
  const names=stats.rows.slice(0,3).map(([place,n])=>country(place)+' ('+fmt(n)+')');
  parts.push((stats.subtree?'География с учётом дочерних ветвей':'География тестов')+' — '+join.format(names)+(stats.rows.length>3?' и другие регионы.':'.'));
  if(total<10)parts.push('Выборка слишком мала для выводов о распространении линии.');
  else parts.push('Числа показывают количество тестов в базе, а не долю носителей среди населения.');
 }else parts.push('География этой линии по имеющейся выборке пока не установлена.');
 const sources=[{title:'FTDNAStat · '+(key?data.version:pathVersion),url:'https://ftdnastat.github.io/data/'}];
 if(dated)sources.push({title:'Оценка общего предка · FamilyTreeDNA Discover',url:'https://discover.familytreedna.com/'});
 if(extra[code])sources.push(extra[code]);
 return {text:parts.join(' '),sources};
}
export function groupSummary(type,group,person=null){
 const hasSubclade=person&&person.branch!==group&&data.branches[type+':'+person.branch]!==data.groups[type+':'+group];
 const key=data.groups[type+':'+group];
 const custom=person?editorial(descriptions.groups[type+':'+group]||treeEntry({...person,type,group},true,key),person):'';
 return '<section class="panel"><h2>О гаплогруппе '+esc(group)+'</h2>'+(custom||'<p>Гаплогруппа — большая ветвь генетического древа, объединяющая людей с общими наследуемыми мутациями. '+(type==='Y'?'Y-ДНК передаётся по прямой отцовской линии от отца к сыну.':'Митохондриальная ДНК передаётся от матери детям и прослеживает прямую материнскую линию.')+' Это лишь одна линия предков человека, а не его национальность или всё происхождение.</p>')+(hasSubclade?'':statistics(key))+'</section>';
}
export function branchSummary(p){
 const key=data.branches[p.type+':'+p.branch],group=data.groups[p.type+':'+p.group];
 const branchKey=p.type+':'+p.branch;
 const note=descriptions.notes?.[p.id];
 const entry=descriptions.branches[branchKey]||(p.id&&p.group?treeEntry(p,false,key):null);
 const custom=editorial(entry,p)+(entry&&note?.key===branchKey?'<p>'+esc(note.text)+'</p>':'');
 const star=p.branch.endsWith('*')?'Звёздочка означает, что более глубокая дочерняя ветвь не установлена в доступной атрибуции. ':'';
 return '<section class="panel"><h2>О субкладе '+esc(p.branch)+'</h2>'+(custom?(custom+(star?'<p class="muted">'+star+'</p>':'')):'<p>Субклад — более конкретная ветвь гаплогруппы, выделенная по наследуемым мутациям. Чем точнее определён субклад, тем точнее можно установить положение линии на древе. '+star+'</p>')+statistics(key===group?null:key)+'</section>';
}
