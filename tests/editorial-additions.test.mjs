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
  const minimum = [662,663,664,668,669,670].includes(id) ? 5 : 2;
  assert.ok(p&&p.urls.length&&p.biography.ru.length>=minimum&&p.biography.en.length===p.biography.ru.length, String(id));
  assert.ok([...p.biography.ru,...p.biography.en].every(paragraph=>typeof paragraph==='string'&&paragraph.trim().length>0), String(id));
  assert.ok(c.window.HAPLO_TRANSLATIONS.ru[id].name);
  assert.ok(places.some(x=>x.id===id));
  const html=fs.readFileSync(new URL('../person/'+id+'/index.html',import.meta.url),'utf8');
  assert.match(html, /Источники генетических данных/);
  assert.doesNotMatch(html,/старые отч[её]ты Генопоиска/i);
 }
});
test('tentative attribution never becomes an authoritative terminal branch',()=>{
 for(const [id,branch,candidate] of [[667,'H','H3s'],[668,'J-M172','J-FT18074'],[669,'G2a','G-Y93425'],[670,'G2a','G-PF3296']]){
  const p=rows.get(id);
  assert.equal(p.branch,branch);
  assert.equal(p.candidateBranch,candidate);
  assert.ok(!paths[id]||!paths[id].includes(candidate));
 }
 assert.equal(rows.get(663).branch,'G-P303');
 assert.equal(rows.get(664).branch,'G-P303');
});

test('television Y-STR records use broad roots only, without implying SNP confirmation',()=>{
 const expected={671:'R-M420',672:'R-M420',673:'I-M253',674:'R-M420',675:'N-M231',676:'J-M172',677:'N-M231',678:'R-M420'};
 for(const [id,root] of Object.entries(expected)){
  const p=rows.get(Number(id));
  assert.equal(p.branch,root);
  assert.equal(paths[id].at(-1),root);
  assert.ok(!p.candidateBranch);
  assert.match(p.method,/18 Y-STR/);
  assert.match(p.method,/No confirmatory SNP/);
  assert.equal(c.window.HAPLO_TRANSLATIONS.ru[id].status,'предикция по Y-STR');
  assert.ok(places.some(x=>x.id===Number(id)));
 }
});

test('Masurenkov has an owner-reported paternal descendant result and verified Y-tree path',()=>{
 const p=rows.get(679);
 assert.equal(p.branch,'G-FT30134');
 assert.equal(p.evidenceMethod,'paternal');
 assert.ok(!p.genopoiskTested);
 assert.match(p.contextRu,/открытый протокол/);
 assert.equal(paths[679].at(-1),'G-FT30134');
 assert.ok(paths[679].includes('G-M406'));
 assert.ok(places.some(x=>x.id===679&&x.ru.includes('Москва')));
 const html=fs.readFileSync(new URL('../person/679/index.html',import.meta.url),'utf8');
 assert.match(html,/Дмитрий Иванович Масуренков/);
 assert.match(html,/Тест по мужской линии/);
 assert.match(html,/manual-679.webp/);
});

test('Klyosov uses his published personal Y35265 result, not an unverified deeper kit',()=>{
 const p=rows.get(680);
 assert.equal(p.branch,'R-Y35265');
 assert.equal(p.evidenceMethod,'personal');
 assert.match(p.contextRu,/R-BY66249/);
 assert.match(p.contextRu,/независимо не подтверждена/);
 assert.equal(paths[680].at(-1),'R-Y35265');
 assert.ok(paths[680].includes('R-Y1392'));
 assert.ok(!paths[680].includes('R-BY66249'));
 assert.ok(places.some(x=>x.id===680&&x.ru.includes('Черняховск')));
 const html=fs.readFileSync(new URL('../person/680/index.html',import.meta.url),'utf8');
 assert.match(html,/Анатолий Алексеевич Клёсов/);
 assert.match(html,/Личный тест/);
 assert.match(html,/manual-680.webp/);
});
