import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('home is a focused landing page with DNA order on results and separate FAQ',()=>{
 const h=read('classic.html');for(const v of ['home-intro','home-feature','home-about','href="catalog.html"','href="tree.html"','href="cousins.html"','href="catalog.html?view=map"','href="haplogroup/"','href="faq.html"','data-stat="total"'])assert.ok(h.includes(v),v);
 assert.equal((h.match(/Заказать ДНК-тест/g)||[]).length,0);
 assert.doesNotMatch(read('cousins.js'),/Уточнить по ДНК-тесту/);
 assert.equal((read('cousins.html').match(/Заказать ДНК-тест/g)||[]).length,1);
 assert.match(read('sitemap.xml'),/https:\/\/top\.genopoisk\.ru\/faq\.html/);
});
test('retired comparison redirects to catalog and is absent from navigation and sitemap',()=>{
 assert.match(read('compare.html'),/noindex,follow/);
 assert.match(read('compare.html'),/url=catalog.html/);
 for(const p of ['index.html','cousins.html','sitemap.xml'])assert.doesNotMatch(read(p),/compare\.html/);
 assert.doesNotMatch(read('scripts/build-person-pages.mjs'),/href="..\/..\/compare\.html"/);
});
test('analytics requires consent and does not send query parameters as goals',()=>{
 const js=read('analytics.js');assert.match(js,/const COUNTER_ID=115087629/);assert.match(js,/getItem\(consentKey\)===.yes./);assert.match(js,/u.origin\+u.pathname/);assert.match(js,/webvisor:false/);assert.doesNotMatch(js,/reachGoal[^\n]*\.value/);
});
test('directory and featured people work without JavaScript',()=>{
 const html=read('catalog.html'),home=read('classic.html');
 const n=Number(home.match(/data-stat="total">(\d+)/)[1]);
 assert.ok(n>600);
 assert.equal(html.match(/class="static-person"/g).length,n);
 assert.equal(home.match(/class="sample"/g).length,4);
 assert.equal(read('records.csv').trim().split('\r\n').length,n+1);
 assert.match(html,/"@type":"Dataset"/);
 assert.match(read('weekly.xml'),/<item>/);
});
test('published evidence does not imply a personal test',async()=>{
 const {evidence}=await import('../evidence.js');
 assert.equal(evidence({},{method:'опубликованная атрибуция; не обязательно личный тест'}).method,'reported');
 assert.equal(evidence({reviewGrade:'C'},{method:'личный тест; предикция'}).level,'uncertain');
 assert.equal(evidence({},{method:'тест родственника'}).method,'family');
});
