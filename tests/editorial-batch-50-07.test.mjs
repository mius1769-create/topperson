import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const expected=JSON.parse(read('data/biographies.json'));
const stories=JSON.parse(read('data/stories-ru.json'));
const legacy=new Map(JSON.parse(read('lines15/records.js').slice(8,-1)).map(r=>[String(r.i),r]));
const c=vm.createContext({window:{}});
for(const f of ['data.js','display-records.js'])vm.runInContext(read(f),c);
const rows=new Map(c.window.HAPLO_DISPLAY_RECORDS.map(r=>[String(r.id),r]));
test('Editorial batch 50-07: 50 released bilingual profiles match reviewed text and source across both catalog views',()=>{
 for(const id of ["370","371","372","374","375","376","377","378","379","380","381","382","384","386","388","389","391","395","398","400","403","408","409","410","411","413","417","419","420","422","423","425","426","427","429","431","432","433","434","435","436","439","441","443","445","446","447","449","452","457"]){
  const row=rows.get(id),old=legacy.get(id),e=expected[id];
  assert.ok(row?.biography&&old&&e,String(id));
  assert.equal(e.ru.length,5,id);assert.equal(e.en.length,5,id);
  for(const key of ['ru','en','source'])assert.equal(JSON.stringify(row.biography[key]),JSON.stringify(e[key]),id+' '+key);
  assert.deepEqual(stories[id],e.ru,id);assert.deepEqual(old.b,e.ru,id);assert.deepEqual(old.eb,e.en,id);assert.equal(old.bioUrl,e.source,id);
  assert.ok(fs.existsSync(new URL('../person/'+id+'/index.html',import.meta.url)),id);
 }
});
