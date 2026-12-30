import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('Each generated person profile links to the guide for its own DNA type',()=>{
 const ids=fs.readdirSync(new URL('../person/',import.meta.url)).filter(id=>/^\d+$/.test(id));
 assert.ok(ids.length>600);
 const counts={Y:0,MT:0};
 for(const id of ids){
  const html=read('person/'+id+'/index.html');
  const dna=html.match(/<main class="profile17"[^>]+data-dna="(Y|MT)"/)?.[1];
  assert.ok(dna,id+' missing DNA type');
  counts[dna]++;
  const compare=[...html.matchAll(/<a href="([^"]+)">Сравнить возможности тестов<\/a>/g)].map(m=>m[1]);
  assert.deepEqual(compare,[dna==='Y'?'../../guide.html':'../../guide-mt.html'],id+' wrong guide');
 }
 assert.ok(counts.Y>0&&counts.MT>0);
});

test('Both guides have distinct canonicals, shared styling, product links and correct comparison mode',()=>{
 for(const [file,products,type] of [
  ['guide.html',['ybase','strelka','wgs'],'y'],
  ['guide-mt.html',['mt','fullmt'],'mt']
 ]){
  const html=read(file);
  assert.ok(html.includes('rel="canonical" href="https://top.genopoisk.ru/'+file+'"'));
  assert.ok(html.includes('href="guide.css?v=2"'));
  assert.ok(html.includes('src="guide.js?v=1"'));
  assert.ok(html.includes('href="'+file+'" aria-current="page"'));
  for(const product of products)assert.ok(html.includes('href="https://genopoisk.ru/'+product+'"'));
  assert.ok(html.includes('href="cousins.html?type='+type+'"'));
  assert.ok(read('index.html').includes('href="'+file+'"'));
  assert.ok(read('sitemap.xml').includes('https://top.genopoisk.ru/'+file+'</loc>'));
 }
 assert.match(read('guide-mt.html'),/ГВС-1 \(HVR1\).*ГВС-2 \(HVR2\)/);
 assert.match(read('guide-mt.html'),/99%/);
 assert.doesNotMatch(read('guide-mt.html'),/href="https:\/\/genopoisk\.ru\/(?:ybase|strelka|wgs)"/);
 assert.doesNotMatch(read('guide.html'),/href="https:\/\/genopoisk\.ru\/(?:mt|fullmt)"/);
});
