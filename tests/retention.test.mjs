import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=f=>fs.readFileSync(f,'utf8');
test('Home keeps guide and thematic collections',()=>{
 const home=read('index.html');
 for(const url of ['guide.html','collection/writers/','collection/science/','collection/rulers/']){
 assert.ok(home.includes('href="'+url+'"'));assert.ok(fs.existsSync(url.endsWith('/')?url+'index.html':url))}
});
test('Catalog retains normalized search, fallback and branch handoff',()=>{
 const catalog=read('catalog.js');for(const s of ['normalize(s)','suggestions(raw','cousins.html?type=','#input='])assert.ok(catalog.includes(s),s);
 assert.ok(read('cousins.js').includes("get('input')"));
});
test('All profiles retain metadata, correction form, PNG and matching product',()=>{
 const data=JSON.parse(read('editor-catalog.json'));
 assert.ok(data.length>=672);assert.equal(new Set(data.map(r=>r.id)).size,data.length);
 for(const p of data){
 const h=read('person/'+p.id+'/index.html');
 for(const k of ['id="save-png"','person-feedback','correction.js','connection.css','rel="canonical"',p.type==='Y'?'data-test="ybase"':'data-test="mt"'])assert.ok(h.includes(k),p.id+' '+k)
 }
 for(const [a,b] of [[119,146],[146,119],[3,252],[252,3]])assert.ok(read('person/'+a+'/index.html').includes('href="../'+b+'/"'));
});
