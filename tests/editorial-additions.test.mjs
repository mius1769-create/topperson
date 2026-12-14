import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {paths} from '../tree-paths.js';
import {places} from '../map-places.js';
const c=vm.createContext({window:{}});
for(const f of ['data.js','display-records.js','translations.js']) vm.runInContext(fs.readFileSync(new URL('../'+f,import.meta.url),'utf8'),c);
const rows=new Map(c.window.HAPLO_DISPLAY_RECORDS.map(r=>[r.id,r]));
test('December editorial additions are bilingual, sourced, mapped, and have generated profiles',()=>{
 for(let id=662;id<=670;id++){
  const p=rows.get(id);
  assert.ok(p&&p.urls.length&&p.biography.ru.length===2&&p.biography.en.length===2, String(id));
  assert.ok(c.window.HAPLO_TRANSLATIONS.ru[id].name);
  assert.ok(places.some(x=>x.id===id));
  const html=fs.readFileSync(new URL('../person/'+id+'/index.html',import.meta.url),'utf8');
  assert.match(html, /Источники генетических данных/);
  assert.doesNotMatch(html,/старые отч[её]ты Генопоиска/i);
 }
});
test('tentative attribution never becomes an authoritative terminal branch',()=>{
 for(const [id,branch,candidate] of [[666,'N','N1b1'],[667,'H','H3s'],[668,'J-M172','J-FT18074'],[669,'G2a','G-L1266'],[670,'G2a','G-PF3296']]){
  const p=rows.get(id);
  assert.equal(p.branch,branch);
  assert.equal(p.candidateBranch,candidate);
  assert.ok(!paths[id]||!paths[id].includes(candidate));
 }
 assert.equal(rows.get(663).branch,'G-P303');
 assert.equal(rows.get(664).branch,'G-P303');
});
