import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const people = JSON.parse(fs.readFileSync(path.join(root, 'data/people.json'), 'utf8'));
const ru = JSON.parse(fs.readFileSync(path.join(root, 'data/translations.json'), 'utf8')).ru;
const rows = people.map(p => {
  const t = ru[String(p.id)] || {};
  const name = t.name || p.name;
  const evidence = [p.branch, p.method, p.sample, p.status, t.method, t.sample, t.status].join(' ');
  const reasons = [];
  if (/предик|предполож|спекулятив|probable|likely|possibly|predicted|\?/i.test(evidence)) reasons.push('гипотеза или предикция');
  if (/STR|маркер|фамил|same.surname|surname|однофамил/i.test(evidence)) reasons.push('STR или фамильный проект: уточнить SNP');
  if (/косвен|дальн|боков|cousin|relative|родствен|потом|descendant|lineage|line|по линии/i.test(evidence)) reasons.push('атрибуция через родственника или родословную');
  if (/обсужд|MolGen|форум/i.test(evidence + ' ' + p.source)) reasons.push('проверить первичный источник и актуальность');
  if (/^\s*[—-]\s*$|не указан|не определ|not tested|глубже не указан|same as/i.test(evidence)) reasons.push('нет точного субклада в записи');
  if (/\/|;|также|или|also/i.test(p.branch)) reasons.push('несколько вариантов или смешанная номенклатура');
  if (/Eupedia|MolGen/i.test(p.source) && !p.urls?.some(u => /familytreedna|yfull|pubmed|doi.org/i.test(u))) reasons.push('ссылка ведёт на вторичный источник');
  const priority = p.id === 245 ? 'ИСПРАВЛЕНО' : reasons.some(r => /гипотеза|STR|нет точного|несколько вариантов/.test(r)) ? 'высокий' : reasons.length >= 2 ? 'средний' : 'низкий';
  return {id:p.id,name,type:p.type,branch:p.branch,method:t.method||p.method,status:t.status||p.status,priority,reasons:[...new Set(reasons)].join('; '),url:p.urls?.[0]||''};
});
const out = path.join(root, 'outputs');
fs.mkdirSync(out, {recursive:true});
const esc = s => '"'+String(s??'').replaceAll('"','""')+'"';
const header = ['ID','Персона','Тип','Субклад в базе','Метод','Статус','Приоритет','Причины проверки','Источник'];
fs.writeFileSync(path.join(out,'audit-attributions.csv'), '\uFEFF'+[header,...rows.map(r=>[r.id,r.name,r.type,r.branch,r.method,r.status,r.priority,r.reasons,r.url])].map(a=>a.map(esc).join(';')).join('\r\n'),'utf8');
const high = rows.filter(r=>r.priority==='высокий');
const medium = rows.filter(r=>r.priority==='средний');
const md = [
 '# Записи для ручной проверки',
 '',
 'Автоматический список кандидатов на проверку, **не перечень доказанных ошибок**. Приоритет зависит от формулировки записи и типа ссылки. Исходный Excel не менялся. Полная таблица со всеми записями: [audit-attributions.csv](audit-attributions.csv).',
 '',
 '## Подтверждённая правка',
 '',
 '- **№ 245, Михаил Лермонтов:** прежняя запись о 12 маркерах устарела. Указана ветвь **R-FT28743** по современному патрилинейному представителю рода. [FTDNA Discover](https://discover.familytreedna.com/y-dna/R-FT28743/notable), [СВРТ](https://www.svrt.ru/smi/2024-03-04.pdf). Это не прямое тестирование поэта.',
 '',
 '## Высокий приоритет',
 '',
 '| ID | Персона | Тип | Сейчас указано | Почему проверить |',
 '| ---: | --- | --- | --- | --- |',
 ...high.map(r=>`| ${r.id} | ${r.name.replaceAll('|','/')} | ${r.type} | ${r.branch.replaceAll('|','/')} | ${r.reasons.replaceAll('|','/')} |`),
 '',
 '## Средний приоритет',
 '',
 'Здесь преимущественно атрибуции через родственников и записи с одной лишь вторичной ссылкой. Их нужно сверять с первичным тестом, родословной и текущей номенклатурой. Вся выборка — в CSV.',
 '',
 '| ID | Персона | Тип | Сейчас указано |',
 '| ---: | --- | --- | --- |',
 ...medium.map(r=>`| ${r.id} | ${r.name.replaceAll('|','/')} | ${r.type} | ${r.branch.replaceAll('|','/')} |`),
 '',
 'Для исправления пришлите ID, подтверждённый субклад и ссылку на первичный источник. Для атрибуции через родственника укажите степень и линию родства.',
 ''
].join('\n');
fs.writeFileSync(path.join(out,'СОМНИТЕЛЬНЫЕ_АТРИБУЦИИ.md'),md,'utf8');
console.log(`Всего ${rows.length}; высокий ${high.length}; средний ${medium.length}; низкий ${rows.filter(r=>r.priority==='низкий').length}`);
