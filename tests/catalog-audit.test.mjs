import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {evidence} from '../evidence.js';
import {paths} from '../tree-paths.js';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const c={window:{}};for(const f of ['data.js','translations.js','display-records.js'])vm.runInNewContext(read(f),c);
const w=c.window,rows=w.HAPLO_DISPLAY_RECORDS,get=id=>rows.find(p=>p.id===id),proof=id=>evidence(get(id),{...get(id),...w.HAPLO_TRANSLATIONS.ru[id]});
test('distinct Stocktons are retained and Rahmah duplicate is merged',()=>{
 assert.ok(get(6)&&get(7));assert.notEqual(w.HAPLO_TRANSLATIONS.ru[6].name,w.HAPLO_TRANSLATIONS.ru[7].name);
 assert.ok(get(423)&&!get(603));assert.match(get(423).contextRu,/E-A1831/);assert.equal(rows.length,679);
 assert.equal(rows.filter(p=>p.type==='Y').length,490);
});
test('canonical markers and evidence distinguish direct samples, lineage and disputed attribution',()=>{
 for(const [id,branch] of [[2,'G-L91'],[5,'G-P303'],[64,'J-FGC4465'],[103,'Q-L275'],[124,'E-M81']])assert.equal(w.HAPLO_SUBCLADE_LABEL(get(id)),branch);
 assert.equal(paths[2].at(-1),'G-L91');assert.equal(proof(2).method,'remains');assert.equal(proof(2).level,'reviewed');
 for(const id of [120,152,448,647]){assert.equal(proof(id).level,'uncertain');assert.ok(get(id).excludeFromKin);}
 assert.equal(proof(25).method,'remains');assert.equal(proof(316).method,'paternal');
 assert.match(read('person/25/index.html'),/1572 и 1770/);
 assert.match(read('person/184/index.html'),/дочерняя ветвь/);
 assert.match(read('classic.html'),/мтДНК · T2a1a\*/);
});

test('Stalin refined paternal-line attribution uses the equivalent SNP block',()=>{
 const p=get(4);
 assert.equal(p.branch,'G-Y346578');
 assert.equal(p.treeUrl,'https://www.yfull.com/tree/G-Y346578/');
 assert.equal(proof(4).method,'paternal');
 assert.equal(paths[4].at(-1),'G-FTC6004');
 const kin=JSON.parse(read('data/kin-paths.json')).records['4'];
 assert.equal(kin.reportedBranch,p.branch);
 assert.equal(kin.matchedBranch,'G-FTC6004');
 assert.equal(kin.path.at(-1).snp,'FTC6004');
 assert.match(read('person/4/index.html'),/G-Y346578/);
 assert.match(p.contextRu,/не анализ ДНК самого Сталина/);
});

test('Maria Laskarina maternal reconstruction resolves to U3b3c1 without overwriting PIAST11',()=>{
 for(let id=508;id<=533;id++){
  const p=get(id);
  if(id===522){assert.equal(p.branch,'B4b1a3a');assert.equal(p.sample,'PIAST11');assert.equal(proof(id).method,'remains');assert.equal(p.excludeFromKin,true);continue;}
  assert.equal(p.group,'U');
  assert.equal(p.branch,'U3b3c1');
  assert.equal(p.reviewGrade,'C');
  assert.equal(paths[id].at(-1),'U3b3c1');
  assert.match(p.contextRu,/PIAST11/);
 }
 assert.equal(get(681).sample,'BPDOM01');
 assert.equal(proof(681).method,'remains');
 assert.equal(paths[681].at(-1),'U3b3c1');
 assert.match(read('person/508/index.html'),/U3b3c1/);
});

test('four named royal matrilines are present as disputed reconstructions, not direct tests',()=>{
 for(const id of [682,683,684,685]){
  const p=get(id);
  assert.equal(p.branch,'U3b3c1');assert.equal(p.reviewGrade,'C');
  assert.equal(proof(id).method,'line');assert.equal(paths[id].at(-1),'U3b3c1');
 }
});
