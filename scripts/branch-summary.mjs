import fs from 'node:fs';
import {distributionHTML} from '../distribution.js';
const data=JSON.parse(fs.readFileSync(new URL('../data/distributions.json',import.meta.url),'utf8'));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const noDetails='<p>Пока нет подробной информации</p>';
function statistics(key){
 if(!key)return noDetails;
 return distributionHTML(data.nodes[key]);
}
export function groupSummary(type,group,person=null){
 const hasSubclade=person&&person.branch!==group&&data.branches[type+':'+person.branch]!==data.groups[type+':'+group];
 const key=data.groups[type+':'+group];
 return '<section class="panel"><h2>О гаплогруппе '+esc(group)+'</h2><p>Гаплогруппа — большая ветвь генетического древа, объединяющая людей с общими наследуемыми мутациями. '+(type==='Y'?'Y-ДНК передаётся по прямой отцовской линии от отца к сыну.':'Митохондриальная ДНК передаётся от матери детям и прослеживает прямую материнскую линию.')+' Это лишь одна линия предков человека, а не его национальность или всё происхождение.</p>'+(hasSubclade?'':statistics(key))+'</section>';
}
export function branchSummary(p){
 const key=data.branches[p.type+':'+p.branch],group=data.groups[p.type+':'+p.group];
 return '<section class="panel"><h2>О субкладе '+esc(p.branch)+'</h2><p>Субклад — более конкретная ветвь гаплогруппы, выделенная по наследуемым мутациям. Чем точнее определён субклад, тем точнее можно установить положение линии на древе. '+(p.branch.endsWith('*')?'Звёздочка означает, что более глубокая ветвь не установлена в доступной атрибуции. ':'')+'</p>'+statistics(key===group?null:key)+'</section>';
}
