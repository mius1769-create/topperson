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
test('published profiles use every available matching lineage description',()=>{
 for(const p of people){
  const g=descriptions.groups[p.type+':'+p.group],b=descriptions.branches[p.type+':'+p.branch];
  if(g)assert.ok(groupSummary(p.type,p.group,p).includes(g.text),'group '+p.id);
  if(b&&p.branch!==p.group)assert.ok(branchSummary(p).includes(b.text),'branch '+p.id);
 }
 for(const [id,note] of Object.entries(descriptions.notes)){
  const p=people.find(p=>String(p.id)===id);
  assert.equal(p.type+':'+p.branch,note.key);
  const html=read('person/'+id+'/index.html');
  for(const entry of [descriptions.groups[p.type+':'+p.group],descriptions.branches[note.key]]){
   assert.ok(entry.text.length>100&&html.includes(entry.text),'missing lineage '+id);
   assert.ok(entry.sources.length&&entry.sources.every(s=>new URL(s.url).protocol==='https:'));
  }
  assert.ok(html.includes(note.text),'missing person note '+id);
  assert.ok(!branchSummary({...p,id:-1}).includes(note.text));
 }
 assert.match(groupSummary('Y','J1'),/Гаплогруппа — большая ветвь/);
 assert.match(branchSummary({type:'Y',branch:'unknown'}),/Субклад — более конкретная ветвь/);
});

test('all current and future published profiles contain sourced lineage panels',()=>{
 for(const p of people){
  const html=read('person/'+p.id+'/index.html');
  assert.doesNotMatch(html,/Гаплогруппа — большая ветвь|Субклад — более конкретная ветвь/);
  const panels=[groupSummary(p.type,p.group,p)];
  if(p.branch!==p.group)panels.push(branchSummary(p));
  for(const panel of panels){
   assert.match(panel,/Источники:/);
   assert.doesNotMatch(panel,/undefined|NaN/);
   // The site skin remaps the three chart colours after panel generation.
   const themed=panel.replaceAll('#126854','#303a57').replaceAll('#3da995','#db5932').replaceAll('#c2d4d1','#b9b5ad');
   assert.ok(html.includes(themed),'lineage missing on page '+p.id);
  }
 }
 const synthetic={id:999999,type:'Y',group:'R1b',branch:'R-UNLISTED'};
 assert.match(branchSummary(synthetic),/R-UNLISTED/);
 assert.doesNotMatch(branchSummary(synthetic),/R-M269|R-BY54766/);
});

test('editorial history stays on the correct side of the tree',()=>{
 for(const p of people){
  const g=descriptions.groups[p.type+':'+p.group];
  assert.ok(g?.text.length>100&&g.sources.length,'group '+p.type+':'+p.group);
 }
 for(const [key,h] of Object.entries(descriptions.history)){
  assert.ok(h.text.length>70&&h.sources.length,key);
  for(const s of h.sources)assert.equal(new URL(s.url).protocol,'https:');
 }
 const p={id:999999,type:'Y',group:'R1b',branch:'R-UNKNOWN'};
 const missing=branchSummary(p);
 assert.ok(!missing.includes(descriptions.history['Y:R-M269'].text));
 const actual=people.find(p=>p.branch==='R-M269');
 assert.ok(branchSummary(actual).includes(descriptions.history['Y:R-M269'].text));
 assert.ok(!branchSummary(actual).includes(descriptions.history['Y:R-U106'].text));
});

test('Broad assignments retain the published marker explanation',()=>{
 for(const id of [15,16,21,23,35,37,39,40,41,42,43,70,72,80,81,83,84,85,86,87,88,92,100,101,230,231,233,234,574,589,630,649,656,671,672,673,674,675,676,677,678]){
 const p=people.find(x=>Number(x.id)===id);
 const marker=ctx.window.HAPLO_SUBCLADE_LABEL(p,'ru');
 const entry=descriptions.branches[p.type+':'+marker];
 assert.ok(entry&&read('person/'+id+'/index.html').includes(entry.text),'missing marker history '+id+' '+marker);
 }
});

test('January exact-node descriptions cover actual matching pages and retain sample statistics',()=>{
 const keys=["MT:J1c2c3","Y:I-BY70495","MT:K2a2a","Y:G-P303","Y:I-FTA24986","Y:E-M81","MT:J1c","MT:K1a1b1a","MT:R30b","Y:E-M35","MT:H1af2","MT:H1b","Y:E-V13","Y:R-YP569","Y:R-CTS11962","Y:I-S63","Y:R-M269","Y:G-P15","MT:H3","MT:K1a9","Y:R-DF98","MT:U5b2c1","MT:U2","Y:I-L596","Y:N-Z1936","Y:R-L1029","Y:I-PH908","Y:J-FTC22925","Y:N-VL11","Y:E-Y30588","Y:R-Z4471","Y:G-M201","Y:I-Y47396","Y:I-FT396000","Y:I-FT412956","Y:I-A9877","Y:I-BY189611","Y:I-Y32632","Y:I-BY27818","Y:I-FTA17261","Y:J-BY161126","Y:J-FT381313","Y:R-FTB35148","Y:R-YP326","Y:R-BY172059","Y:R-FT148920","Y:E-BY36878","MT:A2"];
 const matching=people.filter(p=>keys.includes(p.type+':'+p.branch)&&p.branch!==p.group);
 assert.ok(matching.length>=100,'coverage '+matching.length);
 for(const p of matching){
  const key=p.type+':'+p.branch, entry=descriptions.branches[key];
  assert.ok(entry?.includeStats&&entry.sources.length>=2,key);
  assert.ok(data.nodes[data.branches[key]]?.rows?.length,key);
  assert.ok(read('person/'+p.id+'/index.html').includes(entry.text),'missing exact-node prose '+p.id);
 }
});

