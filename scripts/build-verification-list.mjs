import fs from 'node:fs';
import vm from 'node:vm';

const context={window:{}};
vm.runInNewContext(fs.readFileSync(new URL('../data.js',import.meta.url),'utf8'),context);
vm.runInNewContext(fs.readFileSync(new URL('../display-records.js',import.meta.url),'utf8'),context);
const visible=context.window.HAPLO_DISPLAY_RECORDS;
const source=JSON.parse(fs.readFileSync(new URL('../data/people.json',import.meta.url)));
const reviews=JSON.parse(fs.readFileSync(new URL('../data/subclade-review.json',import.meta.url))).records;
const byReview=new Map(reviews.map(r=>[r.id,r]));
const translations=JSON.parse(fs.readFileSync(new URL('../data/translations.json',import.meta.url)));
const names=new Map(visible.map(p=>[p.id,translations.ru[p.id]?.name||p.name]));
const low=visible.filter(p=>['C','B/C','A/C'].includes(p.reviewGrade));
const pending=visible.filter(p=>!p.reviewGrade);
const excluded=source.filter(p=>byReview.get(p.id)?.grade==='D');
const groups=[['1. Спорный или косвенный субклад',low],['2. Ещё нет ручной оценки',pending],['3. Пока сняты с публикации',excluded]];
const lines=['# Субклады для ручной проверки','','Список сформирован по исходной базе и замечаниям пользователя. Внутри каждого раздела сортировка по ID. Для обратной связи достаточно ID, точного SNP, ссылки на первичный источник и указания, относится ли тест к самой персоне или к потомку.','','Здесь не повторяется 31 запись с оценкой A, B или A/B. В выдаче «Ваш субклад» участвуют только Y-ДНК записи из этой группы, для которых удалось восстановить путь FTDNAStat.', ''];
for(const [heading,rows] of groups){lines.push(`## ${heading} — ${rows.length}`,'');for(const p of rows){const review=byReview.get(p.id),original=source.find(x=>x.id===p.id)||p;const name=names.get(p.id)||translations.ru[p.id]?.name||p.name;const urls=[...new Set([...(review?.urls||[]),...(original.urls||[])])].filter(x=>/^https:\/\//.test(x));lines.push(`- **ID ${p.id} — ${name}** (${p.type==='Y'?'Y-ДНК':'мтДНК'}). Исходный субклад: ${original.branch}; предложено: ${review?.suggestedBranch||'нет уточнения'}. Источник в базе: ${original.source}. ${urls.length?`Проверить: ${urls.map((u,i)=>`[${i+1}](${u})`).join(', ')}.`:'Ссылка отсутствует.'}`)}lines.push('')}
fs.writeFileSync(new URL('../outputs/ТРЕБУЮТ_ПРОВЕРКИ_СУБКЛАДЫ.md',import.meta.url),lines.join('\n'));
console.log(`Verification list: ${low.length} disputed, ${pending.length} unrated, ${excluded.length} withheld`);
