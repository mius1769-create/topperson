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
function treeEntry(p,isGroup,key){
 const name=isGroup?p.group:p.branch, code=p.type+':'+name;
 const marker=key?.slice(key.indexOf(':')+1);
 const clean=name.replace(/\*$/,'');
 const node=data.lineages?.[key],stats=data.nodes[key];
 const chain=paths[p.id]||[],index=chain.lastIndexOf(marker||clean);
 const parent=node?.parent||(index>0?chain[index-1]:null);
 const kind=p.type==='Y'?'отцовская':'материнская';
 const parts=[];
 const overview=isGroup?descriptions.groups[code]:descriptions.branches[code];
 const ancestry=node?.ancestry||(index>=0?chain.slice(0,index+1):[]);
 const rootName=data.groups[p.type+':'+p.group]?.split(':')[1]||p.group;
 const rootIndex=ancestry.lastIndexOf(rootName);
 const matches=ancestry.slice(rootIndex+1).reverse().map(n=>p.type+':'+n);
 if(!isGroup&&!matches.length&&!key&&clean!==rootName)matches.push(p.type+':'+clean);
 const contextKey=!isGroup&&(!key||key!==data.groups[p.type+':'+p.group])&&matches.find(k=>descriptions.history?.[k]&&k!==p.type+':'+p.group&&k!==data.groups[p.type+':'+p.group]);
 const history=contextKey&&descriptions.history[contextKey];
 const canonical=marker&&marker!==clean?' ('+marker+')':'';
 if(isGroup){
  parts.push(overview?.text||name+canonical+' — '+kind+' линия'+(parent?' внутри ветви '+parent:'')+'.');
 }else if(key&&key===data.groups[p.type+':'+p.group]){
  parts.push(name+' и '+p.group+' обозначают один узел древа. В этой карточке более узкая линия не установлена.');
 }else{
  parts.push(name+canonical+' — '+kind+' ветвь гаплогруппы '+p.group+'.');
  if(parent)parts.push('Её ближайшая родительская ветвь на древе — '+parent+'.');
  else parts.push('Для этого обозначения в доступном древе не удалось однозначно определить родительскую ветвь.');
 }
 if(overview&&!isGroup){parts.push(overview.text);}else if(history){
  const anchor=contextKey.split(':')[1];
  if(anchor!==(marker||clean)&&anchor!==parent)parts.push('Более древняя ветвь на этом пути — '+anchor+'.');
  parts.push(history.text);
 }else if(!isGroup&&parent&&ancestry.length>=3&&!['RSRS','Y-Adam'].includes(ancestry.at(-3))){
  const ancestor=ancestry.at(-3);
  if(ancestor!==parent&&ancestor!==name&&ancestor!==p.group&&!ancestor.includes("'"))parts.push('На один уровень выше '+parent+' находится '+ancestor+'.');
 }
 if(node?.count>1&&!isGroup&&!history&&!name.endsWith('*')){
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
 if(overview||history)sources.unshift(...(overview||history).sources);

 return {text:parts.join(' '),sources};
}
export function groupSummary(type,group,person=null){
 const hasSubclade=person&&person.branch!==group&&data.branches[type+':'+person.branch]!==data.groups[type+':'+group];
 const key=data.groups[type+':'+group];
 const entry=descriptions.groups[type+':'+group];
 const custom=person?editorial(entry&&!entry.includeStats?entry:treeEntry({...person,type,group},true,key),person):'';
 return '<section class="panel"><h2>О гаплогруппе '+esc(group)+'</h2>'+(custom||'<p>Гаплогруппа — большая ветвь генетического древа, объединяющая людей с общими наследуемыми мутациями. '+(type==='Y'?'Y-ДНК передаётся по прямой отцовской линии от отца к сыну.':'Митохондриальная ДНК передаётся от матери детям и прослеживает прямую материнскую линию.')+' Это лишь одна линия предков человека, а не его национальность или всё происхождение.</p>')+(hasSubclade?'':statistics(key))+'</section>';
}
export function branchSummary(p){
 const key=data.branches[p.type+':'+p.branch],group=data.groups[p.type+':'+p.group];
 const branchKey=p.type+':'+p.branch;
 const note=descriptions.notes?.[p.id];
 const curated=descriptions.branches[branchKey];
 const entry=(curated?.includeStats?null:curated)||(p.id&&p.group?treeEntry(p,false,key):null);
 const custom=editorial(entry,p)+(entry&&note?.key===branchKey?'<p>'+esc(note.text)+'</p>':'');
 const star=p.branch.endsWith('*')?'Звёздочка означает, что более глубокая дочерняя ветвь не установлена в доступной атрибуции. ':'';
 return '<section class="panel"><h2>О субкладе '+esc(p.branch)+'</h2>'+(custom?(custom+(star?'<p class="muted">'+star+'</p>':'')):'<p>Субклад — более конкретная ветвь гаплогруппы, выделенная по наследуемым мутациям. Чем точнее определён субклад, тем точнее можно установить положение линии на древе. '+star+'</p>')+statistics(key===group?null:key)+'</section>';
}

export function markerSummary(p,label){
 if(p.type!=='Y'||p.branch!==p.group||label===p.group)return '';
 const entry=descriptions.branches[p.type+':'+label];
 if(!entry?.includeStats)return '';
 return '<section class="panel"><h2>О маркере '+esc(label)+'</h2>'+editorial(entry,p)+'</section>';
}
