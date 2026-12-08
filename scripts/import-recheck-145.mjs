import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const source=process.argv[2];
if(!source)throw Error('Usage: node scripts/import-recheck-145.mjs <pasted-text.txt>');
const raw=fs.readFileSync(source,'utf8');
const target='data/subclade-review.json';
const review=JSON.parse(fs.readFileSync(target,'utf8'));
const people=new Map(JSON.parse(fs.readFileSync('data/people.json','utf8')).map(row=>[row.id,row]));
const byId=new Map(review.records.map(row=>[row.id,row]));
const parsed=[];
for(const line of raw.split(/\r?\n/)){
 if(!/^\d+\t/.test(line))continue;
 const cells=line.split('\t');
 if(cells.length!==9)throw Error(`Expected 9 TSV columns, got ${cells.length}: ${line.slice(0,90)}`);
 const [idText,name,type,input,suggested,grade,stage,verdict,sourceNote]=cells;
 const id=Number(idText),person=people.get(id),previous=byId.get(id);
 if(!person||!previous||person.type!==type)throw Error(`Unknown ID or DNA type mismatch: ${id}`);
 if(parsed.some(row=>row.id===id))throw Error(`Duplicate ID: ${id}`);
 if(!/^(A|B|C|D|A\/B|A\/C|B\/C)$/.test(grade))throw Error(`Invalid grade for ${id}: ${grade}`);
 if(!suggested||!verdict)throw Error(`Missing finding for ${id}`);
 parsed.push({id,name,type,input,suggested,grade,stage,verdict,sourceNote,person,previous});
}
if(parsed.length!==145)throw Error(`Expected 145 rows, got ${parsed.length}`);
const counts=Object.fromEntries([...new Set(parsed.map(row=>row.grade))].map(grade=>[grade,parsed.filter(row=>row.grade===grade).length]));
const expected={A:2,'A/B':2,'A/C':3,B:2,'B/C':26,C:102,D:8};
if(JSON.stringify(Object.entries(counts).sort())!==JSON.stringify(Object.entries(expected).sort()))throw Error(`Unexpected grade distribution: ${JSON.stringify(counts)}`);
const oldScope=review.records.filter(row=>['C','B/C','A/C','A/B','D'].includes(row.grade));
const newScope=new Set(parsed.map(row=>row.id));
const missing=oldScope.filter(row=>!newScope.has(row.id));
const extras=parsed.filter(row=>!oldScope.some(old=>old.id===row.id));
if(missing.length||extras.length)throw Error(`Scope mismatch; missing ${missing.map(x=>x.id)}, extras ${extras.map(x=>x.id)}`);
const additions=new Map([
 [99,['https://doi.org/10.1016/j.isci.2026.116365']],
 [153,['https://pubmed.ncbi.nlm.nih.gov/16687224/']]
]);
for(const row of parsed){
 const old=row.previous;
 byId.set(row.id,{...old,name:row.name,suggestedBranch:row.suggested,grade:row.grade,verdict:row.verdict,
  urls:[...new Set([...additions.get(row.id)||[],...old.urls])],
  recheck:{date:'2026-12-07',inputCandidate:row.input,stage:row.stage,sourceNote:row.sourceNote}});
}
review.records=review.records.map(row=>byId.get(row.id));
review.recheck={date:'2026-12-07',sourceFile:path.basename(source),sha256:crypto.createHash('sha256').update(raw).digest('hex'),records:parsed.length,sourceLinks:'Pasted TSV contains source labels only; previous URLs retained, independently verified DOI added for ID 99.'};
if(process.argv.includes('--dry-run')){console.log('Dry run:',parsed.length,counts);console.log('Changed grades:',parsed.filter(row=>row.grade!==row.previous.grade).map(row=>`${row.id}:${row.previous.grade}→${row.grade}`).join(', '));process.exit(0)}
fs.writeFileSync(target,JSON.stringify(review,null,2)+'\n');
console.log('Imported',parsed.length,'rechecks; grades:',counts);
