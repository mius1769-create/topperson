import fs from 'node:fs';
import {distributionHTML} from '../distribution.js';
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
export function groupSummary(type,group,person=null){
 const hasSubclade=person&&person.branch!==group&&data.branches[type+':'+person.branch]!==data.groups[type+':'+group];
 const key=data.groups[type+':'+group];
 const custom=person?editorial(descriptions.groups[type+':'+group],person):'';
 return '<section class="panel"><h2>О гаплогруппе '+esc(group)+'</h2>'+(custom||'<p>Гаплогруппа — большая ветвь генетического древа, объединяющая людей с общими наследуемыми мутациями. '+(type==='Y'?'Y-ДНК передаётся по прямой отцовской линии от отца к сыну.':'Митохондриальная ДНК передаётся от матери детям и прослеживает прямую материнскую линию.')+' Это лишь одна линия предков человека, а не его национальность или всё происхождение.</p>')+(hasSubclade?'':statistics(key))+'</section>';
}
export function branchSummary(p){
 const key=data.branches[p.type+':'+p.branch],group=data.groups[p.type+':'+p.group];
 const branchKey=p.type+':'+p.branch;
 const note=descriptions.notes?.[p.id];
 const entry=descriptions.branches[branchKey];
 const custom=editorial(entry,p)+(entry&&note?.key===branchKey?'<p>'+esc(note.text)+'</p>':'');
 const star=p.branch.endsWith('*')?'Звёздочка означает, что более глубокая дочерняя ветвь не установлена в доступной атрибуции. ':'';
 return '<section class="panel"><h2>О субкладе '+esc(p.branch)+'</h2>'+(custom?(custom+(star?'<p class="muted">'+star+'</p>':'')):'<p>Субклад — более конкретная ветвь гаплогруппы, выделенная по наследуемым мутациям. Чем точнее определён субклад, тем точнее можно установить положение линии на древе. '+star+'</p>')+statistics(key===group?null:key)+'</section>';
}
