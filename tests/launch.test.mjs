import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('home is a focused landing page with one DNA order CTA and separate FAQ',()=>{
 const h=read('index.html');for(const v of ['home-intro','home-feature','home-about','href="catalog.html"','href="tree.html"','href="cousins.html"','href="compare.html"','href="catalog.html?view=map"','href="haplogroup/"','href="faq.html"','data-stat="total"'])assert.ok(h.includes(v),v);
 assert.equal((h.match(/Заказать ДНК-тест/g)||[]).length,1);
 assert.doesNotMatch(read('cousins.js'),/Уточнить по ДНК-тесту/);
 assert.equal((read('cousins.html').match(/Заказать ДНК-тест/g)||[]).length,1);
 assert.match(read('sitemap.xml'),/https:\/\/top\.genopoisk\.ru\/faq\.html/);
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
