import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {applyReview,cleanSuggestedBranch} from '../review-policy.js';
const people=JSON.parse(fs.readFileSync(new URL('../data/people.json',import.meta.url)));
const review=JSON.parse(fs.readFileSync(new URL('../data/subclade-review.json',import.meta.url)));
const byId=new Map(review.records.map(r=>[r.id,r]));
const reviewed=people.map(p=>applyReview(p,byId.get(p.id)));
const get=id=>reviewed.find(p=>p.id===id);

test('all 175 feedback rows map to one original record and preserve provenance',()=>{
 assert.equal(review.records.length,175);
 assert.equal(byId.size,175);
 for(const r of review.records){
  const p=get(r.id);
  assert.equal(p.originalBranch,r.originalBranch);
  assert.equal(p.reviewGrade,r.grade);
  assert.ok(r.urls.every(u=>p.urls.includes(u)));
 }
});

test('confirmed branches replace old claims while candidates do not become tree nodes',()=>{
 assert.equal(get(3).branch,'G-P287');
 assert.equal(get(22).branch,'I-Y47396');
 assert.equal(get(225).group,'R1b');
 assert.equal(get(225).branch,'R-DF98');
 assert.equal(get(184).branch,'T2a1a*');
 assert.equal(get(2).branch,'G-L166');
 assert.equal(get(2).candidateBranch,'G-L91');
 assert.equal(get(99).branch,'R-ARP10');
 assert.equal(get(99).reviewGrade,'A');
 assert.equal(get(120).unpublished,true);
 assert.equal(get(153).branch,'H');
 assert.equal(get(153).reviewGrade,'A');
 assert.equal(get(249).branch,'H1af2');
 assert.equal(get(249).candidateBranch,'H1af2a');
 assert.equal(get(259).branch,'H1af2');
 assert.equal(get(123).candidateBranch,'E-Y161794');
 assert.equal(get(125).unpublished,true);
 assert.equal(get(47).branch,get(47).group);
 assert.equal(get(47).candidateBranch,'I-CTS10228');
 assert.equal(get(245).branch,'R-FT28743');
 assert.equal(cleanSuggestedBranch('не установлено; Q1b1a — гипотеза'),null);
});

test('D cases and owner-withheld records stay excluded except explicitly restored Einstein',()=>{
 const bundle=fs.readFileSync(new URL('../data.js',import.meta.url),'utf8');
 for(const id of [24,125,126,236,239,240,241])assert.doesNotMatch(bundle,new RegExp('"id":'+id+'[,}]'));
 const records=JSON.parse(bundle.split('window.HAPLO_RECORDS=')[1].trim().replace(/;$/,''));
 const einstein=records.find(p=>p.id===120);
 assert.equal(einstein.reviewGrade,'D');assert.equal(einstein.excludeFromKin,true);assert.equal(einstein.candidateBranch,'E-Z830');assert.match(einstein.contextRu,/не подтверждена/);
 assert.match(fs.readFileSync(new URL('../person/120/index.html',import.meta.url),'utf8'),/не подтверждено/);
});

test('2026 recheck retains all 145 reviewed IDs and source provenance',()=>{
 assert.equal(review.recheck.records,145);
 assert.match(review.recheck.sha256,/^[a-f0-9]{64}$/);
 assert.ok(byId.get(99).urls.includes('https://doi.org/10.1016/j.isci.2026.116365'));
 assert.ok(byId.get(153).urls.includes('https://pubmed.ncbi.nlm.nih.gov/16687224/'));
});
