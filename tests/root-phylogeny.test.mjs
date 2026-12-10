import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const context={window:{}};
for(const file of ['data.js','display-records.js','root-phylogeny.js'])
 vm.runInNewContext(fs.readFileSync(new URL('../'+file,import.meta.url),'utf8'),context);

function paths(nodes,parents=[],out=[]){
 for(const node of nodes){
  if(node.group)out.push({group:node.group,parents});
  paths(node.children||[],[...parents,node.name],out);
 }
 return out;
}

test('vertical root tree includes every represented Y and mtDNA group once',()=>{
 for(const type of ['Y','MT']){
  const expected=[...new Set(context.window.HAPLO_DISPLAY_RECORDS.filter(p=>p.type===type).map(p=>p.group[0]))].sort();
  const actual=paths(context.window.HAPLO_ROOT_PHYLOGENY[type]).map(p=>p.group);
  assert.equal(new Set(actual).size,actual.length);
  assert.deepEqual(actual.sort(),expected);
 }
});

test('vertical root tree keeps major paternal and maternal junctions',()=>{
 const y=new Map(paths(context.window.HAPLO_ROOT_PHYLOGENY.Y).map(p=>[p.group,p.parents]));
 const mt=new Map(paths(context.window.HAPLO_ROOT_PHYLOGENY.MT).map(p=>[p.group,p.parents]));
 for(const [group,parent] of [['D','DE'],['E','DE'],['I','IJ'],['J','IJ'],['N','NO'],['O','NO'],['Q','P'],['R','P'],['T','LT'],['R','K2b']])
  assert.ok(y.get(group)?.includes(parent),`${group} must descend from ${parent}`);
 for(const [group,parent] of [['C','M'],['B','R'],['H','HV'],['V','HV'],['J','JT'],['T','JT'],['K','U'],['R','N']])
  assert.ok(mt.get(group)?.includes(parent),`${group} must descend from ${parent}`);
 assert.ok(mt.get('I')?.includes('N1'));
 assert.ok(!mt.get('W')?.includes('N1'));
});
