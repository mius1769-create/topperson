import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('all pages have exactly six primary navigation items',()=>{for(const p of ['classic.html','tree.html','cousins.html','catalog.html']){const nav=read(p).match(/<nav class="history-nav"[\s\S]*?<\/nav>/)[0];assert.deepEqual([...nav.matchAll(/data-nav="([^"]+)"/g)].map(x=>x[1]),['mine','tree','people','map','about','add'],p)}});
test('catalog retains collection filters and redirects the old collection view',()=>{const js=read('catalog.js');assert.match(js,/\['all','science','russia','politics','arts','history','other'\]/);assert.match(js,/if\(view==='collections'\)/);assert.doesNotMatch(js,/collectionsMode/)});

test('tree is vertical-only and every primary page links to Genopoisk support',()=>{for(const p of ['classic.html','tree.html','cousins.html','catalog.html'])assert.match(read(p),/data-test-person href="https:\/\/t\.me\/gnpsk"/);assert.doesNotMatch(read('tree.html'),/data-orientation/);assert.doesNotMatch(read('tree.js'),/\[data-orientation\]/);assert.match(read('tree.js'),/tree-canvas vertical/);});

test('About, help and glossary are reachable across the site',()=>{
 for(const page of ['about.html','faq.html','methodology.html','person/97/index.html','person/index.html','weekly/index.html','weekly/2026-12-07/index.html','haplogroup/y/r1a/index.html']){
  const nav=read(page).match(/<nav class="person-nav".*?<\/nav>/s)[0];
  assert.ok(nav.includes('href="'+'../'.repeat(page.split('/').length-1)+'about.html"'),page);
 }
 for(const word of ['SNP','STR','генеалогическим горизонтом','Пожертвование','t.me/gnpsk','records.csv'])assert.ok(read('about.html').includes(word));
 assert.ok(read('sitemap.xml').includes('/about.html'));
});
