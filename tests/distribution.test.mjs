import test from 'node:test';
import assert from 'node:assert/strict';
import {distribution,distributionHTML} from '../distribution.js';
import {paths} from '../tree-paths.js';
import fs from 'node:fs';
test('country shares use observed geography, excluding unknown and descendant kits',()=>{
 const node={name:'N-L550',kits:1769,countries:{Sweden:131,Finland:129,'Unknown Origin':1339},children:[1]};
 const d=distribution(node,new Map([[1,{id:1,countries:{Italy:100}}]]));
 const chart=distributionHTML(d);
 assert.match(chart,/Швеция/);assert.match(chart,/Финляндия/);assert.match(chart,/>260</);
 assert.doesNotMatch(chart,/Италия|Unknown Origin|1769|TMRCA|Big Y/);
 assert.match(distributionHTML(d,'en'),/Sweden/);
});
test('empty branches use only explicitly labelled descendants or no chart',()=>{
 const n={id:0,name:'H',children:[1]};
 assert.equal(distribution(n,new Map()),null);
 const d=distribution(n,new Map([[1,{id:1,countries:{Italy:2}}]]));
 assert.match(distributionHTML(d),/Включены дочерние/);
});
test('both G2a reports are placed conservatively on G-P15',()=>{
 for(const id of [669,670]){
  assert.equal(paths[id].at(-1),'G-P15');
  assert.ok(paths[id].includes('G-M201'));
  const html=fs.readFileSync(new URL('../person/'+id+'/index.html',import.meta.url),'utf8');
  assert.match(html,/География субклада · G-P15/);
 }
});

test('legacy Macedonia label is localized without changing the source',()=>{
 const d=distribution({name:'N-L550',kits:8,countries:{Macedonia:1,Finland:7}},new Map());
 assert.match(distributionHTML(d),/>Македония</);
 assert.match(distributionHTML(d,'en'),/>Macedonia</);
});
