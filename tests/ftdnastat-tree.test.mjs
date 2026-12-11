import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildTree,nodeAge,commonNode,exactMatches} from '../ftdnastat-tree.js';
const nodes=[
{id:1,parent:null,name:'R-M198',snps:['M198','M17'],tmrca:-6484,interval:[-7688,-5430]},
{id:2,parent:1,name:'R-Z280',snps:['Z280'],tmrca:-2702,interval:[-3000,-2400]},
{id:3,parent:2,name:'R-Y1392',snps:['Y1392','Y2902'],tmrca:-264,interval:[-629,51]},
{id:4,parent:2,name:'R-A11924',snps:['A11924'],tmrca:1232,interval:[812,1534]}
];
test('aliases resolve to identical branch IDs, and LCA uses parent IDs',()=>{
 const tree=buildTree(nodes,'Y');
 assert.equal(tree.resolve('R-Y2902').id,3);
 assert.equal(tree.resolve('R-M17').id,1);
 assert.equal(tree.resolve('I-Y2902'),null);
 assert.equal(commonNode(tree,tree.resolve('R-Y2902'),tree.resolve('R-A11924')).id,2);
});
test('calendar TMRCA converts to BP and interval bounds reverse',()=>{
 assert.deepEqual(nodeAge(nodes[2]),{mean:2213,low:1899,high:2578});
});
test('ambiguous SNP is not resolved and unverified forum entries are excluded',()=>{
 const tree=buildTree([...nodes,{id:5,parent:1,name:'R-OTHER',snps:['Y2902']}],'Y');
 assert.equal(tree.resolve('R-Y2902'),null);
 const hits=exactMatches(tree,[{id:1,type:'Y',group:'R1a',branch:'R-A11924',source:'FTDNAStat'},{id:2,type:'Y',group:'R1a',branch:'R-A11924',source:'Arshba'}],tree.resolve('R-Y1392'));
 assert.deepEqual(hits.map(x=>x.person.id),[1]);
});
test('mtDNA ancestry respects actual parent IDs, not name prefixes',()=>{
 const tree=buildTree([{id:1,parent:null,name:'U5'},{id:2,parent:1,name:'U5a'},{id:3,parent:2,name:'U5a1'},{id:4,parent:2,name:'U5a2'}],'MT');
 const hits=exactMatches(tree,[{id:1,type:'MT',group:'U',branch:'U5a2'}],tree.resolve('U5a1'));
 assert.equal(hits[0].shared,'U5a');
});
