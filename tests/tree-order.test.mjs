import {test} from 'node:test';
import assert from 'node:assert/strict';
import {groupPath,compareTreeNodes} from '../tree-order.js';

test('major Y branches begin with basal A and B, regardless of record counts',()=>{
 const nodes=['I','R','G','A','B','E'].map(name=>({name,count:name==='I'?999:1}));
 assert.deepEqual(nodes.sort((a,b)=>compareTreeNodes(a,b,'Y',true)).map(x=>x.name),['A','B','E','G','I','R']);
});

test('subclade labels nest beneath their parent haplogroup',()=>{
 assert.deepEqual(groupPath('Y','G2a'),['G','G2','G2a']);
 assert.deepEqual(groupPath('Y','E1b1b'),['E','E1','E1b','E1b1','E1b1b']);
 assert.deepEqual(groupPath('MT','H'),['H']);
});
