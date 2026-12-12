import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
test('homepage uses the same portraits as the catalog',()=>{const p=JSON.parse(read('data/photos.json'));const cards=[...read('index.html').matchAll(/data-person-id="(\d+)"[^>]*><img src="([^"]+)"/g)];assert.equal(cards.length,6);for(const [,id,src] of cards)assert.equal(src,p.local[id]||p.commons[id]?.local||p.commons[id]?.url);});
test('site headers use the Genopoisk brand logo',()=>{for(const f of ['index.html','tree.html','catalog.html','cousins.html','methodology.html','scripts/build-person-pages.mjs'])assert.match(read(f),/class="gp-brand-logo"/,f);});
