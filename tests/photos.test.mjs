import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const photos=JSON.parse(fs.readFileSync(path.join(root,'data/photos.json'),'utf8'));
test('all bundled portraits exist and have safe local paths',()=>{
 assert.ok(Object.keys(photos.local).length>=60);
 for(const [id,file] of Object.entries(photos.local)){
  assert.match(file,/^assets\/[a-z0-9-]+\.(jpg|png|webp)$/i,`photo ${id}`);
  assert.ok(fs.statSync(path.join(root,file)).size>1000,`photo ${id}`);
 }
 for(const [id,p] of Object.entries(photos.commons)){
  assert.ok(p.credit&&p.license,`license ${id}`);
  if(p.local)assert.ok(fs.existsSync(path.join(root,p.local)),`bundled Wikimedia image ${id}`);
 }
});