test('January edited biographies appear on the generated person pages',()=>{
 const bios=JSON.parse(read('data/biographies.json'));
 const ids=["17","29","30","49","73","106","144","161","178","179","328","529","599"];
 const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 for(const id of ids){
  const html=read('person/'+id+'/index.html');
  assert.ok(bios[id].ru.length===2&&bios[id].en.length===2,'paragraphs '+id);
  for(const p of bios[id].ru)assert.ok(html.includes(escape(p)),'biography '+id);
 }
});

test('Additional reviewed biographies get matching exact-node descriptions',()=>{
 const keys=["MT:H2a2a1f","MT:H4a","MT:H2a1","MT:I2","MT:K1f","MT:K1b2b","MT:L0d","MT:L3f1","MT:T2f1a1","Y:T-FT78438","Y:E-M78","MT:U5b1","Y:R-Y4135","Y:E-V22","Y:E-Y260948","Y:E-BY56509","Y:E-Y145455","Y:E-L791","Y:I-F2044","Y:I-FT1754","Y:I-FGC57472","Y:I-FGC72882","Y:I-Y113353","Y:I-BY114902","Y:I-Z166","Y:I-FTA44407","Y:I-A1843","Y:N-FT403557","Y:R-DC782","Y:R-FTB15831","Y:R-BY133097","Y:R-FTC36275","Y:R-BY60318","Y:R-GJM7","Y:R-BY16583","Y:R-S11625","Y:R-JN82","Y:I-FT276480","Y:R-BY56066","Y:R-FTE96153","Y:D-CTS4093","Y:Q-FT284461","Y:Q-M3","Y:I-S2524","Y:I-FT334733","Y:R-FGC53179","Y:R-FTA18300","Y:R-U152","Y:I-FT18647","Y:R-YP4451"];
 const ids=["145","148","151","155","164","167","175","177","203","210","247","301","553","577","599","612","620","624","638","266","267","268","269","270","271","274","276","278","281","283","288","289","291","293","294","295","296","297","314","319","321","323","328","332","347","351","387","394","397","399"];
 for(const id of ids){
  const p=people.find(p=>String(p.id)===id);
  assert.ok(p&&keys.includes(p.type+':'+p.branch),'profile '+id);
  const entry=descriptions.branches[p.type+':'+p.branch];
  assert.ok(entry?.includeStats&&entry.sources.length>=2,id);
  assert.ok(read('person/'+id+'/index.html').includes(entry.text),'missing lineage '+id);
 }
});


test('January funded batch biographies and exact-node descriptions render',()=>{
 const bios=JSON.parse(read('data/biographies.json'));
 const ids=["76","85","88","91","111","123","156","168","170","171","196","199","202","205","206","209","214","215","216"];
 const keys=["Y:J-Z631","MT:J2","MT:T2b2","MT:W6","Y:T-M70"];
 const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 for(const id of ids){
  const html=read('person/'+id+'/index.html');
  assert.ok(bios[id].ru.length===2&&bios[id].en.length===2,id);
  for(const p of bios[id].ru)assert.ok(html.includes(escape(p)),'biography '+id);
  const p=people.find(p=>String(p.id)===id),key=p.type+':'+p.branch;
  if(keys.includes(key)) assert.ok(html.includes(descriptions.branches[key].text),'lineage '+id);
 }
});


test('Second January funded batch biographies and exact-node descriptions render',()=>{
 const bios=JSON.parse(read('data/biographies.json'));
 const ids=["104","159","244","252","273","277","285","290"];
 const keys=["MT:J1c2c","Y:I-Y31088","Y:N-FT145276","Y:R-FTE202","Y:R-S8075","Y:E-Z17107","Y:E-Y161794"];
 const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 for(const id of ids){
  const html=read('person/'+id+'/index.html');
  assert.ok(bios[id].ru.length===2&&bios[id].en.length===2,id);
  for(const p of bios[id].ru)assert.ok(html.includes(escape(p)),'biography '+id);
 }
 for(const p of people.filter(p=>keys.includes(p.type+':'+p.branch)))assert.ok(read('person/'+p.id+'/index.html').includes(escape(descriptions.branches[p.type+':'+p.branch].text)),'lineage '+p.id);
});


