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
test('Editorial batch final-48: 48 released bilingual profiles match reviewed text and source across both catalog views',()=>{
 for(const id of ["470","598","605","631","636","642","322","325","342","349","353","361","362","363","365","366","367","369","383","385","390","392","393","396","404","405","407","412","416","421","424","428","437","438","440","444","450","451","454","455","456","652","654","655","656","657","658","659"]){
  const row=rows.get(id),old=legacy.get(id),e=expected[id];
  assert.ok(row?.biography&&old&&e,String(id));
  assert.equal(e.ru.length,id==='658'?2:5,id);assert.equal(e.en.length,id==='658'?2:5,id);
  for(const key of ['ru','en','source'])assert.equal(JSON.stringify(row.biography[key]),JSON.stringify(e[key]),id+' '+key);
  assert.deepEqual(stories[id],e.ru,id);assert.deepEqual(old.b,e.ru,id);assert.deepEqual(old.eb,e.en,id);assert.equal(old.bioUrl,e.source,id);
  assert.ok(fs.existsSync(new URL('../person/'+id+'/index.html',import.meta.url)),id);
 }
});

test('Four corrected biographical dates agree across the public catalogue and legacy view',()=>{
 for(const [id,year] of Object.entries({598:'1882–1972',631:'1944–',636:'1934–2026',642:'1948–'})){
  assert.equal(legacy.get(id).y,year,id);assert.equal(JSON.parse(read('data/people.json')).find(p=>String(p.id)===id).years,year,id);
 }
});
