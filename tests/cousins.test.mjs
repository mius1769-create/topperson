import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {snpFromInput,recordSnps,exactClade,parseCladePage,findCatalogKin,findBroadYKin,findMtKin,mtClade} from '../cousins-core.js';

test('subclade input and catalog SNP paths are strict',()=>{
 assert.deepEqual(snpFromInput(' i-p109 '),{input:'I-P109',prefix:'I',snp:'P109'});
 assert.equal(snpFromInput('<img>'),null);
 assert.deepEqual(recordSnps('L22 > P109 > S10891 > Y13930 > Y14225'),['L22','P109','S10891','Y13930','Y14225']);
 assert.deepEqual(recordSnps('same as Theodore Roosevelt'),[]);
});

test('a shared SNP must be explicit in the person record',()=>{
 const path=[{name:'I-S25366',snp:'S25366'},{name:'I-P109',snp:'P109'}];
 const people=[{id:1,type:'Y',branch:'L22 > P109 > Y14225',reviewGrade:'B'},{id:2,type:'Y',branch:'L22 > Y3549',reviewGrade:'B'},{id:3,type:'MT',branch:'P109',reviewGrade:'B'}];
 assert.deepEqual(findCatalogKin(people,'P109',path).map(x=>x.person.id),[1]);
});

test('neighboring R-Z280 and R-L1029 share Z282 within the age cutoff',()=>{
 const user=['M207','M173','M420','M198','M417','Z282','M458','CTS11962','L1029'].map((snp,i)=>({snp,years:[28000,22000,17000,8500,5300,4800,4300,3100,null][i]}));
 const other=['M207','M173','M420','M198','M417','Z282','Z280','Z92'].map(snp=>({snp}));
 const people=[{id:1,type:'Y',branch:'R-YP682',reviewGrade:'A'},{id:2,type:'Y',branch:'R-Z93',reviewGrade:'C'}];
 const matches=findCatalogKin(people,'L1029',user,{1:{reportedBranch:'R-YP682',path:other}});
 assert.deepEqual(matches.map(x=>[x.person.id,x.shared]),[[1,'Z282']]);
 assert.equal(findCatalogKin(people,'L1029',user,{1:{reportedBranch:'R-YP682',path:other}},4000).length,0);
});

test('catalog snapshot returns reviewed R-Z282 neighbors for R-L1029',()=>{
 const context={window:{}};
 vm.runInNewContext(fs.readFileSync(new URL('../data.js',import.meta.url),'utf8'),context);
 vm.runInNewContext(fs.readFileSync(new URL('../display-records.js',import.meta.url),'utf8'),context);
 const paths=JSON.parse(fs.readFileSync(new URL('../data/kin-paths.json',import.meta.url))).records;
 const path=['M207','M173','M420','M198','M417','Z282','M458','CTS11962','L1029'].map((snp,i)=>({snp,years:[28000,22000,17000,8500,5300,4800,4300,3100,null][i]}));
 assert.deepEqual(findCatalogKin(context.window.HAPLO_DISPLAY_RECORDS,'L1029',path,paths).map(x=>[x.person.id,x.shared]),[[89,'Z282'],[97,'Z282'],[340,'Z282'],[361,'Z282'],[367,'Z282'],[399,'Z282'],[405,'Z282'],[417,'Z282'],[680,'Z282']]);
});

test('mtDNA query falls back to the nearest represented ancestor',()=>{
 const people=[{id:1,type:'MT',branch:'U5a1a1',group:'U'},{id:2,type:'MT',branch:'U5a2',group:'U'},{id:3,type:'MT',branch:'U5b',group:'U'},{id:4,type:'MT',branch:'H1',group:'H'}];
 assert.equal(mtClade('mt-U5a1a1'), 'U5A1A1');
 const result=findMtKin(people,'U5a1a1');
 assert.equal(result.shared,'U5A');
 assert.deepEqual(result.matches.map(x=>x.person.id),[1,2]);
 assert.deepEqual(findMtKin(people,'L0d').matches,[]);
});

