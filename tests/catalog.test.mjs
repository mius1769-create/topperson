import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const people=JSON.parse(fs.readFileSync(new URL('../data/people.json',import.meta.url)));
const translations=JSON.parse(fs.readFileSync(new URL('../data/translations.json',import.meta.url)));
const supplemental=JSON.parse(fs.readFileSync(new URL('../data/ftdnastat-notables.json',import.meta.url))).records;
const genopoisk=JSON.parse(fs.readFileSync(new URL('../data/genopoisk-public.json',import.meta.url)));

test('public Genopoisk results keep source attribution and broad branches',()=>{
 assert.deepEqual(genopoisk.records.map(x=>[x.person.id,x.person.branch]),[[301,'R1a'],[302,'J2a']]);
 assert.equal(genopoisk.updates[224].person.branch,'G2a');
 for(const {person,translation,biography} of genopoisk.records){
  assert.equal(person.source,'Genopoisk');
  assert.deepEqual(person.urls,['https://genopoisk.ru/']);
  assert.ok(person.noPhoto&&translation.name);
  assert.equal(biography.ru.length,2);
  assert.equal(biography.en.length,2);
 }
});

test('supplemental FTDNAStat people have distinct IDs, sources and bilingual profiles',()=>{
 assert.equal(supplemental.length,40);
 assert.equal(new Set(supplemental.map(x=>x.person.id)).size,40);
 for(const {person,translation,biography} of supplemental){
  assert.ok(person.id>260&&person.type==='Y'&&person.source==='FTDNAStat');
  assert.ok(person.urls.some(url=>url.includes('ftdnastat.github.io/en/clade/')));
  assert.ok(translation.name);
  for(const lang of ['ru','en'])assert.equal(biography[lang].length,2);
 }
});

test('every person has an ID, evidence URL and both language views',()=>{
 assert.equal(people.length,259);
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

test('Y-DNA and mtDNA totals match the imported workbook',()=>{
 assert.equal(people.filter(p=>p.type==='Y').length,167);
 assert.equal(people.filter(p=>p.type==='MT').length,92);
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
