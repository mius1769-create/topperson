import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const expected=JSON.parse(read('data/biographies.json'));
const c=vm.createContext({window:{}});
for(const f of ['data.js','display-records.js'])vm.runInContext(read(f),c);
const rows=new Map(c.window.HAPLO_DISPLAY_RECORDS.map(r=>[r.id,r]));
test('Editorial batch 50-05: all 50 generated biographies match reviewed bilingual text and source',()=>{
 for(const id of [640,643,644,645,646,650,660,661,662,663,664,668,669,670,671,672,673,674,675,676,677,678,679,680,681,682,683,685,686,687,688,689,690,691,692,694,696,697,698,699,700,701,702,704,705,706,707,708,709,651]){
  const row=rows.get(id);
  assert.ok(row?.biography, String(id));
  assert.ok(expected[id].ru.length>=5&&expected[id].ru.length<=7,String(id));
  assert.equal(expected[id].ru.length,expected[id].en.length,String(id));
  for(const key of ['ru','en','source'])assert.equal(JSON.stringify(row.biography[key]),JSON.stringify(expected[id][key]),id+' '+key);
  assert.ok(fs.existsSync(new URL('../person/'+id+'/index.html',import.meta.url)),String(id));
 }
});
