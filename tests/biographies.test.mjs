import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const context={window:{}};
vm.runInNewContext(fs.readFileSync(new URL('../data.js',import.meta.url),'utf8'),context);
vm.runInNewContext(fs.readFileSync(new URL('../display-records.js',import.meta.url),'utf8'),context);
const shown=context.window.HAPLO_DISPLAY_RECORDS;

test('every visible person has valid legacy or expanded paragraphs in Russian and English',()=>{
 assert.equal(shown.length,679);
 for(const person of shown){
  for(const lang of ['ru','en']){
   const paragraphs=person.biography?.[lang];
   assert.ok(Array.isArray(paragraphs),`${person.id}: ${lang} missing`);
   assert.ok(paragraphs.length===1||paragraphs.length===2||(paragraphs.length>=5&&paragraphs.length<=7));
   for(const paragraph of paragraphs)assert.ok(typeof paragraph==='string'&&paragraph.trim().length>5,`${person.id}: ${lang} short paragraph`);
   assert.equal(new Set(paragraphs).size,paragraphs.length,`${person.id}: ${lang} duplicate paragraphs`);
  }
  if(person.biography.source)assert.equal(new URL(person.biography.source).protocol,'https:');
 }
});
test('two legacy or five to seven expanded Russian paragraphs per public profile and one parent per displayed branch',async()=>{
 const {paths,tentativePaths}=await import('../tree-paths.js');
 const parents=new Map();
 for(const p of shown){
  if(p.recordKind!=='family')assert.ok(p.biography.ru.length===2||(p.biography.ru.length>=5&&p.biography.ru.length<=7),String(p.id));
  if(p.reviewGrade==='D'&&p.excludeFromKin){assert.equal(p.id,120);continue;}
  const path=tentativePaths[p.id]||paths[p.id];
  assert.ok(path?.length,p.id+' missing');
  if(tentativePaths[p.id]){
   assert.ok(p.candidateBranch);
   assert.deepEqual(path.slice(0,paths[p.id].length),paths[p.id]);
  }
  for(let i=1;i<path.length;i++){
   const key=p.type+':'+path[i];
   if(parents.has(key))assert.equal(parents.get(key),path[i-1],key);
   parents.set(key,path[i-1]);
  }
 }
});
