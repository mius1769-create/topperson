import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('launch home contains three user journeys, FAQ and comparison',()=>{
 const h=read('index.html');for(const text of ['Я знаю свою гаплогруппу','Я ещё не проходил ДНК-тест','Хочу протестировать известного человека','id="faq"','href="compare.html"','data-stat="total"'])assert.ok(h.includes(text));
 assert.match(read('sitemap.xml'),/https:\/\/top\.genopoisk\.ru\/compare\.html/);
});
test('comparison has accessible inputs and uses exact verified tree nodes',()=>{
 const h=read('compare.html'),js=read('compare.js');
 for(const id of ['compare-a','compare-b','compare-type','compare-result'])assert.ok(h.includes('id="'+id+'"'));
 assert.match(js,/commonNode\(tree,x,y\)/);assert.match(js,/tree.resolve\(x.branch\)/);
 assert.match(js,/!acceptable\(p\)\|\|!acceptable\(q\)/);
});
test('analytics is off until configured and does not send query parameters as goals',()=>{
 const js=read('analytics.js');assert.match(js,/const COUNTER_ID=0/);assert.match(js,/u.origin\+u.pathname/);assert.match(js,/webvisor:false/);assert.doesNotMatch(js,/reachGoal[^\n]*\.value/);
});
