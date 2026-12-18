import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const photos=JSON.parse(fs.readFileSync(path.join(root,'data/photos.json'),'utf8'));
test('all 37 generated reconstructions map to their catalog IDs and disclose their nature',()=>{
 const ids=fs.readdirSync(path.join(root,'top')).filter(name=>/^\d+\.webp$/.test(name)).map(name=>name.slice(0,-5));
 assert.equal(ids.length,37);
 const source=[...JSON.parse(fs.readFileSync(path.join(root,'data/people.json'),'utf8')),...JSON.parse(fs.readFileSync(path.join(root,'data/ftdnastat-notables.json'),'utf8')).records.map(entry=>entry.person)];
 for(const id of ids){
  assert.ok(source.some(person=>String(person.id)===id),`missing person ${id}`);
  if(['464','465','466','467','468'].includes(id)){assert.ok(!photos.local[id]);continue;}
  assert.equal(photos.local[id],`top/${id}.webp`);
  assert.match(photos.manual[id]?.noteRu||'',/Художественная реконструкция/);
  assert.match(photos.manual[id]?.note||'',/Artistic reconstruction/);
 }
});
test('all bundled portraits exist and have safe local paths',()=>{
 assert.ok(Object.keys(photos.local).length>=60);
 for(const [id,file] of Object.entries(photos.local)){
  assert.match(file,/^(?:assets\/[a-z0-9-]+\.(?:jpg|png|webp)|top\/\d+\.webp)$/i,`photo ${id}`);
  assert.ok(fs.statSync(path.join(root,file)).size>1000,`photo ${id}`);
 }
 for(const [id,p] of Object.entries(photos.commons)){
  assert.ok(p.credit&&p.license,`license ${id}`);
  if(p.local)assert.ok(fs.existsSync(path.join(root,p.local)),`bundled Wikimedia image ${id}`);
 }
});

test('new Wikimedia portraits retain attribution, license and existing local assets',()=>{
 const additions=Object.entries(photos.commons).filter(([,p])=>/^assets\/commons-new-\d+\.jpg$/.test(p.local||''));
 assert.ok(additions.length>=68);
 for(const [id,p] of additions){assert.ok(p.artist&&p.attribution&&p.attributionEn&&p.credit&&p.license,`attribution ${id}`);assert.ok(fs.statSync(path.join(root,p.local)).size>1000);if(p.license.startsWith('CC BY')||p.license==='OGL 3')assert.ok(p.licenseUrl,`license URL ${id}`);}
 assert.equal(photos.commons[165].local,photos.commons[70].local);
 assert.equal(photos.commons[169].local,photos.commons[104].local);
});

test('owner-supplied images distinguish memorials, attributed portraits and reconstructions',()=>{
 for(const id of [11,253,263,297,298]){assert.equal(photos.local[id],`assets/manual-${id}.webp`);assert.ok(photos.manual[id].noteRu&&photos.manual[id].note);assert.ok(photos.manual[id].publicationAuthorized);}
 assert.match(photos.manual[11].noteRu,/не портрет/);assert.match(photos.manual[297].noteRu,/не подтверждена/);assert.match(photos.manual[298].noteRu,/реконструкция/);assert.ok(!photos.local[280]&&!photos.commons[280]);
});

test('Tironov has a labelled artistic reconstruction on his own profile',()=>{
 const person=JSON.parse(fs.readFileSync(path.join(root,'data/people.json'),'utf8')).find(p=>p.id===542);
 assert.equal(person.name,'Danilo Tironov');
 assert.equal(photos.local[542],'assets/tironov-542.webp');
 assert.match(photos.manual[542].noteRu,/Художественная реконструкция/);
 assert.match(photos.manual[542].note,/Artistic reconstruction/);
});
