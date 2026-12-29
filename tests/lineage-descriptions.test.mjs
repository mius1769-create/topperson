import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {groupSummary,branchSummary} from '../scripts/branch-summary.mjs';
import {distributionHTML} from '../distribution.js';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const descriptions=JSON.parse(read('data/lineage-descriptions.json'));
const data=JSON.parse(read('data/distributions.json'));
const ctx={window:{}};
for(const name of ['data.js','display-records.js'])vm.runInNewContext(read(name),ctx);
const people=ctx.window.HAPLO_DISPLAY_RECORDS;
const stats=key=>key?distributionHTML(data.nodes[key]):'<p>Пока нет подробной информации</p>';
test('lineage editorial pilot covers exactly ten public people with sourced text and preserved statistics',()=>{
 assert.equal(new Set(descriptions.pilotIds).size,10);
 for(const id of descriptions.pilotIds){
  const p=people.find(p=>p.id===id);assert.ok(p,'missing public ID '+id);
  const g=descriptions.groups[p.type+':'+p.group];
  assert.ok(g&&g.text.length>100&&g.sources.length);
  const group=groupSummary(p.type,p.group,p);
  assert.ok(group.includes(g.text));
  assert.doesNotMatch(group,/href="https:\/\/(?:www\.)?yfull\.com|href="https:\/\/ftdnastat\.github\.io/i);
  assert.doesNotMatch(group,/Гаплогруппа — большая ветвь/);
  const gkey=data.groups[p.type+':'+p.group],bkey=data.branches[p.type+':'+p.branch];
  if(p.branch===p.group||bkey===gkey)assert.ok(group.includes(stats(gkey)));
  const html=read('person/'+id+'/index.html');
  assert.ok(html.includes(g.text),'group text '+id);
  for(const s of g.sources)assert.equal(new URL(s.url).protocol,'https:');
  if(p.branch!==p.group){
   const b=descriptions.branches[p.type+':'+p.branch];
   assert.ok(b&&b.text.length>100&&b.sources.length);
   const branch=branchSummary(p);
   assert.ok(branch.includes(b.text));
   assert.doesNotMatch(branch,/href="https:\/\/(?:www\.)?yfull\.com|href="https:\/\/ftdnastat\.github\.io/i);assert.ok(branch.includes(stats(bkey===gkey?null:bkey)));
   assert.doesNotMatch(branch,/Субклад — более конкретная ветвь/);
   assert.ok(html.includes(b.text),'branch text '+id);
   for(const s of b.sources)assert.equal(new URL(s.url).protocol,'https:');
   if(p.branch.endsWith('*'))assert.match(branch,/Звёздочка означает/);
  }
  if(p.reviewGrade==='C')assert.match(group,/требует подтверждения/);
 }
});
test('profiles outside pilot and group listing retain previous descriptions',()=>{
 const p=people.find(p=>p.id===25);
 assert.ok(p&&!descriptions.pilotIds.includes(p.id));
 assert.match(groupSummary(p.type,p.group,p),/Гаплогруппа — большая ветвь/);
 assert.match(branchSummary(p),/Субклад — более конкретная ветвь/);
 assert.match(groupSummary('Y','J1'),/Гаплогруппа — большая ветвь/);
});