test('Third January batch has five sourced paragraphs and three rendered exact lineage descriptions',()=>{
 const bios=JSON.parse(read('data/biographies.json'));
 const ids=["78","80","166","182","220","224","225","230","231","242","243","463"];
 const keys=["MT:K1a3a","Y:G-S19451","Y:R-L2"];
 const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 for(const id of ids){
  const html=read('person/'+id+'/index.html');
  assert.ok(bios[id].ru.length===5&&bios[id].en.length===5,id);
  for(const p of bios[id].ru)assert.ok(html.includes(escape(p)),'biography '+id);
 }
 for(const key of keys){
  const entry=descriptions.branches[key];
  const persons=people.filter(p=>p.type+':'+p.branch===key);
  assert.ok(entry&&entry.sources.length&&persons.length,key);
  for(const p of persons)assert.ok(read('person/'+p.id+'/index.html').includes(escape(entry.text)),key+' '+p.id);
 }
});


test('Batch of 50 first accepted tranche: nine expanded biographies appear on pages',()=>{
 const bios=JSON.parse(read('data/biographies.json'));
 const ids=["98","162","169","211","221","235","544","582","588"];
 const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 for(const id of ids){
  const html=read('person/'+id+'/index.html');
  assert.ok(bios[id].ru.length===5&&bios[id].en.length===5,id);
  for(const p of bios[id].ru)assert.ok(html.includes(escape(p)),'biography '+id);
 }
});


test('Batch of 50 second accepted tranche: eight five-paragraph biographies and exact branches render',()=>{
 const bios=JSON.parse(read('data/biographies.json'));
 const ids=["219","245","462","547","550","578","586","587"];
 const keys=["Y:E-BY165837","Y:R-FT28743","Y:R-Z280","Y:N-Y24022","Y:C-F8951"];
 const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 for(const id of ids){
  const html=read('person/'+id+'/index.html');
  assert.ok(bios[id].ru.length===5&&bios[id].en.length===5,id);
  assert.equal(new URL(bios[id].source).protocol,'https:');
  for(const p of bios[id].ru)assert.ok(html.includes(escape(p)),'biography '+id);
  const p=people.find(p=>String(p.id)===id),key=p.type+':'+p.branch;
  if(keys.includes(key))assert.ok(html.includes(escape(descriptions.branches[key].text)),'lineage '+id);
 }
});

test('Batch of 50 third accepted tranche: seven expanded biographies and two exact branches render',()=>{
 const bios=JSON.parse(read('data/biographies.json'));
 const ids=["51","103","163","208","237","546","548"];
 const keys=["Y:A-BY31569","Y:I-Y6340"];
 const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 for(const id of ids){
  const html=read('person/'+id+'/index.html');
  assert.ok(bios[id].ru.length===5&&bios[id].en.length===5,id);
  assert.equal(new URL(bios[id].source).protocol,'https:');
  for(const p of bios[id].ru)assert.ok(html.includes(escape(p)),'biography '+id);
  const p=people.find(p=>String(p.id)===id),key=p.type+':'+p.branch;
  if(keys.includes(key))assert.ok(html.includes(escape(descriptions.branches[key].text)),'lineage '+id);
  if(id==="103")assert.equal(p.years,"b. 1946");
 }
});

test('Batch of 50 fourth accepted tranche: seven manually reviewed biographies render',()=>{
 const bios=JSON.parse(read('data/biographies.json'));
 const ids=["56","64","68","77","110","521","527"];
 const keys=["Y:J-FGC4465","Y:E-COR1","Y:R-FT156714"];
 const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 for(const id of ids){
  const html=read('person/'+id+'/index.html');
  assert.ok(bios[id].ru.length===5&&bios[id].en.length===5,id);
  assert.equal(new URL(bios[id].source).protocol,'https:');
  for(const p of bios[id].ru)assert.ok(html.includes(escape(p)),'biography '+id);
  const p=people.find(p=>String(p.id)===id),key=p.type+':'+p.branch;
  if(keys.includes(key))assert.ok(html.includes(escape(descriptions.branches[key].text)),'lineage '+id);
  if(id==="77")assert.equal(p.years,"c. 1520–1587");
 }
});


test('Batch of 50 final tranche: nineteen expanded bilingual biographies and exact branches render',()=>{
 const bios=JSON.parse(read('data/biographies.json'));
 const ids=["100","108","152","531","4","72","212","249","250","251","302","303","304","305","309","310","311","312","472"];
 const keys=["MT:U5b1a","MT:U5b2b","MT:U5a1d","MT:U5a2d","MT:U5a1","Y:J-L581","MT:H1af2"];
 const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 for(const id of ids){
  const html=read('person/'+id+'/index.html');
  assert.ok(bios[id].ru.length===5&&bios[id].en.length===5,id);
  assert.equal(new URL(bios[id].source).protocol,'https:');
  for(const p of bios[id].ru)assert.ok(html.includes(escape(p)),'biography '+id);
  const p=people.find(p=>String(p.id)===id),key=p.type+':'+p.branch;
  if(keys.includes(key))assert.ok(html.includes(escape(descriptions.branches[key].text)),'lineage '+id);
  if(id==="310")assert.equal(p.years,"5650–5555 BCE");
 }
});