test('Y fallback stays inside the represented haplogroup',()=>{
 const people=[{id:1,type:'Y',group:'R1a'},{id:2,type:'Y',group:'R1b'},{id:3,type:'Y',group:'I1'}];
 const path=[{snp:'M207'},{snp:'M420'},{snp:'Z282'},{snp:'L1029'}];
 assert.deepEqual(findBroadYKin(people,'R-L1029',path).matches.map(x=>x.person.id),[1]);
 assert.equal(findBroadYKin(people,'R-L1029',[]).matches.length,0);
});

test('published catalog has mtDNA H1af2 matches and a broad Y T group',()=>{
 const context={window:{}};
 vm.runInNewContext(fs.readFileSync(new URL('../data.js',import.meta.url),'utf8'),context);
 vm.runInNewContext(fs.readFileSync(new URL('../display-records.js',import.meta.url),'utf8'),context);
 const people=context.window.HAPLO_DISPLAY_RECORDS;
 assert.deepEqual(Array.from(findMtKin(people,'H1af2').matches,x=>x.person.id),[249,250,251,259]);
 assert.equal(findBroadYKin(people,'T-M184',[{snp:'M184'}]).matches.length,6);
});

test('changed subclades cannot reuse an obsolete kinship path',()=>{
 const people=[{id:99,type:'Y',reviewGrade:'A',branch:'R-ARP10'}];
 const userPath=[{snp:'M207',years:28000},{snp:'Z282',years:4700}];
 const stale={99:{reportedBranch:'R-SUR51',path:userPath}};
 assert.equal(findCatalogKin(people,'Z282',userPath,stale).length,0);
});

test('FTDNAStat page parsing retains Discover range and source path',()=>{
 const html='<script type="application/ld+json">{"@type":"BreadcrumbList","itemListElement":[{"name":"I-P109","item":"https://ftdnastat.github.io/en/clade/i-p109/"}]}</script><script type="application/ld+json">{"@type":"Dataset","dateModified":"2026-12-06"}</script><table><tr><th class="discover">FTDNA Discover</th><td>3,717</td><td><b>3,592</b> <small>(3,122–4,134)</small></td></tr></table>';
 const result=parseCladePage(html);
 assert.deepEqual(result.age,{mean:3592,low:3122,high:4134});
 assert.equal(result.path[0].snp,'P109');
 assert.equal(result.updated,'2026-12-06');
 assert.equal(exactClade([['I-P109','i-p109',2371,'']],snpFromInput('I-P109'))[1],'i-p109');
});

test('FTDNAStat maternal metric retains TMRCA range',()=>{
 const html='<nav class="path"><span><a href="/en/mt-clade/h1/"><b>H1</b></a> <span class="age">7,900 years</span></span><span><b>H1a</b></span></nav><div class="metric"><div class="m-val">4,800 years</div><div class="m-lab">age by Discover</div><div class="m-note">the common foremother lived 4,200 to 5,400 years ago</div></div>';
 const result=parseCladePage(html);
 assert.deepEqual(result.age,{mean:4800,low:4200,high:5400});
 assert.equal(result.path.at(-1).snp,'H1A');
});

test('display path starts at the appropriate core group without mutating kinship paths',async()=>{
 const {displayLineage}=await import('../cousins-core.js');
 const path=['A-PR2921','BT-M42','R-M207','R-M173','R-M420','R-M459','R-M417','R-L1029'].map(name=>({name}));
 assert.deepEqual(displayLineage(path,'Y'),['R1a (R-M420)','R-M459','R-M417','R-L1029']);
 assert.equal(path.length,8);
 assert.deepEqual(displayLineage(['RSRS','L3','N','R','HV','H','H1'].map(name=>({name})),'MT'),['H','H1']);
 assert.deepEqual(displayLineage(['A-X','R-M207','R-M343','R-L51'].map(name=>({name})),'Y'),['R1b (R-M343)','R-L51']);
 assert.deepEqual(displayLineage(['I-P109'].map(name=>({name})),'Y'),['I-P109']);
});
