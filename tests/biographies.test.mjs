import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const context={window:{}};
vm.runInNewContext(fs.readFileSync(new URL('../data.js',import.meta.url),'utf8'),context);
vm.runInNewContext(fs.readFileSync(new URL('../display-records.js',import.meta.url),'utf8'),context);
const shown=context.window.HAPLO_DISPLAY_RECORDS;

test('every visible person has one or two paragraphs in Russian and English',()=>{
 assert.equal(shown.length,629);
 for(const person of shown){
  for(const lang of ['ru','en']){
   const paragraphs=person.biography?.[lang];
   assert.ok(Array.isArray(paragraphs),`${person.id}: ${lang} missing`);
   assert.ok(paragraphs.length>=1&&paragraphs.length<=2);
   for(const paragraph of paragraphs)assert.ok(typeof paragraph==='string'&&paragraph.trim().length>5,`${person.id}: ${lang} short paragraph`);
   if(paragraphs.length===2)assert.notEqual(paragraphs[0],paragraphs[1],`${person.id}: ${lang} duplicate paragraphs`);
  }
  if(person.biography.source)assert.equal(new URL(person.biography.source).protocol,'https:');
 }
});
