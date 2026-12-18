import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
for(const [slug,min] of [['writers',48],['science',52],['rulers',94]]){
 test('Unique people and line links in '+slug,()=>{
 const html=readFileSync('collection/'+slug+'/index.html','utf8');
 const cards=[...html.matchAll(/<article class="group-card" data-person="(\d+)">([\s\S]*?)<\/article>/g)];
 assert.ok(cards.length>=min);
 assert.equal(new Set(cards.map(m=>m[1])).size,cards.length);
 const ids=cards.flatMap(m=>[...m[2].matchAll(/class="strand (?:y|mt)" href="..\/..\/person\/(\d+)\//g)].map(n=>n[1]));
 assert.equal(new Set(ids).size,ids.length);
 if(slug==='rulers'){
 for(const [a,b] of [[3,252],[119,146],[99,489],[343,691],[688,687]]){
 const row=cards.find(m=>+m[1]===a)[2];
 assert.ok(row.includes('person/'+b+'/'));assert.ok(!cards.some(m=>+m[1]===b));
 if(a===3){assert.ok(row.includes('G-P287'));assert.ok(row.includes('J1c2c3'))}
 }
 }
 })
}
