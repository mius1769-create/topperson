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
test('Editorial batch 50-06: 50 released bilingual profiles match reviewed text and source across both catalog views',()=>{
 for(const id of ["261","262","263","264","265","272","280","282","286","298","299","300","313","315","316","317","318","320","324","326","327","329","330","331","333","334","335","336","337","338","339","340","341","343","344","345","346","348","350","352","354","355","356","357","358","359","360","364","368","373"]){
  const row=rows.get(id),old=legacy.get(id),e=expected[id];
  assert.ok(row?.biography&&old&&e,String(id));
  assert.equal(e.ru.length,5,id);assert.equal(e.en.length,5,id);
  for(const key of ['ru','en','source'])assert.equal(JSON.stringify(row.biography[key]),JSON.stringify(e[key]),id+' '+key);
  assert.deepEqual(stories[id],e.ru,id);assert.deepEqual(old.b,e.ru,id);assert.deepEqual(old.eb,e.en,id);assert.equal(old.bioUrl,e.source,id);
  assert.ok(fs.existsSync(new URL('../person/'+id+'/index.html',import.meta.url)),id);
 }
});
