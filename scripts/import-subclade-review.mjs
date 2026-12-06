import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const source=process.argv[2];
if(!source)throw Error('Usage: node scripts/import-subclade-review.mjs path/to/review.md');
const root=path.resolve(import.meta.dirname,'..');
const raw=fs.readFileSync(source,'utf8');
const people=JSON.parse(fs.readFileSync(path.join(root,'data/people.json'),'utf8'));
const ids=new Set(people.map(p=>p.id));
const records=[];
for(const line of raw.split(/\r?\n/)){
 if(!/^\|\s*\d+\s*\|/.test(line))continue;
 const cells=line.split('|').slice(1,-1).map(x=>x.trim());
 if(cells.length!==8)throw Error('Review row must have 8 columns: '+line.slice(0,80));
 const [idText,name,type,originalBranch,suggestedBranch,grade,verdict,sources]=cells;
 const id=Number(idText),person=people.find(p=>p.id===id);
 if(!ids.has(id)||records.some(r=>r.id===id))throw Error('Unknown or duplicate ID '+id);
 if(person.type!==type)throw Error('DNA type mismatch '+id);
 if(!/^(?:A|B|C|D|A\/B|A\/C|B\/C)$/.test(grade))throw Error('Invalid grade '+id);
 const urls=[...sources.matchAll(/\]\((https:\/\/[^)]+)\)/g)].map(m=>m[1]);
 if(!urls.length)throw Error('No evidence link '+id);
 for(const u of urls)new URL(u);
 const normalizedOriginal=originalBranch.replace(/\\\*/g,'*').replace(/\s+/g,' ').trim();
 if(normalizedOriginal!==person.branch.replace(/\s+/g,' ').trim())throw Error(`Original branch mismatch ${id}: ${normalizedOriginal} != ${person.branch}`);
 records.push({id,name,type,originalBranch:person.branch,suggestedBranch,grade,verdict,urls});
}
if(records.length!==173)throw Error('Expected 173 reviewed rows; got '+records.length);
const payload={date:'2026-12-06',sourceFile:path.basename(source),sha256:crypto.createHash('sha256').update(raw).digest('hex'),records};
fs.writeFileSync(path.join(root,'data/subclade-review.json'),JSON.stringify(payload,null,2)+'\n','utf8');
console.log(`Imported ${records.length} review rows; SHA-256 ${payload.sha256}`);
