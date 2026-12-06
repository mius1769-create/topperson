import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const people=JSON.parse(fs.readFileSync(new URL('../data/people.json',import.meta.url)));
const context={window:{HAPLO_RECORDS:people}};
vm.runInNewContext(fs.readFileSync(new URL('../display-records.js',import.meta.url),'utf8'),context);
const shown=context.window.HAPLO_DISPLAY_RECORDS;

test('duplicate source rows render one card per person and DNA type',()=>{
 for(const [keep,hide] of [[175,260],[156,257],[252,157],[210,246],[210,105],[215,113],[40,228],[41,229],[47,232],[153,256],[164,258]]){
  assert.ok(shown.some(p=>p.id===keep));
  assert.ok(!shown.some(p=>p.id===hide));
 }
 assert.ok(shown.some(p=>p.id===6)&&shown.some(p=>p.id===7),'distinct Richard Stocktons remain');
 assert.ok(shown.some(p=>p.id===107)&&shown.some(p=>p.id===175),'Y and mtDNA remain separate');
});

test('tree node labels contain only clade nomenclature',()=>{
 const strict=context.window.HAPLO_STRICT_BRANCH;
 assert.equal(strict('J (глубина не указана в сообщении)','J'),'J');
 assert.equal(strict('E-V13 predicted','E'),'E-V13');
 for(const p of shown)assert.doesNotMatch(strict(p.branch,p.group),/[()?;]/);
});
