import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {paths} from '../tree-paths.js';
const d=JSON.parse(fs.readFileSync(new URL('../data/discover-review.json',import.meta.url))).records;
const c={window:{}};for(const f of ['data.js','translations.js','display-records.js'])vm.runInNewContext(fs.readFileSync(new URL('../'+f,import.meta.url),'utf8'),c);
const get=id=>c.window.HAPLO_DISPLAY_RECORDS.find(p=>p.id===Number(id));
test('Discover audit updates exact named branches and retains explicit prediction',()=>{
 assert.equal(Object.keys(d).length,23);
 for(const [id,r] of Object.entries(d)){
  const p=get(id);assert.ok(p);assert.equal(p.source,'FTDNA Discover');assert.ok(p.urls.includes(r.url));assert.equal(p.reviewGrade,r.grade);
  if(r.grade==='P'){assert.equal(p.candidateBranch,r.reportedBranch);assert.notEqual(paths[id].at(-1),r.reportedBranch);assert.ok(p.discoverPredicted);}
  else{assert.equal(p.branch,r.reportedBranch);assert.equal(paths[id].at(-1),r.reportedBranch);assert.equal(p.candidateBranch,null);}
 }
 assert.equal(get(77).group,'R1b');assert.equal(get(82).group,'R1b');assert.equal(get(14).branch,'G-FGC46568');assert.equal(get(249).branch,'H1af2a');
});
