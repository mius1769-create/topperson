import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('subclade labels preserve candidates without changing authoritative tree anchors',()=>{
 const ctx=vm.createContext({window:{}});for(const f of ['data.js','display-records.js'])vm.runInContext(read(f),ctx);
 const w=ctx.window,person=w.HAPLO_DISPLAY_RECORDS.find(p=>p.id===10);
 assert.equal(person.branch,'G');assert.equal(person.reviewGrade,'C');assert.match(w.HAPLO_REVIEW_STATUS(person.reviewGrade,'ru'),/требуется проверка/);assert.equal(w.HAPLO_SUBCLADE_LABEL(person),'G-Z6748');
 assert.equal(w.HAPLO_SUBCLADE_LABEL({group:'G',branch:'G',candidateBranch:'G-M201'}) ,'G-M201');
 assert.equal(w.HAPLO_SUBCLADE_LABEL({group:'R1a',branch:'R1a',candidateBranch:'R-M420'}) ,'R-M420');
 assert.equal(w.HAPLO_SUBCLADE_LABEL({group:'H',branch:'H',candidateBranch:'H1af2'}),'H1af2');
 assert.match(read('person/10/index.html'),/Субклад<\/small><strong>G-Z6748/);
 for(const p of w.HAPLO_DISPLAY_RECORDS)assert.notEqual(w.HAPLO_SUBCLADE_LABEL(p),'Субклад не установлен',p.name);
 assert.equal(w.HAPLO_SUBCLADE_LABEL(w.HAPLO_DISPLAY_RECORDS.find(p=>p.id===13)),'G-P15');
 assert.equal(w.HAPLO_SUBCLADE_LABEL(w.HAPLO_DISPLAY_RECORDS.find(p=>p.id===14)),'G-FGC46568');
});
test('root audit distinguishes T-M70 from T-M184 and retains cautious H anchors',()=>{
 const ctx=vm.createContext({window:{}});for(const f of ['data.js','display-records.js'])vm.runInContext(read(f),ctx);
 const w=ctx.window,get=id=>w.HAPLO_DISPLAY_RECORDS.find(p=>p.id===id);
 assert.equal(w.HAPLO_SUBCLADE_LABEL(get(209)),'T-M70');
 assert.match(get(209).reviewVerdict,/дочерняя ветвь T-M184/);
 assert.equal(get(132).branch,'H');assert.match(get(132).reviewVerdict,/A6953G/);
 assert.match(get(255).urls.join(' '),/10\.18483\/ijSci\.2335/);
 assert.equal(get(589).reviewGrade,'C');
});
