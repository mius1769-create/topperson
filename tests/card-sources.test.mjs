import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {cardSource} from '../card-sources.js';
test('technical URLs stay out of card links',()=>{
 assert.equal(cardSource('https://ftdnastat.github.io/data/'),false);
 assert.equal(cardSource('https://ftdnastat.github.io/en/clade/r-m269/#notable'),false);
 assert.equal(cardSource('https://www.yfull.com/tree/G-FTA56892/'),false);
 assert.equal(cardSource('https://yfull.com/tree/R-FTB9922/'),false);
 assert.equal(cardSource('https://discover.familytreedna.com/'),true);
 const root=new URL('../',import.meta.url);
 const pages=['catalog.html','cousins.html','tree.html'];
 for(const dir of ['person','haplogroup','weekly','collection']){
  for(const file of fs.readdirSync(new URL(dir+'/',root),{recursive:true})){
   if(file.endsWith('.html'))pages.push(dir+'/'+file);
  }
 }
 for(const path of pages){
  const html=fs.readFileSync(new URL(path,root),'utf8');
  assert.ok(!/ftdnastat\.github\.io/i.test(html),path);
  assert.ok(!/href=["']https?:\/\/(?:www\.)?yfull\.com/i.test(html),path);
 }
});
