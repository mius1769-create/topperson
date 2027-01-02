import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const people=JSON.parse(fs.readFileSync(new URL('../data/people.json',import.meta.url)));
const translations=JSON.parse(fs.readFileSync(new URL('../data/translations.json',import.meta.url)));
const supplemental=JSON.parse(fs.readFileSync(new URL('../data/ftdnastat-notables.json',import.meta.url))).records;
const genopoisk=JSON.parse(fs.readFileSync(new URL('../data/genopoisk-public.json',import.meta.url)));

test('public Genopoisk results keep source attribution and submitted branches',()=>{
 assert.deepEqual(genopoisk.records.map(x=>[x.person.id,x.person.branch]),[[651,'R-M417'],[652,'J-PF1292*'],[654,'R0'],[655,'N-L1026*'],[656,'R1a'],[657,'R-YP728'],[658,'N-Y10932'],[659,'N-CTS8173']]);
 assert.equal(genopoisk.updates[224].person.branch,'G-S19451');
 for(const {person,translation,biography} of genopoisk.records){
  assert.equal(person.source,'Genopoisk');
  assert.deepEqual(person.urls,['https://genopoisk.ru/']);
  assert.ok(person.genopoiskTested&&person.noPhoto&&translation.name);
  if(person.id!==658){
   assert.equal(biography.ru.length,5);
   assert.equal(biography.en.length,5);
  }else{
   assert.ok(biography.ru.length>=1&&biography.ru.length<=2);
   assert.ok(biography.en.length>=1&&biography.en.length<=2);
  }
 }
});

test('supplemental FTDNAStat people have distinct IDs, sources and bilingual profiles',()=>{
 assert.equal(supplemental.length,188);
 assert.equal(new Set(supplemental.map(x=>x.person.id)).size,188);
 for(const {person,translation,biography} of supplemental){
  assert.ok(person.id>260&&person.type==='Y'&&person.source==='FTDNAStat');
  assert.ok(person.urls.some(url=>url.includes('ftdnastat.github.io/en/clade/')));
  assert.ok(translation.name);
  const expanded=new Set([261,262,263,264,265,272,280,282,286,298,299,300,313,315,316,317,318,320,324,326,327,329,330,331,333,334,335,336,337,338,339,340,341,343,344,345,346,348,350,352,354,355,356,357,358,359,360,364,368,373,370,371,372,374,375,376,377,378,379,380,381,382,384,386,388,389,391,395,398,400,403,408,409,410,411,413,417,419,420,422,423,425,426,427,429,431,432,433,434,435,436,439,441,443,445,446,447,449,452,457,322,325,342,349,353,361,362,363,365,366,367,369,383,385,390,392,393,396,404,405,407,412,416,421,424,428,437,438,440,444,450,451,454,455,456]);
  for(const lang of ['ru','en']){
   if(expanded.has(person.id))assert.equal(biography[lang].length,5,String(person.id));
   else assert.ok(biography[lang].length>=1&&biography[lang].length<=2,String(person.id));
  }
 }
});

test('every person has an ID, evidence URL and both language views',()=>{
 assert.equal(people.length,461);
 assert.equal(new Set(people.map(p=>p.id)).size,people.length);
 for(const p of people){
  assert.ok(['Y','MT'].includes(p.type),`type ${p.id}`);
  assert.ok(p.name&&p.group&&p.branch,`identity ${p.id}`);
  assert.ok(p.urls.length,`source ${p.id}`);
  for(const u of p.urls)assert.equal(new URL(u).protocol,'https:',`source URL ${p.id}`);
  assert.ok(translations.ru[p.id]?.name,`Russian name ${p.id}`);
  if(/[А-Яа-яЁё]/.test([p.name,p.knownFor,p.method,p.status].join(' ')))assert.ok(translations.en[p.id]?.name,`English name ${p.id}`);
 }
});

test('Y-DNA and mtDNA totals include verified additions',()=>{
 assert.equal(people.filter(p=>p.type==='Y').length,287);
 assert.equal(people.filter(p=>p.type==='MT').length,174);
});

test('tree links are restricted to YFull and FTDNA Discover',()=>{
 for(const p of people.filter(x=>x.treeUrl)){
  const u=new URL(p.treeUrl);
  assert.equal(u.protocol,'https:');
  assert.ok(['www.yfull.com','yfull.com','discover.familytreedna.com'].includes(u.hostname));
 }
});

test('Lermontov attribution cites the resolved FTDNA subclade and lineage caveat',()=>{
 const p=people.find(x=>x.id===245);
 assert.equal(p.branch,'R-FT28743');
 assert.match(p.sample,/не останки поэта/);
 assert.ok(p.urls.includes('https://discover.familytreedna.com/y-dna/R-FT28743/notable'));
 assert.doesNotMatch(translations.ru[245].method,/12 маркер/);
});

test('English names stay aligned with source IDs around the mtDNA entries',()=>{
 for(const [id,name] of [[176,'Condoleezza Rice'],[177,'Malcolm Gladwell'],[178,'Nakht-Ankh']])
  assert.equal(translations.en[id].name,name);
});

test('verified U maternal records cover U5a, U5b, U2, U6 and U8',()=>{
 const rows=people.filter(p=>p.type==='MT'&&p.group==='U');
 assert.equal(rows.length,12);
 for(const prefix of ['U5a','U5b','U2','U6','U8'])assert.ok(rows.some(p=>p.branch.startsWith(prefix)));
 assert.ok(rows.every(p=>p.reviewGrade==='A'&&p.urls.length));
});
