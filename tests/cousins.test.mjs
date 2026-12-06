import {test} from 'node:test';
import assert from 'node:assert/strict';
import {snpFromInput,recordSnps,exactClade,parseCladePage,findCatalogKin} from '../cousins-core.js';

test('subclade input and catalog SNP paths are strict',()=>{
 assert.deepEqual(snpFromInput(' i-p109 '),{input:'I-P109',prefix:'I',snp:'P109'});
 assert.equal(snpFromInput('<img>'),null);
 assert.deepEqual(recordSnps('L22 > P109 > S10891 > Y13930 > Y14225'),['L22','P109','S10891','Y13930','Y14225']);
 assert.deepEqual(recordSnps('same as Theodore Roosevelt'),[]);
});

test('a shared SNP must be explicit in the person record',()=>{
 const path=[{name:'I-S25366',snp:'S25366'},{name:'I-P109',snp:'P109'}];
 const people=[{id:1,type:'Y',branch:'L22 > P109 > Y14225'},{id:2,type:'Y',branch:'L22 > Y3549'},{id:3,type:'MT',branch:'P109'}];
 assert.deepEqual(findCatalogKin(people,'P109',path).map(x=>x.person.id),[1]);
});

test('FTDNAStat page parsing retains Discover range and source path',()=>{
 const html='<script type="application/ld+json">{"@type":"BreadcrumbList","itemListElement":[{"name":"I-P109","item":"https://ftdnastat.github.io/en/clade/i-p109/"}]}</script><script type="application/ld+json">{"@type":"Dataset","dateModified":"2026-12-06"}</script><table><tr><th class="discover">FTDNA Discover</th><td>3,717</td><td><b>3,592</b> <small>(3,122–4,134)</small></td></tr></table>';
 const result=parseCladePage(html);
 assert.deepEqual(result.age,{mean:3592,low:3122,high:4134});
 assert.equal(result.path[0].snp,'P109');
 assert.equal(result.updated,'2026-12-06');
 assert.equal(exactClade([['I-P109','i-p109',2371,'']],snpFromInput('I-P109'))[1],'i-p109');
});
