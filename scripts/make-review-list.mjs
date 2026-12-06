import fs from 'node:fs';
import path from 'node:path';

const root=path.resolve(import.meta.dirname,'..');
const people=JSON.parse(fs.readFileSync(path.join(root,'data/people.json'),'utf8'));
const ru=JSON.parse(fs.readFileSync(path.join(root,'data/translations.json'),'utf8')).ru;
const redundant=new Set([227,238,117,138,142,143,254,157,260,248,246,218,257]);
const rows=[];
for(const p of people){
 if(redundant.has(p.id)||p.id===245)continue;
 const t=ru[p.id]||{};
 const evidence=[p.branch,p.method,p.sample,p.status,t.method,t.sample,t.status].join(' ');
 const reasons=[];
 if(/^(?:—|-)$/.test(p.branch.trim())||/не определ|не указан|not tested|same as/i.test(p.branch+' '+p.status))reasons.push('субклад отсутствует или указан слишком широко');
 if(/предик|предполож|спекулятив|probable|likely|possibly|predicted|\?/i.test(evidence))reasons.push('субклад предположительный');
 if(/STR|маркер|surname|фамил/i.test(evidence))reasons.push('проверить SNP после STR или фамильного проекта');
 if(/\/|;|также|или|also/i.test(p.branch))reasons.push('в записи несколько вариантов ветви');
 if(!reasons.length&&/relative|cousin|родствен|потом|descendant|линии|lineage|косвен/i.test(evidence))reasons.push('сверить ветвь родственника с атрибуцией персоне');
 if(!reasons.length&&/MolGen/i.test(p.source)&&/обсужд|внешн|не глубок|не уточн|косвен/i.test(evidence))reasons.push('сверить форумное сообщение с первичным тестом');
 if(!reasons.length)continue;
 const priority=reasons.some(x=>/отсутствует|предположительный|STR|несколько вариантов/.test(x))?'1 — уточнить субклад':'2 — сверить подтверждение';
 rows.push({id:p.id,name:t.name||p.name,type:p.type,branch:p.branch,priority,reason:reasons.join('; '),source:p.source,urls:p.urls});
}
rows.sort((a,b)=>a.priority.localeCompare(b.priority)||a.id-b.id);
const out=path.join(root,'outputs');fs.mkdirSync(out,{recursive:true});
const esc=x=>'"'+String(x??'').replaceAll('"','""')+'"';
const header=['ID','Персона','Тип ДНК','Субклад в базе','Очередь','Что проверить','Источник в базе','Ссылка(и) из базы','Ваш вердикт','Уточнённый субклад','Новая ссылка'];
fs.writeFileSync(path.join(out,'СПИСОК_УТОЧНЕНИЯ_СУБКЛАДОВ.csv'),'\uFEFF'+[header,...rows.map(r=>[r.id,r.name,r.type,r.branch,r.priority,r.reason,r.source,r.urls.join(' | '),'','',''])].map(a=>a.map(esc).join(';')).join('\r\n'),'utf8');
const table=arr=>arr.map(r=>`| ${r.id} | ${r.name.replaceAll('|','/')} | ${r.type} | ${r.branch.replaceAll('|','/')} | ${r.reason.replaceAll('|','/')} | ${r.urls.map((u,i)=>`[${r.source}${r.urls.length>1?' '+(i+1):''}](${u})`).join(', ')} |`);
const groups=[rows.filter(r=>r.priority.startsWith('1')),rows.filter(r=>r.priority.startsWith('2'))];
const lines=['# Персоны для уточнения субклада','','Список составлен из записей, которые сейчас отображаются на сайте. **Источник** означает поле и ссылку из исходной базы; это не подтверждение качества источника. В списке могут быть корректные результаты: задача — проверить глубину ветви, метод и актуальную номенклатуру. Повторные строки одной персоны исключены. Лермонтов № 245 уже исправлен на R-FT28743.','','Таблица для отметок: [CSV](СПИСОК_УТОЧНЕНИЯ_СУБКЛАДОВ.csv). Последние три колонки оставлены пустыми для вашего вердикта, уточнённого субклада и новой ссылки.','','## 1. Субклад отсутствует, предположителен или записан неоднозначно','','| ID | Персона | ДНК | Сейчас указано | Что проверить | Источник в базе |','| ---: | --- | --- | --- | --- | --- |',...table(groups[0]),'','## 2. Субклад указан, но нужна сверка атрибуции и источника','','| ID | Персона | ДНК | Сейчас указано | Что проверить | Источник в базе |','| ---: | --- | --- | --- | --- | --- |',...table(groups[1]),'','## Отдельно: различия в скрытых дублях','','У следующих персон в исходной базе были две строки с разными ветвями. На сайте показывается одна карточка, но разницу нужно проверить:','','| Персона | Записи и ветви |','| --- | --- |',
...[[22,227],[117,216],[138,255],[142,249],[157,252],[184,248]].map(([a,b])=>{const x=people.find(p=>p.id===a),y=people.find(p=>p.id===b);const link=p=>`[${p.source}](${p.urls[0]})`;return `| ${ru[a]?.name||x.name} | № ${a}: ${x.branch.replaceAll('|','/')} — ${link(x)}; № ${b}: ${y.branch.replaceAll('|','/')} — ${link(y)} |`}),
'','Это не означает, что пары ветвей всегда несовместимы: некоторые обозначают родительский и дочерний узел. Нужна ссылка на актуальный первичный результат.',''];
fs.writeFileSync(path.join(out,'СПИСОК_УТОЧНЕНИЯ_СУБКЛАДОВ.md'),lines.join('\n'),'utf8');
console.log(JSON.stringify({total:rows.length,first:groups[0].length,second:groups[1].length}));
