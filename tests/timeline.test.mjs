import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validAge,timelineGroups,scaleFor,ageInfo,lookupSnapshot,historicalYear,historyDate,historicalScale} from '../timeline-core.js';
import {findCatalogKin,snpFromInput} from '../cousins-core.js';
const snapshot=JSON.parse(fs.readFileSync(new URL('../data/kin-tmrca.json',import.meta.url),'utf8'));
test('missing or malformed age never becomes a date; valid estimates preserve their interval',()=>{
 assert.equal(validAge(null),null);
 assert.equal(validAge({mean:0,low:0,high:0}),null);
 assert.deepEqual(validAge({mean:4750,low:4157,high:5429}),{mean:4750,low:4157,high:5429});
 assert.deepEqual(validAge({mean:4800,low:5500,high:4000}),{mean:4800,low:null,high:null});
});
test('timeline groups equal shared nodes, sorts by age, and excludes broad/undated matches',()=>{
 const make=(id,branch,mean,broad=false)=>({match:{person:{id},broad},info:ageInfo(mean?{age:{mean,low:mean-100,high:mean+100}}:null,branch,'https://ftdnastat.github.io/')});
 const groups=timelineGroups([make(1,'R-Z282',4750),make(2,'I-P109',3589),make(3,'R-Z282',4750),make(4,'R',20000,true),make(5,'X',null)]);
 assert.deepEqual(groups.map(g=>[g.name,g.people.length]),[['I-P109',1],['R-Z282',2]]);
 const {limit,ticks}=scaleFor(groups);assert.ok(limit>=4850);assert.equal(ticks.at(-1),0);
});
test('snapshot supplies published Discover ages and a documented cross-tree alias',()=>{
 const query=lookupSnapshot(snapshot.pages,snpFromInput('R-L1029'));
 assert.equal(query.slug,'r-l1029');assert.ok(query.snapshot);assert.ok(query.age.mean>0);
 const alias=lookupSnapshot(snapshot.pages,snpFromInput('R-Y2902'));
 assert.equal(alias.slug,'r-y1392');assert.equal(alias.path.at(-1).name,'R-Y1392');
 assert.equal(lookupSnapshot(snapshot.pages,snpFromInput('R-XYZ99999999')),null);
 for(const [key,p] of Object.entries(snapshot.pages)){
  assert.ok(p.path.length,key);assert.ok(p.updated,key);
  if(p.age)assert.ok(p.age.low>0&&p.age.low<=p.age.mean&&p.age.mean<=p.age.high,key);
 }
});
test('insertion of intermediate phylogenetic nodes does not hide a proven shared SNP',()=>{
 const path=[{snp:'M207',years:28000},{snp:'PF6162',years:5000},{snp:'Z282',years:4800}];
 const person={id:1,type:'Y',branch:'R-Z280',reviewGrade:'A'};
 const found=findCatalogKin([person],'Z282',path,{1:{reportedBranch:'R-Z280',path:[{snp:'M207'},{snp:'Z282'},{snp:'Z280'}]}});
 assert.equal(found[0].shared,'Z282');
});
test('rounded path ages never invent an uncertainty interval',()=>{
 const info=ageInfo(null,'R-Z282','https://ftdnastat.github.io/en/clade/r-z282/',4800);
 assert.equal(info.rounded,true);assert.equal(info.age.low,null);assert.equal(info.age.high,null);
});

test('historical chronology preserves years and interval boundaries',()=>{
 assert.equal(historicalYear(4750),-2800);
 assert.equal(historyDate('1799–1837'),1799);
 assert.equal(historyDate('c. 3300–3250 BCE'),-3299);
 assert.equal(historyDate('b. 1948'),1948);
 assert.equal(historyDate('1755/1757–1804'),null);
 assert.equal(historyDate('168?–1751'),null);
 assert.equal(historyDate('d. c. 1153 BCE'),null);
 assert.equal(historyDate('19th c.'),null);
 const s=historicalScale([{age:{mean:4750,high:5429}}],2026);
 assert.equal(s.position(s.from),0);assert.equal(s.position(2026),1);
 assert.ok(s.position(-2800)<s.position(1800));
 assert.ok(Math.abs(s.bands.reduce((a,b)=>a+b.width,0)-1)<1e-10);
 for(const b of s.bands)assert.ok(Math.abs(s.position(b.start)-b.left)<1e-10);
});

test('catalog fallback resolves documented ancestors outside the age snapshot without inventing descendant paths',async()=>{
 const {lookupCatalogPath}=await import('../timeline-core.js');
 const records={1:{path:[{name:'R-M198',snp:'M198',years:14000},{name:'R-Z280',snp:'Z280',years:4800}]}};
 const p=lookupCatalogPath(records,snpFromInput('R-M198'));
 assert.equal(p.slug,'r-m198');
 assert.equal(p.path.length,1);
 assert.equal(p.path[0].years,14000);
 assert.equal(p.age,null);
 assert.equal(lookupCatalogPath(records,snpFromInput('I-M198')),null);
 assert.equal(lookupCatalogPath(records,snpFromInput('R-XYZ999')),null);
});
